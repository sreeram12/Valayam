/* app.js — Everything else from the original single-file app, in original order:
   shared state, DOM wiring, rendering, map setup, controls, sheet/sidebar behaviour,
   settings, personal starting points, on-route mode and init. Loaded last. */

/* ================= STATE ================= */
var state = {
  city:"sf", startIdx:0, mode:"bike", minutes:90, pace:"balanced", unit:"km",
  unitManual:false, unitSource:"locale", unitCountry:null,
  interests:["nature","art"], extra:0, banned:{}, shuffle:0, route:null,
  weatherMode:"live", topo:"balanced", blocked:{}, liveWeather:null, liveWeatherStatus:"not loaded", routeSeq:0, realRouteCoords:null, lang:"en", planned:false,
  customStart:null, customStartId:null, prevStartIdx:0,
  paidPref:"free"
};
function syncUnitUI(){
  var row=document.getElementById("unitRow");
  if(row) row.querySelectorAll("[data-unit]").forEach(function(x){ x.setAttribute("aria-pressed", x.getAttribute("data-unit")===state.unit ? "true" : "false"); });
  var hint=document.getElementById("unitAutoHint");
  if(hint){
    var key=state.unitManual ? "unitManual" : (state.unitSource==="location" ? "unitAutoLocation" : "unitAutoDevice");
    var d=(typeof I18N!=="undefined"&&(I18N[state.lang]||I18N.en))||null;
    var txt=d && d[key]!=null ? d[key] : (typeof I18N!=="undefined" ? I18N.en[key] : key);
    hint.textContent=txt||"";
  }
}

function t(k){ var d=I18N[state.lang]||I18N.en; return (d[k]!=null?d[k]:(I18N.en[k]||k)); }
function catLabel(k){ var d=CAT_I18N[state.lang]||CAT_I18N.en; return d[k]||CAT_I18N.en[k]||k; }
function modeLabel(k){ var d=MODE_I18N[state.lang]||MODE_I18N.en; return d[k]||MODE_I18N.en[k]||k; }
function applyLang(){
  document.documentElement.lang=state.lang;
  document.querySelectorAll("[data-i18n]").forEach(function(el){ el.innerHTML=t(el.getAttribute("data-i18n")); });
  document.querySelectorAll("[data-i18n-ph]").forEach(function(el){ el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
  var lb=$("myLocBtn"); if(lb){ lb.setAttribute("aria-label", t("useMyLoc")); lb.title=t("useMyLoc"); }
}
/* ================= HELPERS ================= */
function $(id){return document.getElementById(id);}
function startMins(){
  var v=$("startTime").value||"10:00", p=v.split(":");
  return parseInt(p[0],10)*60+parseInt(p[1],10);
}
function toast(msg){
  var t=$("toast"); t.textContent=msg; t.classList.add("show");
  setTimeout(function(){t.classList.remove("show");},2400);
}

/* ================= RENDER ================= */
var mapHandle=null;
function render(){
  var prevNames = state.route ? state.route.stops.map(function(s){return s.name;}) : null;
  var route=generateRoute();
  state.route=route;
  if(focusReq){ focusReq=null; var fl0=$("focusLabel"); if(fl0) fl0.hidden=true; }
  var city=CITIES[state.city], mode=MODES[state.mode];
  var t0=startMins();

  var paceObj=PACES[state.pace]||PACES.balanced;
  var movePct = route.totalMins ? Math.round(route.moveMins/route.totalMins*100) : 0;
  var paceLbl=(PACE_I18N[state.lang]||PACE_I18N.en)[state.pace][0];
  $("routeTitle").textContent =
    fmtDur(state.minutes)+" "+t("by")+" "+modeLabel(state.mode)+" "+t("from")+" "+route.start.label;
  $("routeSub").textContent =
    city.name+" · "+paceLbl+" · "+state.interests.map(function(c){return catLabel(c);}).join(" + ")+
    " · "+movePct+"% "+t("moving").toLowerCase();

  var stats=[
    [fmtDist(route.distKm),t("loopDist")+" · "+fmtDistAlt(route.distKm)],
    [fmtDur(route.moveMins),t("moving")],
    [fmtDur(route.stayMins),t("atStops")],
    [route.stops.length+"",t("stops")],
    ["+"+route.elevGain+" m",t("elevGain")],
    [fmtClock(t0+route.totalMins+state.extra),t("backBy")]
  ];
  // conditions cards
  (function(){
    var w=route.weather;
    var wWarn = (w.cond==="rain"||w.cond==="wind"||w.cond==="storm");
    var blockedCount = Object.keys(state.blocked).filter(function(k){return state.blocked[k];}).length;
    var cards=[
      {k:"Weather · "+w.source, v:w.label+(w.temp!=null?" · "+Math.round(w.temp)+"°C · wind "+Math.round(w.windKmh)+" km/h":""), d: wWarn?"Rain/wind applied: exposed viewpoint & waterfront stops penalised, sheltered stops favoured, travel slowed ("+Math.round(weatherSpeedFactor(state.mode)*100)+"% speed).":"No weather penalty applied to this loop.", warn:wWarn},
      {k:"Topography · Modelled elevations", v:"+"+route.elevGain+" m gain · max grade "+route.maxGrade.toFixed(1)+"%", d:(state.topo==="flat"?"Prefer flat: steep legs heavily penalised.":state.topo==="hills"?"Hills fine: steep penalty reduced.":"Balanced hill penalty.")+" Uphill costs most on bike/scooter/walk, least on e-bike ("+mode.label+"). SF hills are the big factor here.", warn:route.maxGrade>=7},
      {k:"Blockages · Not verified / Simulated", v: blockedCount? blockedCount+" simulated blockage(s) active" : "No blockage verified on this loop", d: blockedCount?"Simulated blockages add a detour (+42% on that leg + 4 min) or drop the stop if it no longer fits. Clear them in Setup.":"No live Google/Apple incident feed (needs API key/token). Legs below say Not verified — simulate one to test re-routing. OSM/Overpass check runs in background where mapped.", warn:blockedCount>0}
    ];
    $("routeConds").innerHTML=cards.map(function(c){return '<div class="cond-card'+(c.warn?" warn":"")+'"><div class="ck">'+c.k+'</div><div class="cv">'+c.v+'</div><div class="cd">'+c.d+'</div></div>';}).join("");
    var cc=$("condsCompact"); if(cc) cc.innerHTML="<span>🌡 "+w.label+"</span><span>▲ +"+route.elevGain+" m · "+route.maxGrade.toFixed(1)+"%</span><span>"+(blockedCount?("⚠ "+blockedCount):"✓")+"</span>";
    var wb=$("weatherBanner");
    if(wWarn){ wb.innerHTML="<b>⚠ "+w.label+" ("+w.source+")</b> — "+t("moving")+" ↓"; wb.classList.add("show"); } else { wb.classList.remove("show"); wb.innerHTML=""; }
    // elevation profile
    var pts=[route.start].concat(route.stops).concat([route.start]);
    var cum=0, prof=pts.map(function(pt,i){ if(i>0) cum+=route.legs[i-1]?route.legs[i-1].dist*1.35:0; return {x:cum, y:pt.elev||0, name:pt.name||pt.label}; });
    var maxY=Math.max.apply(null,prof.map(function(q){return q.y;} ).concat([10])), minY=Math.min.apply(null,prof.map(function(q){return q.y;} ));
    var W=640,H=110, maxX=Math.max(1,cum);
    var poly=prof.map(function(q){ var x=20+(q.x/maxX)*(W-40), y=10+(maxY-q.y)/((maxY-minY)||1)*(H-36); return x.toFixed(1)+","+y.toFixed(1); }).join(" ");
    var dots=prof.map(function(q){ var x=20+(q.x/maxX)*(W-40), y=10+(maxY-q.y)/((maxY-minY)||1)*(H-36); return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#0e7c66"/><text x="'+x+'" y="'+(H-4)+'" font-size="9" text-anchor="middle" fill="currentColor">'+(q.y)+'m</text>'; }).join("");
    $("elevWrap").innerHTML='<h4>+'+route.elevGain+' m · '+route.maxGrade.toFixed(1)+'% max</h4><svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="Elevation profile"><polyline points="'+poly+'" fill="none" stroke="#0e7c66" stroke-width="3" stroke-linejoin="round"/>'+dots+'</svg>';
    var rd=$("routeDetailNote"); if(rd) rd.textContent = state.realRouteCoords ? "✓ Live street routing (OpenStreetMap, "+(state.mode==="walk"?"foot":"bike")+" profile)." : "Modelled street-grid path — live routing loading…";
  })();
  var bn=$("backByBig"); if(bn) bn.textContent=fmtClock(t0+route.totalMins+state.extra);
  var ps=$("peekSummary"); if(ps) ps.innerHTML="<b>"+fmtDist(route.distKm)+"</b> · "+t("backBy")+" <b>"+fmtClock(t0+route.totalMins+state.extra)+"</b>";
  var ms=$("sheetMiniSummary"); if(ms){ try{ ms.textContent=modeLabel(state.mode)+" · "+fmtDur(state.minutes)+" · "+interestsSummaryText(); }catch(e){} }
  var mm=$("sheetMiniMeta"); if(mm){ try{ mm.textContent=fmtDist(route.distKm)+" · "+t("backBy").toLowerCase()+" "+fmtClock(t0+route.totalMins+state.extra); }catch(e){} }
  var ss=$("startSel"); if(ss){ if(window.innerWidth<=640){ var opt=ss.options[ss.selectedIndex]; var olen=opt?opt.text.length:0; ss.style.fontSize=olen>30?"11.5px":olen>22?"12.5px":olen>17?"13.5px":""; } else { ss.style.fontSize=""; } }
  var pd=$("pillDuration"); if(pd) pd.textContent=fmtDur(state.minutes);
  var pbl=$("pillBackLabel"); if(pbl) pbl.textContent=t("backBy").toLowerCase();
  var pb=$("pillBackBy"); if(pb) pb.textContent=fmtClock(t0+route.totalMins+state.extra);
  var pdist=$("pillDist"); if(pdist) pdist.textContent="· "+fmtDist(route.distKm);
  var wc=$("weatherChip"); if(wc){ var ww=route.weather; wc.textContent=(ww.temp!=null?Math.round(ww.temp)+"° · ":"")+ww.label.replace(" — modelled fallback","").replace(" — live",""); }
  var rp=$("routePill"); if(rp) rp.style.display=route.stops.length?"flex":"none";
  var rn=$("routeName"); if(rn){ var cn1=route.stops.length?catLabel(route.stops[0].cats[0]):""; var cn2=route.stops.length>1?catLabel(route.stops[1].cats[0]):""; rn.textContent=route.stops.length?("The "+cn1+(cn2&&cn2!==cn1?" & "+cn2:"")+" Loop"):""; }
  $("statsRow").innerHTML=stats.map(function(s){
    return '<div class="stat"><div class="sv">'+s[0]+'</div><div class="sl">'+s[1]+'</div></div>';
  }).join("");
  var cs=$("costSummary");
  if(cs){
    if(route.entryCostTotal>0) cs.textContent="🎟 "+t("entryCosts")+": ~"+fmtCost(route.entryCostTotal)+" total · "+t("paidHint");
    else cs.textContent="🎟 "+t("entryCosts")+": "+fmtCost(0)+" — "+t("allFreeStops");
  }

  /* replan notice */
  var notice=$("notice");
  if(prevNames && state.extra>0){
    var dropped=prevNames.filter(function(n){return !route.stops.some(function(s){return s.name===n;});});
    if(dropped.length){
      notice.innerHTML="<b>Re-planned.</b> Dropped <b>"+dropped.join(", ")+"</b> so the loop still fits your "+
        fmtDur(state.minutes)+" — you're back by "+fmtClock(t0+route.totalMins+state.extra)+" as planned.";
      notice.classList.add("show");
    } else {
      notice.innerHTML="<b>Absorbed.</b> You had slack in the loop, so no stops were dropped — the schedule just tightened.";
      notice.classList.add("show");
    }
  } else if(!state.extra){ notice.classList.remove("show"); }
  /* Category-fit caveat: one quiet line, generated from this route,
     whenever a selected category is limited (1–2 genuine places) or
     absent in this city — what was included and what filled the rest.
     Lives in its own element so it never fights the re-plan notice. */
  var caveatText=interestCaveatText(route);
  var cavEl=$("interestCaveat");
  if(cavEl){
    if(caveatText){ cavEl.textContent=caveatText; cavEl.classList.add("show"); }
    else { cavEl.textContent=""; cavEl.classList.remove("show"); }
  }
  /* Honest focus check: a plentiful selected interest that still yields
     fewer than 2 matching stops (tight budget) is said out loud too.
     Skipped when the caveat above already explained this selection. */
  if(state.interests.length && route.stops.length && !notice.classList.contains("show") && !caveatText){
    var matchStops=route.stops.filter(function(p){ return p.cats.some(function(c){ return state.interests.indexOf(c)>=0; }); }).length;
    if(matchStops<2){
      notice.innerHTML="<b>Heads up.</b> Only "+matchStops+" stop"+(matchStops===1?"":"s")+" in this loop really matches "+
        state.interests.map(function(c){return catLabel(c);}).join(" + ")+
        " — the rest keep the loop honest inside your "+fmtDur(state.minutes)+" rather than padding the theme.";
      notice.classList.add("show");
    }
  }
  $("resetLinger").style.display = state.extra? "" : "none";

  /* timeline */
  var tl=$("timeline"), html="", clock=t0+state.extra, rows=[];
  var startBlurb = "";
  html+='<div class="tl-item start" data-start="1"><div class="tl-num">S</div><div class="tl-body">'+
    '<div class="tl-top"><span class="tl-name">'+route.start.label+' — start</span>'+
    '<span class="tl-clock">'+fmtClock(clock)+'</span></div>'+
    '</div></div>';
  route.stops.forEach(function(p,i){
    var leg=route.legs[i]; clock+=leg.mins;
    var stay = (p.effMins||p.mins);
    var arrive=clock; clock+=stay;
    var stayLabel = stay+" "+(state.pace==="moving" ? t("pause") : state.pace==="stops" ? t("explore") : t("stopWord"));
    var tags=p.cats.map(function(c){return '<span class="tag" style="background:'+CATS[c].color+'">'+catLabel(c)+'</span>';}).join("");
    var info=leg.info||{};
    var streetKm = info.streetKm||(leg.dist*1.35);
    var matchCat=p.cats.filter(function(c){return state.interests.indexOf(c)>=0;})[0]||p.cats[0];
    var whyLine=t("why")+": "+(matchCat?catLabel(matchCat):"")+" \u00b7 "+fmtDist(streetKm)+" \u00b7 "+stay+" "+(state.pace==="moving"?t("pause"):t("stopWord"));
    /* compact dwell + cost line, e.g. "60 min · highlights visit · ~$30 entry" */
    var costLine="";
    if(p.stopMode==="passby"){
      costLine=stay+" min \u00b7 "+t("passBy")+" \u00b7 "+t("entryCosts").toLowerCase()+" ~"+fmtCost(p.entryCost||0)+" "+t("entryIfGoIn");
      var reasonTxt = p.downgradeReason==="free" ? t("becauseFree") : p.downgradeReason==="pace" ? t("becauseMoving") : t("becauseTime");
      whyLine="Pass-by — "+t("typicalNeeds")+" "+fmtTypical(p)+" ("+reasonTxt+")";
    } else if(p.visitKind==="ticketed-indoor"){
      var lbl = p.visitLabel==="typical visit" ? t("typicalVisit") : t("highlightsVisit");
      costLine=stay+" min \u00b7 "+lbl+" \u00b7 ~"+fmtCost(p.entryCost||0)+" entry";
      if(stay < (p.visitTypicalMin||0)) costLine+=' <span class="cost-note">· typical visit '+fmtTypical(p)+'</span>';
      if(p.costNote) costLine+=' <span class="cost-note">· '+p.costNote+'</span>';
    } else if(p.visitKind==="food"){
      costLine=stay+" min \u00b7 "+t("payAsYouEat");
    } else {
      costLine=stay+" min \u00b7 "+t("freeWord");
      if(p.visitKind==="free-indoor" && stay < (p.visitTypicalMin||0)) costLine+=' <span class="cost-note">· typical visit '+fmtTypical(p)+'</span>';
      if(p.costNote) costLine+=' <span class="cost-note">· '+p.costNote+'</span>';
    }
    if(p.ticketUrl) costLine+=' \u00b7 <a class="ticket-link" href="'+p.ticketUrl+'" target="_blank" rel="noopener">'+t("tickets")+' \u2197</a>';
    var addrLine = p.address ? '<div class="tl-addr">'+p.address+'</div>' : '';
    var addrInline = p.address ? '<p class="tl-addr-inline" title="'+p.address.replace(/"/g,"&quot;")+'">'+p.address+'</p>' : '';
    var legLabel = fmtDist(streetKm)+' street distance · '+fmtDur(leg.mins)+' · '+modeLabel(state.mode)+' · '+(info.elevDiff>=0?'+':'')+(info.elevDiff||0)+' m · '+(info.grade?info.grade.toFixed(1):'0')+'% grade ('+(info.steepLabel||'Flat')+')'+(info.hillMins>=2?' · +'+fmtDur(info.hillMins)+' for the climb':'')+(info.blocked?' · ⚠ SIMULATED BLOCKAGE — detour +'+fmtDist(info.detourKm||0)+', +'+fmtDur(info.detourMins||0):' · Blockage: Not verified (no live feed)');
    var blockBtn = '<button class="block-btn'+(info.blocked?' is-blocked':'')+'" data-block="'+p.name.replace(/"/g,"&quot;")+'">'+(info.blocked?'Clear simulated blockage':'Simulate blockage on this leg')+'</button>';
    if(state.pace==="moving" && leg.mins>=8) legLabel += " — scenic stretch, this leg is part of the experience";
    if(state.pace==="moving" && i===0) legLabel += " · head out and settle into the rhythm first";
    html+='<div class="tl-item" data-stop="'+i+'"><div class="tl-num">'+(i+1)+'</div><div class="tl-body">'+
      '<div class="tl-top"><span class="tl-name">'+p.name+'</span><span class="tl-clock">'+fmtClock(arrive)+' – '+fmtClock(clock)+'</span>'+
      '<button class="tl-remove" data-remove="'+p.name.replace(/"/g,"&quot;")+'" aria-label="Remove '+p.name.replace(/"/g,"&quot;")+'">'+t("remove")+' ✕</button></div>'+
      '<div class="tl-meta">'+tags+'<span class="tag stay">'+stayLabel+'</span></div>'+
      '<p class="tl-why">'+whyLine+'</p>'+
      '<p class="tl-cost">'+costLine+'</p>'+
      addrInline+
      '<p class="tl-blurb">'+p.blurb+'</p>'+
      '<button class="tl-expand" data-expand="1">'+t("details")+' ▾</button>'+
      '<div class="tl-more">'+addrLine+'<div class="tl-leg">↑ '+legLabel+'</div><div>'+blockBtn+'</div></div>'+
      '</div></div>';
  });
  if(route.stops.length){
    var lastLeg=route.legs[route.legs.length-1]; clock+=lastLeg.mins;
    html+='<div class="tl-item finish" data-start="1"><div class="tl-num">✓</div><div class="tl-body">'+
      '<div class="tl-top"><span class="tl-name">'+t("backAt")+' '+route.start.label+'</span><span class="tl-clock">'+fmtClock(clock)+'</span></div>'+
      '<p class="tl-blurb">'+t("loopDone")+' — '+fmtDist(lastLeg.dist*1.35)+' · '+fmtDur(lastLeg.mins)+'</p></div></div>';
  } else {
    html+='<div class="tl-item"><div class="tl-num">!</div><div class="tl-body"><div class="tl-top"><span class="tl-name">'+t("noStops")+'</span></div>'+
      '<p class="tl-blurb">'+t("noStopsBody")+'</p></div></div>';
  }
  tl.innerHTML=html;
  tl.querySelectorAll("[data-block]").forEach(function(b){
    b.addEventListener("click",function(){ var n=b.getAttribute("data-block"); if(state.blocked[n]) delete state.blocked[n]; else state.blocked[n]=true; toast(state.blocked[n]?"Blockage simulated — loop re-routed & re-timed":"Blockage cleared"); render(); });
  });
  tl.querySelectorAll("[data-expand]").forEach(function(b){
    b.addEventListener("click",function(){ var it=b.closest(".tl-item"); var open=it.classList.toggle("expanded"); b.textContent=(open?t("less"):t("details"))+(open?" ▴":" ▾"); });
  });
  tl.querySelectorAll("[data-remove]").forEach(function(b){
    b.addEventListener("click",function(){
      state.banned[b.getAttribute("data-remove")]=true;
      toast("Removed — route re-planned"); render();
    });
  });
  /* Stop-tap focus: tapping a row body focuses the map on that stop.
     Inner controls (Details, Remove, block simulation, ticket links)
     keep their own behaviour and never trigger focus. */
  tl.querySelectorAll(".tl-item[data-stop]").forEach(function(row){
    row.addEventListener("click",function(e){
      if(e.target.closest("button")||e.target.closest("a")) return;
      var idx=parseInt(row.getAttribute("data-stop"),10);
      var p=route.stops[idx]; if(!p) return;
      focusOnStop(p.lat, p.lng, idx, p.name);
    });
  });
  tl.querySelectorAll(".tl-item[data-start]").forEach(function(row){
    row.addEventListener("click",function(e){
      if(e.target.closest("button")||e.target.closest("a")) return;
      focusOnStop(route.start.lat, route.start.lng, -1, route.start.label);
    });
  });
  /* Sheet-nav chrome counts (minimized Stops button + peek row) */
  var nStops=route.stops.length;
  var sc=$("sheetStopsCount"); if(sc) sc.textContent=nStops;
  var sb=$("sheetStopsBtn"); if(sb) sb.disabled = nStops===0;
  var ec=$("seeStopsCount"); if(ec) ec.textContent=nStops;
  var sr=$("seeStopsRow"); if(sr) sr.hidden = nStops===0;
  var rs=$("railSummary"); if(rs){ try{ rs.textContent=modeLabel(state.mode)+" · "+fmtDur(state.minutes)+" · "+interestsSummaryText(); }catch(e){} }
  var rm=$("railMeta"); if(rm){ try{ rm.textContent=fmtDist(route.distKm)+" · "+t("backBy")+" "+fmtClock(t0+route.totalMins+state.extra); }catch(e){} }

  /* google maps link */
  function mapsQ(pt,name,isStart){
    if(pt.address) return (name && pt.address.toLowerCase().indexOf(name.toLowerCase())!==0) ? name+", "+pt.address : pt.address;
    if(isStart) return pt.lat+","+pt.lng;
    if(name) return name+", "+CITIES[state.city].name;
    return pt.lat+","+pt.lng;
  }
  var startQ=mapsQ(route.start, route.start.label, true);
  var wp=route.stops.map(function(p){return mapsQ(p,p.name,false);}).join("|");
  var gurl="https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(startQ)+
    "&destination="+encodeURIComponent(startQ)+(wp?"&waypoints="+encodeURIComponent(wp):"")+
    "&travelmode="+mode.gmode;
  $("gmapsLink").href=gurl;

  state.routeSeq++; state.realRouteCoords=null; renderMap(route); fetchRealRouting(route, state.routeSeq); checkOverpassBlockages(route);
  try{ if(typeof updateOnRoute==="function") updateOnRoute(); }catch(e){}
}


/* ===== Stop-tap focus =====
   The map handle exposes selectPlace (marker highlight) but no camera
   API, so focusing re-mounts the map with a centre + zoom: the mount
   skips its fit-bounds when a centre is given and centres there.
   FOCUS_ZOOM 15 = street / neighbourhood level. A name callout is not
   supported by the map layer with HTML markers, so the focused stop's
   name is shown in a small pill above the centred marker (#focusLabel)
   alongside the enlarged accent marker (pin--on via selectPlace). */
var FOCUS_ZOOM=15, focusReq=null;
function isDesktopLayout(){ return !!(window.matchMedia && window.matchMedia("(min-width: 1024px)").matches); }
function focusOnStop(lat,lng,index,name){
  if(typeof onRoute!=="undefined" && onRoute && onRoute.active) return;
  var r=state.route; if(!r) return;
  focusReq={lat:lat,lng:lng,index:index};
  renderMap(r, true);
  var fl=$("focusLabel");
  if(fl){ if(name){ fl.textContent=name; fl.hidden=false; } else { fl.hidden=true; } }
  if(!isDesktopLayout()){
    if(typeof window.__setSheetState==="function") window.__setSheetState("minimized");
    window.scrollTo({top:0,behavior:"smooth"});
  }
}
function renderMap(route, skipFetch){
  var fb=$("mapFallback"), mapEl=$("map");
  fb.style.display="none"; mapEl.style.display="";
  var places=route.stops.map(function(p){return {label:p.name, lat:p.lat, lng:p.lng, locality:CITIES[state.city].name};});
  var coords = state.realRouteCoords && skipFetch ? state.realRouteCoords : detailedCoords(route);
  var overlays=[];
  if(route.stops.length) overlays.push({
    id:"route", data:{type:"FeatureCollection",features:[{type:"Feature",geometry:{type:"LineString",coordinates:coords},properties:{}}]},
    layers:[{id:"route-line", type:"line", source:"route",
      layout:{"line-cap":"round","line-join":"round"},
      paint:{"line-color":"#e4572e","line-width":4,"line-opacity":0.9}}]
  });
  if(route.start && route.start.custom){
    overlays.push({
      id:"you", data:{type:"FeatureCollection",features:[{type:"Feature",geometry:{type:"Point",coordinates:[route.start.lng,route.start.lat]},properties:{}}]},
      layers:[
        {id:"you-halo", type:"circle", source:"you", paint:{"circle-radius":12,"circle-color":"#0e7c66","circle-opacity":0.3}},
        {id:"you-dot", type:"circle", source:"you", paint:{"circle-radius":6.5,"circle-color":"#0e7c66","circle-stroke-color":"#ffffff","circle-stroke-width":2.5}}
      ]
    });
  }
  var rows=Array.prototype.slice.call(document.querySelectorAll("#timeline .tl-item[data-stop]"));
  try{
    if(mapHandle && mapHandle.destroy) mapHandle.destroy();
    mapEl.innerHTML="";
    if(!places.length) throw new Error("no places");
    /* Map controls must never sit under the app's floating chrome.
       Touch/mobile: no zoom +/- or compass control at all (Google/Apple
       Maps pattern) — MapLibre keeps pinch-zoom (touchZoomRotate) and
       double-tap zoom enabled by default, and we pass touchZoomRotate
       explicitly so it stays on. Desktop: keep the control but park it
       bottom-end (bottom-right), vertically clear of the top bar, route
       pill and weather chip, where the docked sheet (bottom-left) never
       reaches. */
    var narrowMap = window.innerWidth<1024;
    var mountOpts={places:places, rows:rows, baseStyle:"light", overlays:overlays,
       showNavigationControl:!narrowMap,
       navigationControlPosition:"bottom-end",
       hideNavigationCompass:false,
       touchZoomRotate:true};
    if(focusReq && typeof focusReq.lat==="number" && typeof focusReq.lng==="number"){
      mountOpts.center={lat:focusReq.lat, lng:focusReq.lng};
      mountOpts.zoom=FOCUS_ZOOM;
    }
    mapHandle=MapHelpers.mountPlaceListMap(mapEl, mountOpts,
      function(){ showMapFallback(route); });
    if(focusReq && mapHandle && mapHandle.selectPlace && typeof focusReq.index==="number" && focusReq.index>=0){
      try{ mapHandle.selectPlace(focusReq.index); }catch(e){}
      rows.forEach(function(r,i){ r.classList.toggle("map-selected", i===focusReq.index); });
    }
    if(!mapHandle) showMapFallback(route);
  }catch(e){ showMapFallback(route); }
}

function showMapFallback(route){
  var mapEl=$("map"), fb=$("mapFallback");
  mapEl.style.display="none"; fb.style.display="block";
  var pts=[route.start].concat(route.stops);
  if(!pts.length){ fb.innerHTML=""; return; }
  var lats=pts.map(function(p){return p.lat;}), lngs=pts.map(function(p){return p.lng;});
  var minLa=Math.min.apply(null,lats), maxLa=Math.max.apply(null,lats),
      minLo=Math.min.apply(null,lngs), maxLo=Math.max.apply(null,lngs);
  var pad=0.12, W=640, H=340;
  function X(lng){ return 30+((lng-minLo)/((maxLo-minLo)||1)*(W-60)) ; }
  function Y(lat){ return 20+((maxLa-lat)/((maxLa-minLa)||1)*(H-40)) ; }
  /* jitter identical points (start may equal a POI) */
  var seen={}, proj=pts.map(function(p,i){
    var x=X(p.lng), y=Y(p.lat), k=Math.round(x)+","+Math.round(y);
    if(seen[k]){ x+=14; y-=10; } seen[k]=1;
    return {x:x,y:y,p:p,i:i};
  });
  var det=detailedCoords(route); var path=det.map(function(c,i){ var px=30+((c[0]-minLo)/((maxLo-minLo)||1)*(W-60)), py=20+((maxLa-c[1])/((maxLa-minLa)||1)*(H-40)); return (i?"L":"M")+px.toFixed(1)+" "+py.toFixed(1); }).join(" ")+" Z";
  var dots=proj.map(function(q){
    if(q.i===0) return '<circle cx="'+q.x+'" cy="'+q.y+'" r="13" fill="#0e7c66"/><text x="'+q.x+'" y="'+(q.y+5)+'" text-anchor="middle" fill="#fff" font-size="12" font-weight="800" font-family="Archivo">S</text>';
    return '<circle cx="'+q.x+'" cy="'+q.y+'" r="13" fill="#e4572e"/><text x="'+q.x+'" y="'+(q.y+5)+'" text-anchor="middle" fill="#fff" font-size="12" font-weight="800" font-family="Archivo">'+q.i+'</text>';
  }).join("");
  var labels=proj.map(function(q){
    return '<text x="'+(q.x+17)+'" y="'+(q.y+4)+'" font-size="11.5" font-weight="700" fill="currentColor" font-family="Archivo">'+(q.p.name||q.p.label||"").replace(/&/g,"&amp;").slice(0,26)+'</text>';
  }).join("");
  fb.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Route diagram for your loop">'+
    '<path d="'+path+'" fill="none" stroke="#e4572e" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="1 0"/>'+dots+labels+'</svg>'+
    '<p style="margin:4px 2px 0;color:var(--muted);font-size:12.5px">Route diagram — the interactive map could not load here, but your numbered stops are in order below.</p>';
}

/* ================= CONTROLS ================= */
var MODE_ORDER=["bike","ebike","scooter","walk"];
function buildControls(){
  /* cities: summary row + in-place searchable picker (see renderCityPicker) */
  renderCityPicker();
  /* starts — "My location" (GPS) first, the city's built-in starts, then
     the user's own saved points in a "Mine" group, then the add row */
  var mineHtml="";
  if(personalStarts.length){
    mineHtml='<optgroup label="'+t("psMine")+'">'+personalStarts.map(function(p){
      return '<option value="mine:'+p.id+'"'+(state.customStartId===p.id?" selected":"")+'>'+p.name.replace(/</g,"&lt;")+'</option>';
    }).join("")+'</optgroup>';
  }
  $("startSel").innerHTML='<option value="myloc"'+(state.customStart&&!state.customStartId?" selected":"")+'>📍 '+t("myLocation")+'</option>'+
    CITIES[state.city].starts.map(function(s,i){
      return '<option value="'+i+'"'+(!state.customStart && i===state.startIdx?" selected":"")+'>'+s.label+'</option>';
    }).join("")+mineHtml+
    '<option value="__add__">'+t("addMyStart")+'</option>';
  syncLocBtn();
  /* modes */
  $("modeGrid").innerHTML=MODE_ORDER.map(function(k){
    var m=MODES[k];
    return '<button class="mode-btn" data-mode="'+k+'" aria-pressed="'+(k===state.mode)+'">'+m.icon+
      '<span><span class="mt">'+modeLabel(k)+'</span><span class="ms" style="display:block">'+fmtSpeed(m.speed)+'</span></span></button>';
  }).join("");
  $("modeGrid").querySelectorAll("[data-mode]").forEach(function(b){
    b.addEventListener("click",function(){
      state.mode=b.getAttribute("data-mode");
      $("modeGrid").querySelectorAll("[data-mode]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
      syncTimeLabel(); render();
    });
  });
  /* time chips */
  $("timeChips").innerHTML=[45,60,90,120,180,240,300,360].map(function(m){
    return '<button class="tchip" data-t="'+m+'" aria-pressed="'+(m===state.minutes)+'">'+fmtDur(m)+'</button>';
  }).join("");
  $("timeChips").querySelectorAll("[data-t]").forEach(function(b){
    b.addEventListener("click",function(){ setMinutes(parseInt(b.getAttribute("data-t"),10)); render(); });
  });
  /* interests: summary dropdown row + in-place checklist (see renderInterests) */
  renderInterests();
  /* pace */
  function paceBar(k){
    if(k==="stops") return '<span class="pace-bar" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
    if(k==="moving") return '<span class="pace-bar" aria-hidden="true"><span class="line"></span><i></i><span class="line"></span><i></i><span class="line"></span></span>';
    return '<span class="pace-bar" aria-hidden="true"><i></i><span class="line"></span><i></i><span class="line"></span><i></i></span>';
  }
  $("paceGrid").innerHTML=Object.keys(PACES).map(function(k){
    var p=PACES[k];
    var pl=(PACE_I18N[state.lang]||PACE_I18N.en)[k];
    return '<button class="pace-btn" data-pace="'+k+'" aria-pressed="'+(k===state.pace)+'">'+paceBar(k)+
      '<span style="flex:1;min-width:0"><span class="pt">'+pl[0]+'</span><span class="ps" style="display:block">'+p.desc+'</span></span></button>';
  }).join("");
  $("paceGrid").querySelectorAll("[data-pace]").forEach(function(b){
    b.addEventListener("click",function(){
      state.pace=b.getAttribute("data-pace");
      $("paceGrid").querySelectorAll("[data-pace]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
      render();
      var r=state.route;
      if(r) toast(PACES[state.pace].label+" — "+r.stops.length+" stops · "+Math.round(r.moveMins/Math.max(1,r.totalMins)*100)+"% moving · "+fmtDist(r.distKm));
    });
  });
  syncTimeLabel();
}
function catFitNote(cityKey, catKey){
  var f=catFit(cityKey, catKey);
  if(f.level==="plenty") return f.count+" "+t("fitStops");
  if(f.level==="limited") return t("fitLimited")+" · "+f.count+" "+(f.count===1?t("fitStop"):t("fitStops"));
  return t("fitNone");
}
/* Selections persist across cities now (nothing is pruned on a switch);
   kept as a no-op so existing call sites stay valid. */
function pruneInterests(){}
/* One quiet caveat line for every selected limited/none category,
   generated from the actual route: which genuine fits were included,
   and which categories filled the rest. Empty string when every
   selected category is plentiful in this city. */
function interestCaveatText(route){
  if(!state.interests.length || !route || !route.stops.length) return "";
  var city=CITIES[state.city], sentences=[];
  state.interests.forEach(function(k){
    var fit=catFit(state.city, k);
    if(fit.level==="plenty") return;
    var label=catLabel(k);
    var included=route.stops.filter(function(p){ return (p.cats||[]).indexOf(k)>=0; });
    var fillers=fillerCats(route, k).map(function(c){ return catLabel(c).toLowerCase(); });
    var fillerTxt=fillers.join(" and ");
    if(fit.level==="none"){
      var hint=(FAR_HINTS[state.city]||{})[k];
      sentences.push("There's no "+label.toLowerCase()+" stop in "+city.name+" within loop range"+
        (hint ? " ("+hint+")" : "")+
        (fillerTxt ? ", so this loop leans on "+fillerTxt+" instead." : ", so this loop keeps to what's nearby instead."));
    } else if(included.length){
      var names=included.map(function(p){ return p.name; });
      var nameTxt = names.length<=2 ? names.join(" and ")
        : names.slice(0,2).join(", ")+" and "+(names.length-2)+" more";
      sentences.push(label+" is limited in "+city.name+" — included "+nameTxt+
        (fillerTxt ? " and filled the rest with "+fillerTxt+"." : "."));
    } else {
      var genuine=city.pois.filter(function(p){ return (p.cats||[]).indexOf(k)>=0; })
        .map(function(p){ return p.name; });
      sentences.push(label+" is limited in "+city.name+" — "+genuine.join(" and ")+
        (genuine.length>1 ? " are" : " is")+" here, but didn't fit this loop's time"+
        (fillerTxt ? ", so it leans on "+fillerTxt+" instead." : "."));
    }
  });
  return sentences.join(" ");
}
/* ===== Interests dropdown: summary row always shows the selection; checklist opens in place ===== */
var intOpen=false;
function interestsSummaryText(){
  var keys=Object.keys(CATS);
  var sel=keys.filter(function(k){ return state.interests.indexOf(k)>=0; });
  if(!sel.length) return t("intAny");
  if(sel.length===keys.length) return t("intAll");
  var names=sel.map(function(k){ return catLabel(k); });
  if(names.length<=2) return names.join(", ");
  return names.slice(0,2).join(", ")+" +"+(names.length-2);
}
function renderInterests(){
  var lbl=$("intSummaryLabel"); if(lbl) lbl.textContent=t("interests");
  var val=$("intSummaryVal"); if(val) val.textContent=interestsSummaryText();
  var done=$("intDone"); if(done) done.textContent=t("done");
  var list=$("intList"); if(!list) return;
  list.innerHTML=Object.keys(CATS).map(function(k){
    var on=state.interests.indexOf(k)>=0;
    return '<button type="button" class="int-row" data-int="'+k+'" aria-pressed="'+on+'"><span class="int-row-name">'+catLabel(k)+'</span><span class="int-row-fit">'+catFitNote(state.city,k)+'</span><span class="int-check" aria-hidden="true">'+(on?"✓":"")+'</span></button>';
  }).join("");
  list.querySelectorAll("[data-int]").forEach(function(b){
    b.addEventListener("click",function(){ toggleInterest(b.getAttribute("data-int")); });
  });
  var panel=$("intPanel"); if(panel) panel.hidden=!intOpen;
  var sum=$("intSummary");
  if(sum){ sum.setAttribute("aria-expanded", intOpen?"true":"false"); sum.classList.toggle("open", intOpen); }
}
function toggleInterest(k){
  var i=state.interests.indexOf(k);
  if(i>=0) state.interests.splice(i,1); else state.interests.push(k);
  /* keep canonical category order so the summary text is stable */
  state.interests=Object.keys(CATS).filter(function(c){ return state.interests.indexOf(c)>=0; });
  renderInterests();
  render();
}
function setIntOpen(on){
  intOpen=!!on;
  var panel=$("intPanel"); if(panel) panel.hidden=!intOpen;
  var sum=$("intSummary");
  if(sum){ sum.setAttribute("aria-expanded", intOpen?"true":"false"); sum.classList.toggle("open", intOpen); }
}
(function(){
  var sum=$("intSummary"); if(sum) sum.addEventListener("click",function(){ setIntOpen(!intOpen); });
  var done=$("intDone"); if(done) done.addEventListener("click",function(){ setIntOpen(false); });
  var gen=$("genBtn"); if(gen) gen.addEventListener("click",function(){ setIntOpen(false); });
  var mapLayer=$("stagePanel"); if(mapLayer) mapLayer.addEventListener("pointerdown",function(){ if(intOpen) setIntOpen(false); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape" && intOpen) setIntOpen(false); });
})();
/* ===== City picker: summary row always shows the current city; searchable list opens in place ===== */
var cityOpen=false, cityQuery="";
function renderCityPicker(){
  var lbl=$("citySummaryLabel"); if(lbl) lbl.textContent=t("city");
  var val=$("citySummaryVal"); if(val) val.textContent=CITIES[state.city].name;
  var done=$("cityDone"); if(done) done.textContent=t("done");
  var search=$("citySearch"); if(search) search.setAttribute("placeholder", t("searchCities")+"…");
  renderCityList();
  var panel=$("cityPanel"); if(panel) panel.hidden=!cityOpen;
  var sum=$("citySummary");
  if(sum){ sum.setAttribute("aria-expanded", cityOpen?"true":"false"); sum.classList.toggle("open", cityOpen); }
}
function renderCityList(){
  var list=$("cityList"); if(!list) return;
  var q=cityQuery.trim().toLowerCase();
  var html="";
  if(!q && state.customStart){
    var near=nearestCityTo(state.customStart.lat, state.customStart.lng);
    html+='<button type="button" class="int-row city-row" data-city-pick="'+near.key+'"><span class="city-row-main"><span class="city-row-name">📍 '+t("nearestCity")+': '+CITIES[near.key].name+'</span><span class="city-row-country">'+t("from")+' '+t("myLocation")+' · ~'+fmtDist(near.distKm)+'</span></span><span class="int-check" aria-hidden="true"></span></button>';
  }
  var keys=Object.keys(CITIES).filter(function(k){
    if(!q) return true;
    var c=CITIES[k];
    return c.name.toLowerCase().indexOf(q)>=0 || (c.country||"").toLowerCase().indexOf(q)>=0;
  });
  /* Group by country: countries alphabetical, cities alphabetical within
     each country. Headers render only for groups that have a match. */
  var byCountry={};
  keys.forEach(function(k){
    var co=CITIES[k].country||"";
    if(!byCountry[co]) byCountry[co]=[];
    byCountry[co].push(k);
  });
  Object.keys(byCountry).sort(function(a,b){ return a<b?-1:(a>b?1:0); }).forEach(function(co){
    var groupKeys=byCountry[co].slice().sort(function(a,b){
      var na=CITIES[a].name, nb=CITIES[b].name;
      return na<nb?-1:(na>nb?1:0);
    });
    html+='<div class="city-group-header" role="presentation">'+co+'</div>';
    html+=groupKeys.map(function(k){
      var c=CITIES[k], on=k===state.city;
      return '<button type="button" class="int-row city-row" data-city-pick="'+k+'" aria-pressed="'+on+'"><span class="city-row-main"><span class="city-row-name">'+c.name+'</span><span class="city-row-country">'+c.country+'</span></span><span class="int-check" aria-hidden="true">'+(on?"✓":"")+'</span></button>';
    }).join("");
  });
  if(!keys.length) html+='<div class="city-empty">'+t("noCityMatch")+'</div>';
  list.innerHTML=html;
  list.querySelectorAll("[data-city-pick]").forEach(function(b){
    b.addEventListener("click",function(){ selectCity(b.getAttribute("data-city-pick")); });
  });
}
function selectCity(key){
  if(!CITIES[key]) return;
  state.city=key; state.startIdx=0; state.customStart=null; state.customStartId=null; state.banned={}; state.extra=0; state.shuffle=0;
  pruneInterests(); clearDescribeNote();
  setCityOpen(false);
  hideLocMsg(); buildControls(); render(); fetchLiveWeather();
}
function setCityOpen(on){
  cityOpen=!!on;
  if(cityOpen){ cityQuery=""; var s=$("citySearch"); if(s) s.value=""; if(typeof setIntOpen==="function") setIntOpen(false); }
  var panel=$("cityPanel"); if(panel) panel.hidden=!cityOpen;
  var sum=$("citySummary");
  if(sum){ sum.setAttribute("aria-expanded", cityOpen?"true":"false"); sum.classList.toggle("open", cityOpen); }
  if(cityOpen) renderCityList();
}
(function(){
  var sum=$("citySummary"); if(sum) sum.addEventListener("click",function(){ setCityOpen(!cityOpen); });
  var done=$("cityDone"); if(done) done.addEventListener("click",function(){ setCityOpen(false); });
  var search=$("citySearch"); if(search) search.addEventListener("input",function(){ cityQuery=search.value; renderCityList(); });
  var gen=$("genBtn"); if(gen) gen.addEventListener("click",function(){ setCityOpen(false); });
  var mapLayer=$("stagePanel"); if(mapLayer) mapLayer.addEventListener("pointerdown",function(){ if(cityOpen) setCityOpen(false); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape" && cityOpen) setCityOpen(false); });
})();
function setMinutes(m){
  state.minutes=m; $("timeRange").value=m;
  $("timeChips").querySelectorAll("[data-t]").forEach(function(x){x.setAttribute("aria-pressed", parseInt(x.getAttribute("data-t"),10)===m?"true":"false");});
  syncTimeLabel();
}
function syncTimeLabel(){
  $("timeVal").textContent=fmtDur(state.minutes);
  var d=MODES[state.mode].speed*(state.minutes/60);
  $("timeDist").textContent="≈ up to "+fmtDist(d)+" of range";
}

/* paid-stops preference (static markup, wired once) */
function syncPaidUI(){
  var row=$("paidRow"); if(!row) return;
  row.querySelectorAll("[data-paid]").forEach(function(x){ x.setAttribute("aria-pressed", x.getAttribute("data-paid")===state.paidPref ? "true" : "false"); });
}
$("paidRow").querySelectorAll("[data-paid]").forEach(function(b){
  b.addEventListener("click",function(){
    state.paidPref=b.getAttribute("data-paid");
    syncPaidUI(); render();
    toast(state.paidPref==="free" ? t("preferFree")+" — ticketed places become photo stops" : t("paidOk")+" — museums can be real visits");
  });
});

/* units toggle (static markup, wired once) */
$("unitRow").querySelectorAll("[data-unit]").forEach(function(b){
  b.addEventListener("click",function(){
    var chosen=b.getAttribute("data-unit");
    state.unitManual=true;
    if(state.unit === chosen){ syncUnitUI(); return; }
    state.unit = chosen;
    syncUnitUI();
    buildControls(); render();
    toast(state.unit === "mi" ? "Distances in miles (mph)" : "Distances in kilometres (km/h)");
  });
});


/* weather / topo / blockage controls */
$("weatherRow").querySelectorAll("[data-weather]").forEach(function(b){
  b.addEventListener("click",function(){
    state.weatherMode=b.getAttribute("data-weather");
    $("weatherRow").querySelectorAll("[data-weather]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
    if(state.weatherMode==="live"){ state.liveWeather=null; fetchLiveWeather(); }
    render(); toast("Weather: "+effectiveWeather().label+" ("+effectiveWeather().source+")");
  });
});
$("topoRow").querySelectorAll("[data-topo]").forEach(function(b){
  b.addEventListener("click",function(){
    state.topo=b.getAttribute("data-topo");
    $("topoRow").querySelectorAll("[data-topo]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
    render(); toast(state.topo==="flat"?"Prefer flat — steep climbs penalised":state.topo==="hills"?"Hills fine — hill penalty reduced":"Topography: Balanced");
  });
});
var cb=$("clearBlocks"); if(cb) cb.addEventListener("click",function(){ state.blocked={}; render(); toast("Simulated blockages cleared — legs back to Not verified"); });

/* events */
$("timeRange").addEventListener("input",function(){ setMinutes(parseInt(this.value,10)); });
$("timeRange").addEventListener("change",render);
/* ---- My location: geolocation is requested ONLY when the user taps it ---- */
function syncLocBtn(){ var b=$("myLocBtn"); if(b) b.setAttribute("aria-pressed", state.customStart?"true":"false"); }
function showLocMsg(text, fallback){
  var box=$("locMsg"); if(!box) return;
  box.innerHTML="";
  var span=document.createElement("span"); span.textContent=text; span.style.flex="1 1 auto"; box.appendChild(span);
  if(fallback){
    var btn=document.createElement("button"); btn.type="button"; btn.className="loc-fallback";
    btn.textContent=t("exploreInstead")+" "+CITIES[fallback.key].name;
    btn.addEventListener("click",function(){
      state.city=fallback.key; state.startIdx=0; state.customStart=null; state.customStartId=null; state.banned={}; state.extra=0;
      pruneInterests(); clearDescribeNote();
      hideLocMsg(); buildControls(); render(); fetchLiveWeather();
    });
    box.appendChild(btn);
  }
  box.classList.add("show");
}
function hideLocMsg(){ var box=$("locMsg"); if(box){ box.classList.remove("show"); box.innerHTML=""; } }
function restoreStartSelect(){
  var sel=$("startSel"); if(!sel) return;
  sel.value = state.customStartId ? "mine:"+state.customStartId : (state.customStart ? "myloc" : String(state.prevStartIdx));
  syncLocBtn();
}
function geoFail(msgKey){
  var btn=$("myLocBtn"); if(btn) btn.disabled=false;
  restoreStartSelect();
  showLocMsg(t(msgKey), null);
}
function requestMyLocation(){
  if(!("geolocation" in navigator) || !navigator.geolocation || !navigator.geolocation.getCurrentPosition){
    geoFail("locUnsupported"); return;
  }
  state.prevStartIdx = state.startIdx;
  var sel=$("startSel"); if(sel) sel.value="myloc";
  var btn=$("myLocBtn"); if(btn) btn.disabled=true;
  showLocMsg(t("locating"), null);
  navigator.geolocation.getCurrentPosition(function(pos){
    var btn2=$("myLocBtn"); if(btn2) btn2.disabled=false;
    var lat=pos.coords.latitude, lng=pos.coords.longitude;
    /* Auto units from location (never blocks, never overrides a manual choice) */
    try{ resolveCountryAndAutoUnit(lat,lng); }catch(e){}
    var near=nearestCityTo(lat,lng);
    if(near.distKm<=40){
      state.city=near.key;
      state.customStart={lat:lat, lng:lng, elev:nearestKnownElev(near.key, lat, lng)};
      state.customStartId=null;
      state.banned={}; state.extra=0;
      pruneInterests(); clearDescribeNote();
      buildControls(); render(); fetchLiveWeather();
      showLocMsg("📍 "+t("usingLoc")+" — "+CITIES[near.key].name, null);
      toast("📍 "+t("myLocation")+" — "+CITIES[near.key].name);
    } else {
      restoreStartSelect();
      showLocMsg(t("locOutside")+" — "+t("nearestIs")+" "+CITIES[near.key].name+", ~"+fmtDist(near.distKm)+" "+t("away")+".", near);
    }
  }, function(err){
    geoFail(err && err.code===1 ? "locDenied" : "locUnavailable");
  }, {enableHighAccuracy:false, timeout:12000, maximumAge:300000});
}
$("myLocBtn").addEventListener("click", requestMyLocation);
$("startSel").addEventListener("change",function(){
  if(this.value==="myloc"){ state.customStartId=null; requestMyLocation(); return; }
  if(this.value==="__add__"){ restoreStartSelect(); openAddStart(); return; }
  if(this.value.indexOf("mine:")===0){
    var wantId=this.value.slice(5);
    var mp=personalStarts.filter(function(p){ return p.id===wantId; })[0];
    if(mp){ applySavedStart(mp); return; }
  }
  state.customStart=null; state.customStartId=null; state.startIdx=parseInt(this.value,10); state.banned={};
  hideLocMsg(); syncLocBtn(); render(); fetchLiveWeather();
});
$("startTime").addEventListener("change",render);
$("genBtn").addEventListener("click",function(){ state.banned={}; clearDescribeNote(); state.planned=true; var sh=$("planSheet"); if(sh) sh.classList.add("is-planned"); render(); toast("Loop generated — "+state.route.stops.length+" stops, back by "+fmtClock(startMins()+state.route.totalMins+state.extra)); if(isDesktopLayout()){ if(typeof window.__goToStops==="function") window.__goToStops(); } else { document.querySelector(".results").scrollIntoView({behavior:"smooth",block:"start"}); } });
$("shuffleBtn").addEventListener("click",function(){ state.shuffle++; state.banned={}; render(); toast("New variation generated"); });
document.querySelectorAll("[data-linger]").forEach(function(b){
  b.addEventListener("click",function(){
    state.extra+=parseInt(b.getAttribute("data-linger"),10);
    if(state.extra>=state.minutes-20){ toast("That's nearly the whole trip — reset and pick more time"); state.extra-=parseInt(b.getAttribute("data-linger"),10); return; }
    render(); toast("Re-planned for +"+state.extra+" min of lingering");
  });
});
$("resetLinger").addEventListener("click",function(){ state.extra=0; $("notice").classList.remove("show"); render(); });
$("copyBtn").addEventListener("click",function(){
  var r=state.route, mode=MODES[state.mode], t0=startMins(), clock=t0+state.extra, lines=[];
  lines.push(fmtDur(state.minutes)+" "+mode.label+" loop — "+CITIES[state.city].name+" from "+r.start.label+" · "+(PACES[state.pace]?PACES[state.pace].label:"Balanced"));
  lines.push("Conditions: "+r.weather.label+" ("+r.weather.source+") · Elevation gain +"+r.elevGain+" m, max grade "+r.maxGrade.toFixed(1)+"% · Blockages: "+(Object.keys(state.blocked).length?"simulated blockage on "+Object.keys(state.blocked).join(", "):"none verified — no live closure feed in MVP"));
  lines.push("Distance "+fmtDistDual(r.distKm)+" · "+fmtDur(r.moveMins)+" moving / "+fmtDur(r.stayMins)+" at stops · back by "+fmtClock(t0+r.totalMins+state.extra));
  lines.push(r.entryCostTotal>0 ? ("Entry costs: ~"+fmtCost(r.entryCostTotal)+" total (approx. adult admission, Dec 2026 — check venue for today)") : "Entry costs: "+fmtCost(0)+" — all free / pass-by stops");
  lines.push(fmtClock(clock)+"  Start: "+r.start.label);
  r.stops.forEach(function(p,i){ var leg=r.legs[i]; clock+=leg.mins; var a=clock; var stay=(p.effMins||p.mins); clock+=stay;
    var costTxt = p.stopMode==="passby" ? "pass-by, entry ~"+fmtCost(p.entryCost||0)+" if you go in" : ((p.entryCostCharged||0)>0 ? "~"+fmtCost(p.entryCostCharged)+" entry" : "free");
    lines.push(fmtClock(a)+"–"+fmtClock(clock)+"  "+(i+1)+". "+p.name+" ("+stay+" min"+(state.pace==="moving"?" pause":"")+", "+costTxt+") · leg "+fmtDist(leg.dist*1.35));
    if(p.address) lines.push("     "+p.address); });
  if(r.stops.length){ clock+=r.legs[r.legs.length-1].mins; lines.push(fmtClock(clock)+"  Back at "+r.start.label); }
  var text=lines.join("\n");
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){toast(t("copied"));},function(){toast("Copy blocked by the browser");});
  } else { toast("Copy not available here"); }
});

/* settings sheet */
function openSettings(){ $("settingsOverlay").classList.add("open"); }
function closeSettings(){ $("settingsOverlay").classList.remove("open"); }
$("settingsBtn").addEventListener("click",openSettings);
var os2=$("openSettings2"); if(os2) os2.addEventListener("click",openSettings);
$("settingsClose").addEventListener("click",closeSettings);
$("settingsOverlay").addEventListener("click",function(e){ if(e.target===this) closeSettings(); });
/* upgrade / pricing sheet — reachable from Settings only, no purchase flow in this MVP */
function openUpgrade(){ $("upgradeOverlay").classList.add("open"); }
function closeUpgrade(){ $("upgradeOverlay").classList.remove("open"); }
$("openUpgrade").addEventListener("click",openUpgrade);
$("upgradeClose").addEventListener("click",closeUpgrade);
$("upgradeOverlay").addEventListener("click",function(e){ if(e.target===this) closeUpgrade(); });

/* ===== Personal starting points — on-device only =====
   Saved points live in localStorage on this device ("Saved only on this
   device." — nothing is uploaded; there is no backend). They plug into
   the same current-location machinery as the 📍 GPS start, with the same
   nearest-city and ~40 km honesty rules. */
var LS_STARTS="loop.personalStarts.v1";
function lsLoadStarts(){ try{ var v=localStorage.getItem(LS_STARTS); var a=v?JSON.parse(v):[]; return Array.isArray(a)?a.filter(function(p){ return p&&p.name&&typeof p.lat==="number"&&typeof p.lng==="number"; }):[]; }catch(e){ return []; } }
function lsSaveStarts(){ try{ localStorage.setItem(LS_STARTS, JSON.stringify(personalStarts)); }catch(e){} }
var personalStarts=lsLoadStarts();
function psEsc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function psId(){ return "p"+Date.now().toString(36)+Math.floor(Math.random()*9999); }

function applySavedStart(p){
  var near=nearestCityTo(p.lat,p.lng);
  if(near.distKm>40){
    /* Honest refusal: no loop is fabricated from a point this far out —
       say so and offer the nearest supported city instead. */
    restoreStartSelect();
    showLocMsg(t("locOutside")+" — "+t("nearestIs")+" "+CITIES[near.key].name+", ~"+fmtDist(near.distKm)+" "+t("away")+".", near);
    return;
  }
  state.city=near.key;
  state.customStart={lat:p.lat, lng:p.lng, elev:nearestKnownElev(near.key,p.lat,p.lng), label:p.name};
  state.customStartId=p.id;
  state.banned={}; state.extra=0;
  pruneInterests(); clearDescribeNote();
  hideLocMsg(); buildControls(); render(); fetchLiveWeather();
  toast("📍 "+p.name+" — "+CITIES[near.key].name);
}

/* ---- Add sheet ---- */
var psCoords=null, psPin=false;
function openAddStart(){
  renderMyStarts();
  if(!psCoords){ var cs=currentStart(); setPsCoords(cs.lat, cs.lng, null); }
  $("addStartOverlay").classList.add("open");
}
function closeAddStart(){ $("addStartOverlay").classList.remove("open"); }
$("addStartClose").addEventListener("click",closeAddStart);
$("addStartOverlay").addEventListener("click",function(e){ if(e.target===this) closeAddStart(); });
function setPsCoords(lat,lng,source){
  psCoords={lat:Math.round(lat*1e5)/1e5, lng:Math.round(lng*1e5)/1e5};
  var el=$("psCoords"); if(!el) return;
  var near=nearestCityTo(psCoords.lat, psCoords.lng);
  var nearTxt = near.distKm<=40
    ? t("psNearest")+": "+CITIES[near.key].name+" · ~"+fmtDist(near.distKm)
    : t("psTooFar");
  el.textContent="📍 "+psCoords.lat.toFixed(5)+", "+psCoords.lng.toFixed(5)+(source?" · "+source:"")+" · "+nearTxt;
}
$("psUseLoc").addEventListener("click",function(){
  if(!("geolocation" in navigator)||!navigator.geolocation){ toast(t("locUnsupported")); return; }
  var btn=this; btn.disabled=true;
  navigator.geolocation.getCurrentPosition(function(pos){
    btn.disabled=false; setPsCoords(pos.coords.latitude,pos.coords.longitude,"GPS");
    toast("📍 "+t("myLocation"));
  },function(){ btn.disabled=false; toast(t("locUnavailable")); },{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
});
/* Drop a pin: the embedded map handle exposes no coordinate API (only
   destroy/selectPlace), so the pin is a draggable marker on an in-panel
   schematic of the current city — its known starts/places are plotted
   with the same linear projection the pin is read back through, which
   keeps the coordinates honest at city scale. The point's city is then
   associated automatically by the same nearest-city logic as 📍. */
function pinProjection(cityKey){
  var pts=CITIES[cityKey].starts.concat(CITIES[cityKey].pois);
  var la=pts.map(function(p){return p.lat;}), lo=pts.map(function(p){return p.lng;});
  var minLa=Math.min.apply(null,la), maxLa=Math.max.apply(null,la), minLo=Math.min.apply(null,lo), maxLo=Math.max.apply(null,lo);
  var padLa=Math.max(0.004,(maxLa-minLa)*0.12), padLo=Math.max(0.004,(maxLo-minLo)*0.12);
  return {minLa:minLa-padLa, maxLa:maxLa+padLa, minLo:minLo-padLo, maxLo:maxLo+padLo, pts:pts};
}
function drawPinPad(){
  var pad=$("pinPad"); if(!pad||!psPin) return;
  var proj=pinProjection(state.city);
  var W=pad.clientWidth||320, H=pad.clientHeight||190;
  function X(lng){ return ((lng-proj.minLo)/((proj.maxLo-proj.minLo)||1))*W; }
  function Y(lat){ return ((proj.maxLa-lat)/((proj.maxLa-proj.minLa)||1))*H; }
  var nStarts=CITIES[state.city].starts.length;
  var html=proj.pts.map(function(p,i){ return '<span class="pin-dot'+(i<nStarts?" start":"")+'" style="left:'+X(p.lng)+'px;top:'+Y(p.lat)+'px"></span>'; }).join("");
  var px=psCoords?Math.max(0,Math.min(W,X(psCoords.lng))):X(proj.pts[0].lng);
  var py=psCoords?Math.max(0,Math.min(H,Y(psCoords.lat))):Y(proj.pts[0].lat);
  html+='<span id="pinMarker" role="slider" aria-label="Starting point pin" style="left:'+px+'px;top:'+py+'px">📍</span>';
  pad.innerHTML=html;
  var marker=$("pinMarker");
  marker.addEventListener("pointerdown",function(e){
    e.preventDefault();
    try{ marker.setPointerCapture(e.pointerId); }catch(err){}
    var rect=pad.getBoundingClientRect();
    function move(ev){
      var x=Math.max(0,Math.min(rect.width, ev.clientX-rect.left)), y=Math.max(0,Math.min(rect.height, ev.clientY-rect.top));
      marker.style.left=x+"px"; marker.style.top=y+"px";
      setPsCoords(proj.maxLa-(y/rect.height)*(proj.maxLa-proj.minLa), proj.minLo+(x/rect.width)*(proj.maxLo-proj.minLo), t("psDropPin"));
    }
    function up(){ marker.removeEventListener("pointermove",move); marker.removeEventListener("pointerup",up); }
    marker.addEventListener("pointermove",move);
    marker.addEventListener("pointerup",up);
  });
}
$("psDropPin").addEventListener("click",function(){
  psPin=!psPin;
  this.setAttribute("aria-pressed", psPin?"true":"false");
  $("pinPad").hidden=!psPin; $("pinHint").hidden=!psPin;
  if(psPin) drawPinPad();
});
$("psForm").addEventListener("submit",function(e){
  e.preventDefault();
  var name=$("psName").value.trim();
  if(!name){ toast(t("psNeedName")); return; }
  if(!psCoords){ toast(t("psNeedCoords")); return; }
  var p={id:psId(), name:name, lat:psCoords.lat, lng:psCoords.lng};
  personalStarts.unshift(p); lsSaveStarts();
  $("psName").value=""; renderMyStarts(); closeAddStart();
  applySavedStart(p);
});
function renderMyStarts(){
  var box=$("myStartsList"); if(!box) return;
  box.innerHTML=personalStarts.length? personalStarts.map(function(p){
    var near=nearestCityTo(p.lat,p.lng);
    return '<div class="ps-item"><div class="ps-item-top"><span class="ps-item-title">'+psEsc(p.name)+'</span></div>'+
      '<div class="ps-item-detail">'+psEsc(CITIES[near.key].name)+' · '+Number(p.lat).toFixed(5)+', '+Number(p.lng).toFixed(5)+'</div>'+
      '<div class="ps-item-btns"><button type="button" class="ps-mini" data-use-start="'+p.id+'">'+t("startRoute")+'</button>'+
      '<button type="button" class="ps-mini" data-del-start="'+p.id+'" aria-label="Delete '+psEsc(p.name)+'">✕</button></div></div>';
  }).join("") : '<div class="ps-empty">'+t("psNone")+'</div>';
  box.querySelectorAll("[data-use-start]").forEach(function(b){ b.addEventListener("click",function(){
    var p=personalStarts.filter(function(x){return x.id===b.getAttribute("data-use-start");})[0];
    if(p){ closeAddStart(); applySavedStart(p); }
  }); });
  box.querySelectorAll("[data-del-start]").forEach(function(b){ b.addEventListener("click",function(){
    if(!b.classList.contains("armed")){
      b.classList.add("armed"); b.textContent=t("psDeleteSure");
      setTimeout(function(){ b.classList.remove("armed"); b.textContent="✕"; },2600);
      return;
    }
    var id=b.getAttribute("data-del-start");
    personalStarts=personalStarts.filter(function(x){return x.id!==id;}); lsSaveStarts();
    if(state.customStartId===id){ state.customStart=null; state.customStartId=null; render(); }
    buildControls(); renderMyStarts();
  }); });
}

var LANG_NATIVE={en:"English",es:"Español",fr:"Français",de:"Deutsch",it:"Italiano",pt:"Português",ja:"日本語",zh:"中文"};
function setLanguage(code){
  if(!LANG_NATIVE[code]) return;
  state.lang=code;
  var sel=$("langSel"); if(sel) sel.value=code;
  applyLang(); buildControls(); render(); syncUnitUI(); syncLangMenu(); syncPaidUI();
  var gl=$("globeLang"); if(gl) gl.textContent=LANG_NATIVE[code];
}
$("langSel").addEventListener("change",function(){ setLanguage(this.value); });

/* ===== Globe: direct language dropdown (does NOT open Settings) ===== */
function syncLangMenu(){
  var menu=$("langMenu"); if(!menu) return;
  menu.querySelectorAll("[data-lang-option]").forEach(function(b){
    var on=b.getAttribute("data-lang-option")===state.lang;
    b.setAttribute("aria-checked", on?"true":"false");
    var chk=b.querySelector(".lang-check"); if(chk) chk.textContent=on?"✓":"";
  });
}
function positionLangMenu(){
  var btn=$("globeBtn"), menu=$("langMenu"); if(!btn||!menu) return;
  var r=btn.getBoundingClientRect();
  menu.style.top=(r.bottom+8)+"px";
  var left=Math.min(r.left, window.innerWidth - 234);
  menu.style.left=Math.max(8,left)+"px";
}
function openLangMenu(){
  var menu=$("langMenu"), btn=$("globeBtn"); if(!menu) return;
  syncLangMenu(); positionLangMenu();
  menu.hidden=false;
  if(btn) btn.setAttribute("aria-expanded","true");
}
function closeLangMenu(){
  var menu=$("langMenu"), btn=$("globeBtn"); if(!menu) return;
  menu.hidden=true;
  if(btn) btn.setAttribute("aria-expanded","false");
}
function toggleLangMenu(){
  var menu=$("langMenu"); if(!menu) return;
  if(menu.hidden) openLangMenu(); else closeLangMenu();
}
var globeBtn=$("globeBtn"); if(globeBtn) globeBtn.addEventListener("click",function(e){ e.stopPropagation(); toggleLangMenu(); });
var langMenuEl=$("langMenu");
if(langMenuEl){
  langMenuEl.addEventListener("click",function(e){ e.stopPropagation(); });
  langMenuEl.querySelectorAll("[data-lang-option]").forEach(function(b){
    b.addEventListener("click",function(){ setLanguage(b.getAttribute("data-lang-option")); closeLangMenu(); });
  });
}
document.addEventListener("click",function(e){
  var menu=$("langMenu"); if(!menu||menu.hidden) return;
  if(e.target===$("globeBtn")||menu.contains(e.target)) return;
  closeLangMenu();
});
document.addEventListener("keydown",function(e){ if(e.key==="Escape") closeLangMenu(); });
window.addEventListener("resize",function(){ var m=$("langMenu"); if(m&&!m.hidden) positionLangMenu(); });

state.parsed=[];
$("describeBtn").addEventListener("click",parseDescribe);
$("describeInput").addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); parseDescribe(); } });

/* ===== On-route mode ===== */
var onRoute={active:false, idx:0, undo:null};
function remainingMins(fromIdx){
  var r=state.route; if(!r) return 0; var tot=0;
  for(var i=fromIdx;i<r.stops.length;i++){ tot+=r.legs[i].mins+(r.stops[i].effMins||r.stops[i].mins); }
  if(r.legs.length) tot+=r.legs[r.legs.length-1].mins;
  return tot;
}
function updateOnRoute(){
  var panel=$("onRoutePanel"); if(!panel) return;
  var r=state.route;
  if(!r||!onRoute.active){ panel.style.display="none"; return; }
  panel.style.display="";
  $("orBackBy").textContent=fmtClock(startMins()+r.totalMins+state.extra);
  if(onRoute.idx < r.stops.length){
    var p=r.stops[onRoute.idx]; var leg=r.legs[onRoute.idx];
    $("orNext").textContent=(onRoute.idx+1)+". "+p.name;
    $("orMeta").textContent=fmtDist((leg.info&&leg.info.streetKm)||leg.dist*1.35)+" \u00b7 "+fmtDur(leg.mins)+" \u00b7 "+(p.effMins||p.mins)+" "+(p.stopMode==="passby"?t("passBy"):t("stopWord"))+((p.entryCostCharged||0)>0?" \u00b7 ~"+fmtCost(p.entryCostCharged)+" entry":"");
    var orTk=$("orTickets");
    if(orTk){ if(p.ticketUrl){ orTk.href=p.ticketUrl; orTk.textContent=t("tickets")+" \u2197"; orTk.hidden=false; } else { orTk.hidden=true; } }
    $("orNextBtn").textContent=t("nextStop")+" \u2192";
  } else {
    $("orNext").textContent=t("backAt")+" "+r.start.label;
    $("orMeta").textContent=r.legs.length?(fmtDist(r.legs[r.legs.length-1].dist*1.35)+" \u00b7 "+fmtDur(r.legs[r.legs.length-1].mins)):"";
    var orTk2=$("orTickets"); if(orTk2) orTk2.hidden=true;
    $("orNextBtn").textContent="Finish \u2713";
  }
  var rem=remainingMins(onRoute.idx);
  $("orLeft").textContent=fmtDur(rem);
  var total=r.totalMins||1; $("orProg").style.width=Math.min(100,Math.max(0,Math.round((total-rem)/total*100)))+"%";
}
$("startRouteBtn").addEventListener("click",function(){
  onRoute.active=true; onRoute.idx=0; onRoute.undo=null; $("orReason").style.display="none";
  updateOnRoute(); $("onRoutePanel").scrollIntoView({behavior:"smooth",block:"start"});
});
$("orNextBtn").addEventListener("click",function(){
  if(onRoute.idx>=state.route.stops.length){ onRoute.active=false; updateOnRoute(); toast(t("arrived")); window.scrollTo({top:0,behavior:"smooth"}); return; }
  onRoute.idx++; updateOnRoute();
});
$("orEnd").addEventListener("click",function(){ onRoute.active=false; updateOnRoute(); window.scrollTo({top:0,behavior:"smooth"}); });
$("orBehind").addEventListener("click",function(){
  if(state.extra+10>=state.minutes-20){ toast("That's nearly the whole trip \u2014 end the route and pick more time"); return; }
  var before=state.route.stops.map(function(x){return x.name;});
  onRoute.undo={extra:state.extra, banned:Object.assign({},state.banned)};
  state.extra+=10; render();
  var dropped=before.filter(function(n){ return !state.route.stops.some(function(x){return x.name===n;}); });
  var backBy=fmtClock(startMins()+state.route.totalMins+state.extra);
  $("orReasonText").textContent="Running 10 min over \u2014 "+(dropped.length?("trimmed "+dropped.join(", ")+" so you're still back by "+backBy+"."):("absorbed by slack \u2014 still back by "+backBy+"."));
  $("orReason").style.display="flex";
  updateOnRoute(); $("orReason").style.display="flex";
});
$("orUndo").addEventListener("click",function(){
  if(!onRoute.undo) return;
  state.extra=onRoute.undo.extra; state.banned=onRoute.undo.banned; onRoute.undo=null;
  render(); $("orReason").style.display="none"; updateOnRoute();
});

/* ===== Bottom sheet: three states — minimized / peek / expanded =====
   Minimized = slim bar (grabber + one-line plan summary + chevron) so the
   map is visible over ~90% of the screen. Works on the docked desktop
   panel too: it collapses to the same slim bar with an expand chevron. */
(function(){
  /* Pin the stage to the REAL visible viewport height. On device webviews
     100dvh can disagree with the visible height, which left a dark strip
     below the stage that made the minimized bar look ~170px tall. */
  function setAppH(){ try{ document.documentElement.style.setProperty("--app-h", window.innerHeight+"px"); }catch(e){} }
  setAppH();
  window.addEventListener("resize", setAppH);
  window.addEventListener("orientationchange", setAppH);
  var sheet=$("planSheet"), handle=$("sheetHandle");
  if(!sheet||!handle) return;
  var handleLabel=$("sheetHandleLabel");
  var minBtn=$("sheetMinBtn");
  var sheetState="peek"; /* "minimized" | "peek" | "expanded" */
  function applyState(){
    sheet.classList.toggle("expanded",sheetState==="expanded");
    sheet.classList.toggle("minimized",sheetState==="minimized");
    handle.setAttribute("aria-expanded",sheetState==="expanded"?"true":"false");
    handle.setAttribute("aria-label",
      sheetState==="minimized" ? "Show trip options" :
      sheetState==="expanded" ? "Show fewer trip options" : "Show all trip options");
    if(handleLabel) handleLabel.textContent = sheetState==="expanded" ? "Fewer options" : "More options";
  }
  function setState(s){ sheetState=s; applyState(); }
  function tapCycle(){
    if(sheetState==="minimized") setState("peek");
    else if(sheetState==="peek") setState("expanded");
    else setState("peek");
  }
  if(minBtn) minBtn.addEventListener("click",function(e){ e.stopPropagation(); setState("minimized"); });
  /* ===== Sheet navigation: Plan and Stops are named destinations =====
     Minimized bar = two tap zones: the plan summary (left) opens Plan
     (peek); "Stops · n ⌃" (right) jumps straight to the stops list.
     Peek carries a "See the stops" row to the same destination. The
     stops list itself (in the page flow below the stage) carries a
     sticky "‹ Plan · Stops" header to come back. Every state and
     destination is reachable by taps alone; dragging is an extra that
     works only from the handle/header, never from scrolling content. */
  window.__setSheetState=setState;
  window.__sheetState=function(){ return sheetState; };
  function goToStops(){
    if(isDesktopLayout()){
      var tlEl=$("timeline"); var dsc=$("deskScroll");
      if(tlEl&&dsc){ dsc.scrollTo({top:Math.max(0, tlEl.getBoundingClientRect().top - dsc.getBoundingClientRect().top + dsc.scrollTop - 70), behavior:"smooth"}); }
      return;
    }
    setState("expanded");
    var bar=$("stopsBar");
    if(bar) bar.scrollIntoView({behavior:"smooth",block:"start"});
  }
  window.__goToStops=goToStops;
  var stopsBtn=$("sheetStopsBtn");
  if(stopsBtn) stopsBtn.addEventListener("click",function(e){ e.stopPropagation(); if(!stopsBtn.disabled) goToStops(); });
  var seeRow=$("seeStopsRow");
  if(seeRow) seeRow.addEventListener("click",function(){ goToStops(); });
  var backBtn=$("stopsBackBtn");
  if(backBtn) backBtn.addEventListener("click",function(){
    setState("peek");
    window.scrollTo({top:0,behavior:"smooth"});
    var sh=$("planSheet"); if(sh) setTimeout(function(){ sh.scrollTop=0; },60);
  });
  var stopsMin=$("stopsMinBtn");
  if(stopsMin) stopsMin.addEventListener("click",function(){
    setState("minimized");
    window.scrollTo({top:0,behavior:"smooth"});
  });
  /* Tap/drag handling: the state change happens on pointerup (a plain tap
     has up to 10px of finger jitter and must still register). The click
     that follows a pointer interaction is swallowed via handledAt so it
     can't double-fire; keyboard clicks (no preceding pointerup) pass
     straight through. Drag tracks the finger (clamped), then snaps to
     the nearest of the three states on release. */
  var drag=null, handledAt=0;
  handle.addEventListener("pointerdown",function(e){
    if(window.innerWidth>=1024) return;
    sheet.classList.remove("snapping");
    drag={y:e.clientY,dy:0,from:sheetState};
    try{ handle.setPointerCapture(e.pointerId); }catch(err){}
  });
  handle.addEventListener("pointermove",function(e){
    if(!drag) return;
    drag.dy=e.clientY-drag.y;
    if(Math.abs(drag.dy)>6){
      var ty=Math.max(-90,Math.min(170,drag.dy));
      sheet.style.transform="translateY("+ty+"px)";
    }
  });
  function snapBack(){
    sheet.classList.add("snapping");
    sheet.style.transform="";
    setTimeout(function(){ sheet.classList.remove("snapping"); },300);
  }
  function endDrag(){
    if(!drag) return;
    var dy=drag.dy, from=drag.from; drag=null;
    handledAt=Date.now();
    snapBack();
    if(Math.abs(dy)<=10){ tapCycle(); return; }
    if(from==="minimized"){
      if(dy<-130) setState("expanded");
      else if(dy<-32) setState("peek");
    } else if(from==="peek"){
      if(dy>42) setState("minimized");
      else if(dy<-42) setState("expanded");
    } else { /* expanded */
      if(dy>150) setState("minimized");
      else if(dy>42) setState("peek");
    }
  }
  handle.addEventListener("pointerup",endDrag);
  handle.addEventListener("pointercancel",function(){ drag=null; snapBack(); handledAt=Date.now(); });
  handle.addEventListener("click",function(){
    if(Date.now()-handledAt<400) return;
    tapCycle();
  });
  /* Planning from expanded returns to peek (as before); minimized stays minimized. */
  var gen=$("genBtn"); if(gen) gen.addEventListener("click",function(){ if(sheetState==="expanded") setState("peek"); });
  var startB=$("startRouteBtn"); if(startB) startB.addEventListener("click",function(){ if(sheetState==="expanded") setState("peek"); });
  applyState();
})();

/* ===== Desktop layout ≥1024px: sidebar + map =====
   On wide screens the start bar, the plan sheet and the results are
   moved into a left sidebar that scrolls internally (the page itself
   never scrolls); the stage keeps only the map and its pills. Below
   the breakpoint every node is restored to its original parent and
   order, so the phone layout is untouched. The sidebar collapses to
   a 56px rail showing mode · time · interests vertically plus
   distance · back-by; the on-route card moves to the top of the
   sidebar while a route is running. */
(function(){
  var app=document.querySelector(".app"), stage=$("planStage");
  var topFloat=document.querySelector(".top-float"), locMsg=$("locMsg"),
      sheet=$("planSheet"), below=document.querySelector(".below"),
      onRoutePanel=$("onRoutePanel");
  if(!app||!stage||!sheet||!below) return;
  var orig={};
  [topFloat,locMsg,sheet,below].forEach(function(el){ if(el) orig[el.id||el.className]={parent:el.parentNode, next:el.nextSibling}; });
  if(onRoutePanel) orig.onRoute={parent:onRoutePanel.parentNode, next:onRoutePanel.nextSibling};
  var sidebar=null, deskScroll=null, built=false, isDesk=false;
  function buildSidebar(){
    sidebar=document.createElement("aside");
    sidebar.className="desk-sidebar"; sidebar.id="deskSidebar";
    sidebar.setAttribute("aria-label","Trip planner");
    sidebar.innerHTML=
      '<div class="desk-chrome"><button type="button" class="desk-tab" id="tabPlan" aria-pressed="true">Plan</button>'+
      '<button type="button" class="desk-tab" id="tabStops" aria-pressed="false">Stops</button>'+
      '<button type="button" class="desk-collapse" id="deskCollapse" aria-label="Collapse panel" title="Collapse panel">‹</button></div>'+
      '<div class="desk-scroll" id="deskScroll"></div>'+
      '<button type="button" class="desk-rail" id="deskRail" aria-label="Expand panel" title="Expand panel"><span class="desk-rail-chev" aria-hidden="true">›</span><span class="desk-rail-text" id="railSummary">Bike · 1h 30m</span><span class="desk-rail-meta" id="railMeta"></span></button>';
    app.insertBefore(sidebar, stage);
    deskScroll=sidebar.querySelector("#deskScroll");
    sidebar.querySelector("#deskCollapse").addEventListener("click",function(){ app.classList.add("side-collapsed"); refreshMapSize(); });
    sidebar.querySelector("#deskRail").addEventListener("click",function(){ app.classList.remove("side-collapsed"); refreshMapSize(); });
    sidebar.querySelector("#tabPlan").addEventListener("click",function(){ setTabs(true); deskScroll.scrollTo({top:0,behavior:"smooth"}); });
    sidebar.querySelector("#tabStops").addEventListener("click",function(){ setTabs(false); if(typeof window.__goToStops==="function") window.__goToStops(); });
    built=true;
  }
  function setTabs(planActive){
    var tp=$("tabPlan"), ts=$("tabStops"); if(!tp||!ts) return;
    tp.setAttribute("aria-pressed", planActive?"true":"false");
    ts.setAttribute("aria-pressed", planActive?"false":"true");
  }
  function refreshMapSize(){
    setTimeout(function(){
      try{ window.dispatchEvent(new Event("resize")); }catch(e){}
      try{ if(state && state.route) renderMap(state.route, true); }catch(e){}
    },80);
  }
  function applyDesktop(){
    if(!built) buildSidebar();
    sidebar.style.display="";
    if(onRoutePanel) deskScroll.appendChild(onRoutePanel);
    if(topFloat) deskScroll.appendChild(topFloat);
    if(locMsg) deskScroll.appendChild(locMsg);
    deskScroll.appendChild(sheet);
    deskScroll.appendChild(below);
    isDesk=true;
    refreshMapSize();
  }
  function restorePhone(){
    if(!built) return;
    sidebar.style.display="none";
    app.classList.remove("side-collapsed");
    function putBack(el, key){
      if(!el||!orig[key]) return;
      var o=orig[key];
      if(o.next && o.next.parentNode===o.parent) o.parent.insertBefore(el, o.next);
      else o.parent.appendChild(el);
    }
    putBack(topFloat, "top-float");
    putBack(locMsg, "locMsg");
    putBack(sheet, "planSheet");
    putBack(below, "below");
    if(onRoutePanel && orig.onRoute) putBack(onRoutePanel, "onRoute");
    isDesk=false;
    refreshMapSize();
  }
  var mq=window.matchMedia("(min-width: 1024px)");
  function sync(){ if(mq.matches){ if(!isDesk) applyDesktop(); } else { if(isDesk||built) restorePhone(); } }
  if(mq.addEventListener) mq.addEventListener("change", sync); else if(mq.addListener) mq.addListener(sync);
  sync();
  /* Esc closes the topmost open panel on desktop */
  document.addEventListener("keydown",function(e){
    if(e.key!=="Escape" || !isDesktopLayout()) return;
    var up=$("upgradeOverlay"), st=$("settingsOverlay"), ad=$("addStartOverlay"), lm=$("langMenu");
    if(up && up.classList.contains("open")){ up.classList.remove("open"); return; }
    if(ad && ad.classList.contains("open")){ ad.classList.remove("open"); return; }
    if(st && st.classList.contains("open")){ st.classList.remove("open"); return; }
    if(lm && !lm.hidden && typeof closeLangMenu==="function"){ closeLangMenu(); return; }
    if(typeof setIntOpen==="function") setIntOpen(false);
    if(typeof setCityOpen==="function") setCityOpen(false);
  });
})();

/* init: departure = next full hour */
(function(){
  var now=new Date(), h=(now.getHours()+1)%24;
  $("startTime").value=String(h).padStart(2,"0")+":00";
  /* Auto unit default from device locale on first load (silent; manual choice later always wins) */
  if(!state.unitManual){
    state.unit=detectLocaleUnit();
    state.unitSource="locale";
  }
  syncUnitUI(); syncLangMenu(); syncPaidUI();
  buildControls(); render(); syncUnitUI(); syncPaidUI(); fetchLiveWeather();
})();
