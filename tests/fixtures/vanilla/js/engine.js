/* engine.js — Planning logic, extracted verbatim from the original single-file app:
   dwell/cost rules, geo math, the loop planner (generateRoute), category-fit counts,
   unit detection, the routing (FOSSGIS/OSRM) and weather (Open-Meteo) fetchers, and
   the Describe-your-loop parser. Nothing here runs at load except declarations;
   DOM/UI callbacks are only invoked at runtime. */

function effStayMins(poi, paceKey){
  var p = PACES[paceKey] || PACES.balanced;
  var v = Math.round((poi.mins * p.stayScale) / 5) * 5;
  return Math.max(5, v);
}
/* ---- Realistic dwell & cost planning ----
   Every stop is planned as ENTRY (go inside, real dwell time, entry cost
   charged), PASS-BY (exterior / photo stop, 5–10 min, $0) or dropped.
   An ENTRY stop at an indoor venue never gets less than visitQuickMin —
   a 35-minute SFMOMA "visit" is impossible by construction. */
function passByMins(poi){
  return (poi.visitTypicalMin||0) >= 120 ? 10 : 8;
}
function planStopDwell(poi, paceKey, paidPref, availMins){
  /* availMins = budget left for this stop's dwell after travel there AND back home */
  var kind = poi.visitKind || "outdoor";
  var isTicketed = kind === "ticketed-indoor";
  var isIndoor = isTicketed || kind === "free-indoor";
  if(!isIndoor){
    var d = effStayMins(poi, paceKey);
    if(d <= availMins) return {mode:"entry", dwell:d, label:"visit"};
    return null;
  }
  var quick = poi.visitQuickMin || 30;
  var typical = poi.visitTypicalMin || quick;
  var pb = passByMins(poi);
  function tryPassBy(reason){
    if(pb <= availMins) return {mode:"passby", dwell:pb, label:"pass-by", reason:reason};
    return null;
  }
  if(isTicketed && paidPref === "free") return tryPassBy("free");
  if(paceKey === "moving"){
    if(isTicketed) return tryPassBy("pace");
    /* free-indoor may be a quick entry in moving mode if it fits */
    if(quick <= availMins) return {mode:"entry", dwell:quick, label:"highlights visit"};
    return tryPassBy("pace");
  }
  if(paceKey === "stops"){
    if(typical <= availMins) return {mode:"entry", dwell:typical, label:"typical visit"};
    if(quick <= availMins) return {mode:"entry", dwell:quick, label:"highlights visit"};
    return tryPassBy("time");
  }
  /* balanced: entry only at highlights length, and only if it fits comfortably */
  if(quick <= availMins && quick <= Math.max(quick, availMins * 0.8)) return {mode:"entry", dwell:quick, label:"highlights visit"};
  return tryPassBy("time");
}

function cityCurrency(){
  return CITY_CURRENCY[state.city] || "$";
}
function fmtCost(amount){
  var sym = cityCurrency();
  var v = Math.round(amount * 100) / 100;
  return sym + (v % 1 ? v.toFixed(2) : String(v));
}
function fmtTypical(poi){
  var t = poi.visitTypicalMin || 0;
  if(t < 60) return "~" + t + " min";
  var h = t / 60;
  return "~" + (h % 1 ? h.toFixed(1) : h) + " hrs";
}
function maxStopsForPace(paceKey, budget){
  if(paceKey === "moving") return budget <= 60 ? 2 : (budget <= 120 ? 3 : 4);
  if(paceKey === "stops") return 99;
  return 99;
}

/* ---- Units by location: imperial only for US / GB / LR / MM ---- */
var IMPERIAL_COUNTRIES={US:1,GB:1,LR:1,MM:1};
function unitForCountry(cc){
  if(!cc) return null;
  var code=String(cc).trim().toUpperCase();
  if(!/^[A-Z]{2}$/.test(code)) return null;
  return IMPERIAL_COUNTRIES[code] ? "mi" : "km";
}
function unitForLocale(loc){
  if(!loc) return "km";
  var raw=String(loc).trim(); if(!raw) return "km";
  var parts=raw.replace(/_/g,"-").split("-");
  var lang=(parts[0]||"").toLowerCase();
  var region=parts.length>1 ? (parts[parts.length-1]||"").toUpperCase() : "";
  if(region && unitForCountry(region)) return unitForCountry(region);
  if(lang==="my") return "mi"; /* Myanmar */
  if(lang==="lr") return "mi"; /* Liberia locale tag as specified */
  if(raw.toLowerCase()==="lr"||raw.toLowerCase()==="my") return "mi";
  return "km";
}
function coarseCountryFromCoords(lat,lng){
  if(typeof lat!=="number"||typeof lng!=="number"||isNaN(lat)||isNaN(lng)) return null;
  /* Continental US */
  if(lat>=24.3&&lat<=49.5&&lng>=-125.1&&lng<=-66.8) return "US";
  /* Alaska / Hawaii */
  if(lat>=51&&lat<=72&&lng>=-170&&lng<=-129) return "US";
  if(lat>=18&&lat<=23.5&&lng>=-161.5&&lng<=-154.5) return "US";
  /* Supported test areas (redundant with continental box, kept explicit) */
  if(lat>=37.2&&lat<=38.6&&lng>=-123.2&&lng<=-121.9) return "US"; /* SF Bay Area */
  if(lat>=40.4&&lat<=41.2&&lng>=-74.3&&lng<=-73.6) return "US"; /* NYC */
  if(lat>=41.6&&lat<=42.3&&lng>=12.2&&lng<=12.8) return "IT"; /* Rome */
  if(lat>=41.2&&lat<=41.6&&lng>=1.9&&lng<=2.35) return "ES"; /* Barcelona */
  if(lat>=52.2&&lat<=52.5&&lng>=4.6&&lng<=5.15) return "NL"; /* Amsterdam */
  if(lat>=35.4&&lat<=36.0&&lng>=139.4&&lng<=140.05) return "JP"; /* Tokyo */
  if(lat>=49.8&&lat<=58.8&&lng>=-8.3&&lng<=1.9) return "GB";
  if(lat>=6.0&&lat<=8.6&&lng>=-11.6&&lng<=-7.2) return "LR";
  if(lat>=9.4&&lat<=28.6&&lng>=92&&lng<=101.2) return "MM";
  return null;
}
function detectLocaleUnit(){
  var locs=[];
  try{
    if(navigator.languages&&navigator.languages.length) locs=navigator.languages.slice();
    else if(navigator.language) locs=[navigator.language];
  }catch(e){}
  for(var i=0;i<locs.length;i++){ var u=unitForLocale(locs[i]); if(u) return u; }
  return "km";
}

function applyAutoUnit(newUnit, source, countryCode){
  if(state.unitManual) return false;
  if(!newUnit) return false;
  if(countryCode) state.unitCountry=countryCode;
  state.unitSource=source||"location";
  if(state.unit===newUnit){ syncUnitUI(); return false; }
  state.unit=newUnit;
  syncUnitUI();
  try{ buildControls(); }catch(e){}
  try{ render(); }catch(e){}
  try{ toast(newUnit==="mi" ? t("unitsSetMilesLoc") : t("unitsSetKmLoc")); }catch(e){}
  return true;
}
function resolveCountryAndAutoUnit(lat,lng){
  /* Local only: the coarse on-device bounding-box lookup decides the unit
     default — the exact GPS fix is never sent to a third party for this. */
  if(state.unitManual) return;
  var cc=coarseCountryFromCoords(lat,lng);
  var u=unitForCountry(cc);
  if(u) applyAutoUnit(u,"location",cc);
}

function haversine(a,b){
  var R=6371, dLa=(b.lat-a.lat)*Math.PI/180, dLo=(b.lng-a.lng)*Math.PI/180;
  var s=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
  return 2*R*Math.asin(Math.sqrt(s));
}
/* ---- current-location start ---- */
function currentStart(){
  if(state.customStart) return {label:state.customStart.label||t("myLocation"), lat:state.customStart.lat, lng:state.customStart.lng, elev:state.customStart.elev, custom:true};
  return CITIES[state.city].starts[state.startIdx];
}
function cityCenter(key){
  var c=CITIES[key], pts=c.starts.concat(c.pois), la=0, lo=0;
  pts.forEach(function(p){ la+=p.lat; lo+=p.lng; });
  return {lat:la/pts.length, lng:lo/pts.length};
}
function nearestCityTo(lat,lng){
  var best=null, bd=Infinity, pt={lat:lat,lng:lng};
  Object.keys(CITIES).forEach(function(k){ var d=haversine(pt, cityCenter(k)); if(d<bd){ bd=d; best=k; } });
  return {key:best, distKm:bd};
}
function nearestKnownElev(key, lat, lng){
  var c=CITIES[key], best=null, bd=Infinity, pt={lat:lat,lng:lng};
  c.starts.concat(c.pois).forEach(function(p){ var d=haversine(pt,p); if(d<bd){ bd=d; best=p; } });
  return best ? (best.elev||10) : 10; /* modelled: elevation of the nearest known point */
}

var UPHILL_COEFF = {walk:0.14, bike:0.20, ebike:0.06, scooter:0.15};
function effectiveWeather(){
  if(state.weatherMode==="clear") return {cond:"clear", label:"Clear & calm (simulated)", temp:19, windKmh:8, precip:0, source:"Simulated"};
  if(state.weatherMode==="rain") return {cond:"rain", label:"Rain (simulated)", temp:13, windKmh:18, precip:4.2, source:"Simulated"};
  if(state.weatherMode==="wind") return {cond:"wind", label:"High wind (simulated)", temp:16, windKmh:46, precip:0, source:"Simulated"};
  if(state.liveWeather) return state.liveWeather;
  return {cond:"clear", label:"Clear — modelled fallback", temp:18, windKmh:10, precip:0, source:"Modelled fallback — live weather "+state.liveWeatherStatus};
}
function weatherSpeedFactor(modeKey){
  var w=effectiveWeather(), f=1;
  if(w.cond==="rain") f = (modeKey==="walk"?0.82:0.88);
  if(w.cond==="wind") f = (modeKey==="walk"?0.94:(modeKey==="ebike"?0.90:0.82));
  if(w.cond==="storm") f = 0.75;
  if(w.windKmh>=35 && w.cond!=="wind") f*=0.90;
  return f;
}
function isExposed(poi){ return poi.cats.indexOf("views")>=0 || poi.cats.indexOf("nature")>=0; }
function isSheltered(poi){ return (poi.cats.indexOf("art")>=0||poi.cats.indexOf("history")>=0||poi.cats.indexOf("food")>=0) && !isExposed(poi); }
function legInfo(a,b,modeKey){
  var distKm = haversine(a,b);
  var streetKm = distKm*1.35;
  var elevDiff = ((b.elev||0)-(a.elev||0));
  var gain = Math.max(0, elevDiff);
  // modelled undulation: rolling terrain adds a bit of gain on longer legs
  var undulation = Math.round(distKm*6);
  var totalGain = gain + undulation;
  var grade = distKm>0.05 ? (elevDiff/(distKm*1000))*100 : 0;
  var absGrade = Math.abs(grade);
  var base = (streetKm / MODES[modeKey].speed)*60 / weatherSpeedFactor(modeKey);
  var coeff = UPHILL_COEFF[modeKey]||0.12;
  var topoMult = state.topo==="flat"?1.7:(state.topo==="hills"?0.45:1);
  var hillMins = totalGain * coeff * topoMult;
  var mins = base + hillMins;
  var steepLabel = absGrade<2?"Flat":(absGrade<4?"Gentle":(absGrade<7?"Steep":(absGrade<10?"Very steep":"Extreme — consider e-bike")));
  var blockedKey = b.name||b.label||"";
  var blocked = !!state.blocked[blockedKey];
  var detourMins=0, detourKm=0;
  if(blocked){ detourKm = streetKm*0.42; detourMins = mins*0.42+4; mins+=detourMins; streetKm+=detourKm; }
  return {dist:distKm, streetKm:streetKm, mins:mins, baseMins:base, hillMins:hillMins, elevDiff:elevDiff, gain:totalGain, grade:grade, absGrade:absGrade, steepLabel:steepLabel, blocked:blocked, detourMins:detourMins, detourKm:detourKm};
}
function travelMins(distKm, speed){ return (distKm*1.35)/speed*60; }

function fmtDur(m){
  m=Math.round(m);
  if(m<60) return m+" min";
  var h=Math.floor(m/60), r=m%60;
  return r? h+"h "+r+"m" : h+"h";
}
var KM_TO_MI = 0.621371;
function fmtDist(kmVal){
  if(state.unit === "mi") return (kmVal * KM_TO_MI).toFixed(1) + " mi";
  return kmVal.toFixed(1) + " km";
}
function fmtDistAlt(kmVal){
  if(state.unit === "mi") return kmVal.toFixed(1) + " km";
  return (kmVal * KM_TO_MI).toFixed(1) + " mi";
}
function fmtDistDual(kmVal){ return fmtDist(kmVal) + " (" + fmtDistAlt(kmVal) + ")"; }
function fmtSpeed(kmh){
  if(state.unit === "mi") return "~" + (kmh * KM_TO_MI).toFixed(1).replace(/\.0$/, "") + " mph";
  return "~" + kmh + " km/h";
}
function fmtClock(totalMins){
  var d=new Date(); d.setHours(0,0,0,0); d.setMinutes(totalMins);
  var hh=d.getHours(), mm=d.getMinutes(), ap=hh>=12?"PM":"AM"; hh=hh%12||12;
  return hh+":"+String(mm).padStart(2,"0")+" "+ap;
}

function mulberry(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; var t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ================= ROUTE ENGINE ================= */
function generateRoute(){
  var city=CITIES[state.city];
  var start=currentStart();
  var mode=MODES[state.mode];
  var pace=PACES[state.pace] || PACES.balanced;
  var budget=state.minutes - state.extra;
  var maxStops=maxStopsForPace(state.pace, budget);
  var rand=mulberry(state.shuffle*7919 + state.minutes*13 + budget + state.pace.length*101);
  var used=0, cur=start, stops=[], legs=[];
  var pool=city.pois.filter(function(p){ return !state.banned[p.name]; });
  /* Scarcity: a genuine fit for a category this city is thin on (1–2
     places) gets a real chance to be picked before nearby filler —
     otherwise the one honest stop for a "limited" pick could lose to
     whatever happens to be closest, and the caveat would have nothing
     to include. Budget rules (planStopDwell/avail) still gate it. */
  var fitCounts=catCounts(state.city);
  var guard=0;
  while(guard++<40){
    if(stops.length >= maxStops) break;
    var best=null, bestScore=-9999;
    for(var i=0;i<pool.length;i++){
      var p=pool[i];
      var liCur=legInfo(cur,p,state.mode), liHome=legInfo(p,start,state.mode);
      var dCur=liCur.dist, tCur=liCur.mins, tHome=liHome.mins;
      var avail = budget - used - tCur - tHome;
      var plan = planStopDwell(p, state.pace, state.paidPref, avail);
      if(!plan) continue;
      var eMins = plan.dwell;
      /* In moving mode, leave headroom for the journey itself — don't fill the last minutes with one more long stay if it would shrink the final scenic leg */
      if(state.pace==="moving" && stops.length>=1){
        var remainingAfter = budget - (used + tCur + eMins + tHome);
        /* still allow, but penalise squeezing */
        if(remainingAfter < 0) continue;
      }
      var match=p.cats.some(function(c){return state.interests.indexOf(c)>=0;});
      var wEff=effectiveWeather();
      var weatherAdj=0;
      if(wEff.cond==="rain"||wEff.cond==="wind"||wEff.cond==="storm"){
        if(isExposed(p)) weatherAdj-=38;
        if(isSheltered(p)) weatherAdj+=16;
      }
      var topoAdj=0;
      if(state.topo==="flat") topoAdj = -liCur.absGrade*7 - Math.max(0,liCur.gain-25)*0.5;
      else if(state.topo==="hills") topoAdj = -liCur.absGrade*1.2;
      else topoAdj = -liCur.absGrade*3.2;
      if(state.mode==="ebike") topoAdj*=0.45;
      var blockAdj = liCur.blocked ? -55 : 0;
      var isScenic = p.cats.indexOf("views")>=0 || p.cats.indexOf("nature")>=0 || p.cats.indexOf("architecture")>=0;
      var isIndoorLong = (p.visitTypicalMin||p.mins)>=90 && (p.cats.indexOf("art")>=0 || p.cats.indexOf("history")>=0) && !isScenic;
      var scarcityBonus = (match && p.cats.some(function(c){ return state.interests.indexOf(c)>=0 && (fitCounts[c]||0)<=2; })) ? 45 : 0;
      var score=(match?100:0) + scarcityBonus - dCur*pace.distPenalty - eMins*pace.stayPenalty + rand()*18 + weatherAdj + topoAdj + blockAdj;
      if(plan.mode==="entry" && (p.visitKind==="ticketed-indoor"||p.visitKind==="free-indoor")) score += 14; /* a real visit beats a photo stop when both are allowed */
      if(plan.mode==="passby") score -= 4;
      if(isScenic) score += pace.scenicBonus;
      if(state.pace==="moving"){
        if(isIndoorLong) score -= 32;               /* museums become a pause, not the point */
        score += dCur * 2.2;                        /* reward going further — the stretch is the experience */
        if(tCur >= 8) score += pace.flowBonus;      /* prefer legs long enough to actually feel like moving */
        if(tCur < 3) score -= 18;                   /* avoid fiddly short hops when you want flow */
      }
      if(state.pace==="stops"){
        if(plan.mode==="entry" && plan.dwell>=20 && plan.dwell<=45) score += 10; /* favour places you can actually enjoy in one stop */
        if(tCur < 5) score += 14;                   /* cluster stops so time goes to places, not transit */
      }
      if(state.pace==="balanced" && isScenic) score += 6;
      if(score>bestScore){ bestScore=score; best={poi:p, effMins:eMins, dist:dCur, t:tCur, info:liCur, plan:plan}; }
    }
    if(!best) break;
    legs.push({from:cur===start?"Start":(cur.name||cur.label), to:best.poi.name, dist:best.dist, mins:best.t, info:best.info});
    /* store a copy with the pace-adjusted stay so rendering / copy never uses the raw museum time in moving mode */
    var copy={}; for(var k in best.poi) copy[k]=best.poi[k]; copy.effMins=best.effMins; copy.dwellMins=best.effMins; copy.rawMins=best.poi.mins;
    copy.stopMode = best.plan ? best.plan.mode : "entry";
    copy.visitLabel = best.plan ? best.plan.label : "visit";
    copy.downgradeReason = best.plan ? (best.plan.reason||null) : null;
    copy.entryCostCharged = (copy.stopMode==="entry" && copy.visitKind==="ticketed-indoor") ? (copy.entryCost||0) : 0;
    stops.push(copy);
    used += best.t + best.effMins;
    cur=best.poi;
    pool=pool.filter(function(p){return p!==best.poi;});
  }
  var liFinal=stops.length?legInfo(cur,start,state.mode):null;
  var dHome=liFinal?liFinal.dist:0;
  var tHome=liFinal?liFinal.mins:0;
  if(stops.length) legs.push({from:cur.name||cur.label, to:"Back to start", dist:dHome, mins:tHome, info:liFinal});
  var moveMins=legs.reduce(function(s,l){return s+l.mins;},0);
  var stayMins=stops.reduce(function(s,p){return s+(p.effMins||p.mins);},0);
  var distKm=legs.reduce(function(s,l){return s+((l.info&&l.info.streetKm)||l.dist*1.35);},0);
  var elevGainTotal=legs.reduce(function(s,l){return s+((l.info&&l.info.gain)||0);},0);
  var maxGrade=legs.reduce(function(m,l){return Math.max(m,(l.info&&l.info.absGrade)||0);},0);
  var entryCostTotal=stops.reduce(function(s,p){return s+(p.entryCostCharged||0);},0);
  return { start:start, stops:stops, legs:legs, moveMins:moveMins, stayMins:stayMins, elevGain:elevGainTotal, maxGrade:maxGrade, weather:effectiveWeather(),
           totalMins:moveMins+stayMins, distKm:distKm, budget:budget, pace:state.pace, entryCostTotal:entryCostTotal };
}

function gridPath(a,b,legIdx,blocked){
  var dist=haversine(a,b);
  var steps=Math.max(3, Math.min(16, Math.round(dist/0.14)));
  var pts=[[a.lng,a.lat]];
  var curLat=a.lat, curLng=a.lng;
  for(var s=1;s<=steps;s++){
    var tLat=a.lat+(b.lat-a.lat)*s/steps, tLng=a.lng+(b.lng-a.lng)*s/steps;
    if(blocked && s===Math.floor(steps/2)){
      // detour bulge around the blocked midpoint — go one block over
      var midLat=(a.lat+b.lat)/2, midLng=(a.lng+b.lng)/2;
      var perpLat=-(b.lng-a.lng)*0.45, perpLng=(b.lat-a.lat)*0.45;
      pts.push([midLng+perpLng, midLat+perpLat]);
    }
    if((legIdx+s)%2===0){ pts.push([tLng,curLat]); if(tLat!==curLat||s===steps) pts.push([tLng,tLat]); }
    else { pts.push([curLng,tLat]); if(tLng!==curLng||s===steps) pts.push([tLng,tLat]); }
    curLat=tLat; curLng=tLng;
  }
  pts.push([b.lng,b.lat]);
  return pts;
}
function detailedCoords(route){
  var ptsArr=[route.start].concat(route.stops).concat([route.start]);
  var out=[];
  for(var i=0;i<ptsArr.length-1;i++){
    var leg=route.legs[i];
    var seg=gridPath(ptsArr[i], ptsArr[i+1], i, !!(leg&&leg.info&&leg.info.blocked));
    seg.forEach(function(c,j){ if(out.length&&j===0) return; out.push(c); });
  }
  return out.length?out:[[route.start.lng,route.start.lat]];
}
function fetchRealRouting(route, seq){
  // Live street routing via FOSSGIS (OpenStreetMap): routed-foot for walking (footpaths/stairs), routed-bike for bike/e-bike/scooter. Timing still uses the app's own mode speeds. Falls back to modelled grid if it fails.
  try{
    var ptsArr=[route.start].concat(route.stops).concat([route.start]);
    if(ptsArr.length<2) return;
    var coordStr = ptsArr.map(function(q){return q.lng+","+q.lat;}).join(";");
    var svc = state.mode==="walk" ? "routed-foot" : "routed-bike";
    var url="https://routing.openstreetmap.de/"+svc+"/route/v1/driving/"+coordStr+"?overview=full&geometries=geojson&steps=false";
    fetch(url).then(function(r){return r.json();}).then(function(j){
      if(seq!==state.routeSeq) return;
      if(j && j.routes && j.routes[0] && j.routes[0].geometry && j.routes[0].geometry.coordinates && j.routes[0].geometry.coordinates.length>4){
        state.realRouteCoords=j.routes[0].geometry.coordinates;
        var el=document.querySelector('[data-src="routing"]'); if(el) el.textContent="Live — FOSSGIS "+svc+" route loaded";
        var rd=$("routeDetailNote"); if(rd) rd.textContent="✓ Live street routing (OpenStreetMap · FOSSGIS "+svc+") — "+j.routes[0].geometry.coordinates.length+" pts.";
        renderMap(state.route, true);
      }
    }).catch(function(){ /* keep modelled grid */ });
  }catch(e){}
}
function checkOverpassBlockages(route){
  try{
    var pts=[route.start].concat(route.stops);
    var lats=pts.map(function(q){return q.lat;}), lngs=pts.map(function(q){return q.lng;});
    var bbox=(Math.min.apply(null,lats)-0.01)+","+(Math.min.apply(null,lngs)-0.01)+","+(Math.max.apply(null,lats)+0.01)+","+(Math.max.apply(null,lngs)+0.01);
    var q="[out:json][timeout:8];(way[highway=construction]("+bbox+");way[access=no][highway]("+bbox+"););out 5;";
    fetch("https://overpass-api.de/api/interpreter?data="+encodeURIComponent(q)).then(function(r){return r.json();}).then(function(j){
      var n=(j.elements||[]).length;
      var el=document.querySelector('[data-src="blockages"]'); if(el) el.textContent = n? ("Live OSM check: "+n+" mapped construction / closed way(s) in this area — check legs in Google Maps before you go") : "Live OSM check done: no mapped construction in OpenStreetMap for this area — still Not verified for unmapped closures";
    }).catch(function(){ var el=document.querySelector('[data-src="blockages"]'); if(el) el.textContent="Not verified — OSM/Overpass check could not load; simulated mode available"; });
  }catch(e){}
}
function fetchLiveWeather(){
  if(state.weatherMode!=="live") return;
  try{
    var s=currentStart();
    state.liveWeatherStatus="loading…";
    fetch("https://api.open-meteo.com/v1/forecast?latitude="+s.lat+"&longitude="+s.lng+"&current=temperature_2m,weather_code,wind_speed_10m,precipitation&timezone=auto").then(function(r){return r.json();}).then(function(j){
      if(!j.current) throw new Error("no current");
      var code=j.current.weather_code;
      var cond="clear"; if(code>=51&&code<=67||code>=80&&code<=82) cond="rain"; else if(code>=71&&code<=77||code>=85) cond="rain"; else if(j.current.wind_speed_10m>=35) cond="wind"; else if(code>=95) cond="storm";
      var labelMap={clear:"Clear / partly cloudy",rain:"Rain / showers",wind:"High wind",storm:"Thunderstorm"};
      state.liveWeather={cond:cond, label:(labelMap[cond]||"Live weather")+" — live", temp:j.current.temperature_2m, windKmh:j.current.wind_speed_10m, precip:j.current.precipitation||0, source:"Live · Open-Meteo"};
      state.liveWeatherStatus="loaded";
      var el=document.querySelector('[data-src="weather"]'); if(el) el.textContent="Live — Open-Meteo fetched for "+s.label;
      render();
    }).catch(function(){ state.liveWeather=null; state.liveWeatherStatus="unavailable (network) — showing modelled fallback"; render(); });
  }catch(e){ state.liveWeatherStatus="unavailable"; }
}

/* ===== Per-city category fit — all six categories, always shown =====
   Every category is offered in every city; what changes is the honest
   fit signal computed from the data itself: how many places genuinely
   carry the label within that city's loop cluster.
     3+ places  -> "plenty"  (row shows just the count, e.g. "4 stops")
     1–2 places -> "limited" (row shows "Limited · N stop(s)")
     0 places   -> "none"    (row shows "Not much here")
   Selecting a limited/none category is allowed — the user keeps agency —
   and render() adds one quiet caveat line (interestCaveatText) saying
   what the planner actually did. Selections persist across cities. */
function catCounts(cityKey){
  var counts={};
  Object.keys(CATS).forEach(function(k){ counts[k]=0; });
  (CITIES[cityKey]||{pois:[]}).pois.forEach(function(p){
    (p.cats||[]).forEach(function(c){ if(counts[c]!=null) counts[c]++; });
  });
  return counts;
}
function catFit(cityKey, catKey){
  var n=catCounts(cityKey)[catKey]||0;
  return {count:n, level: n>=3 ? "plenty" : (n>=1 ? "limited" : "none")};
}

/* Known far-away namesakes, used only by the 0-fit caveat so it can say
   where the nearest real thing is instead of just saying no. */
var FAR_HINTS={vegas:{nature:"Red Rock Canyon is ~25 km out"}};
function fillerCats(route, excludeCat){
  var counts={}, order=Object.keys(CATS);
  (route.stops||[]).forEach(function(p){
    (p.cats||[]).forEach(function(c){ if(c!==excludeCat) counts[c]=(counts[c]||0)+1; });
  });
  return Object.keys(counts).sort(function(a,b){
    return counts[b]-counts[a] || order.indexOf(a)-order.indexOf(b);
  }).slice(0,2);
}

/* ===== Describe your loop: typed natural language -> existing form slots ===== */

function showDescribeNote(text){
  state.describeNote=text||"";
  var el=$("describeNote"); if(!el) return;
  el.textContent=state.describeNote;
  el.hidden=!state.describeNote;
}
function clearDescribeNote(){ showDescribeNote(""); }
function parseDescribe(){
  var raw=($("describeInput").value||""); var tx=" "+raw.toLowerCase()+" "; var found=[];
  var mm=tx.match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b/); var mins=null;
  if(mm) mins=Math.round(parseFloat(mm[1])*60);
  else { mm=tx.match(/(\d+)\s*(min|mins|minute|minutes)\b/); if(mm) mins=parseInt(mm[1],10); else if(/half (an )?hour/.test(tx)) mins=30; else if(/\b(an|one) hour\b/.test(tx)) mins=60; }
  /* Long-form durations: "half day" = the full 6h cap; "all afternoon"
     = 5h (300); "all day / full day / whole day" asks for more than the
     cap, so it clamps to 6h WITH the honest note below, never silently. */
  var overCap=false;
  if(mins==null){
    if(/half (a )?day/.test(tx)) mins=360;
    else if(/all afternoon/.test(tx)) mins=300;
    else if(/all day|full day|whole day/.test(tx)){ mins=360; overCap=true; }
  }
  if(mins!=null && mins>360){ mins=360; overCap=true; }
  if(mins){ mins=Math.max(30,Math.min(360,mins)); state.minutes=mins; state.extra=0; $("timeRange").value=mins; found.push({kind:"time",label:"\u23f1 "+fmtDur(mins)}); }
  if(overCap){ state.pendingCapNote="Loops max out at 6 hours — set to 6h."; } else { state.pendingCapNote=""; }
  var mode=null;
  if(/e-bike|ebike|electric bike/.test(tx)) mode="ebike"; else if(/scooter/.test(tx)) mode="scooter"; else if(/walk|walking|on foot|stroll/.test(tx)) mode="walk"; else if(/bike|cycling|cycle|ride/.test(tx)) mode="bike";
  if(mode){ state.mode=mode; found.push({kind:"mode",label:modeLabel(mode)}); }
  var syn={nature:/nature|park|quiet|garden|green|river|waterfront|trees/,art:/art|gallery|galleries|museum/,history:/history|historic|old town|heritage/,food:/food|cafe|caf\u00e9|coffee|eat|restaurant|bakery|market/,architecture:/architecture|building|landmark/,views:/view|scenic|sunset|photo|lookout/};
  var ints=[]; Object.keys(syn).forEach(function(k){ if(syn[k].test(tx)) ints.push(k); });
  clearDescribeNote();
  if(ints.length){
    /* Every parsed interest is applied — including ones this city is
       thin on. The graded honesty now lives in the results-area caveat
       (interestCaveatText): a limited/none pick is explained there from
       the actual route, never refused or silently dropped here. */
    state.interests=Object.keys(CATS).filter(function(k){ return ints.indexOf(k)>=0; });
    found.push({kind:"interests",label:state.interests.map(function(c){return catLabel(c);}).join(" + ")});
  }
  var pace=null; if(/keep moving|don't stop|no stops|mostly moving/.test(tx)) pace="moving"; else if(/stop a lot|lots of stops|stop and explore/.test(tx)) pace="stops"; else if(/balanced/.test(tx)) pace="balanced";
  if(pace){ state.pace=pace; found.push({kind:"pace",label:(PACE_I18N[state.lang]||PACE_I18N.en)[pace][0]}); }
  var paid=null;
  if(/happy to pay|paid is fine|paid ok|tickets are fine|willing to pay/.test(tx)) paid="paid";
  else if(/\bfree\b|no tickets|cheap|don'?t want to spend|no spending|no paid/.test(tx)) paid="free";
  else if(/museum/.test(tx)) paid="paid";
  if(paid){ state.paidPref=paid; syncPaidUI(); found.push({kind:"paid",label:paid==="free"?t("preferFree"):t("paidOk")}); }
  var topo=null; if(/not too hilly|flat|no hills|avoid hills/.test(tx)) topo="flat"; else if(/hilly|hills are fine|hills fine/.test(tx)) topo="hills";
  if(topo){ state.topo=topo; document.querySelectorAll("#topoRow [data-topo]").forEach(function(x){x.setAttribute("aria-pressed",x.getAttribute("data-topo")===topo?"true":"false");}); found.push({kind:"topo",label:topo==="flat"?t("tFlat"):t("tHills")}); }
  state.parsed=found;
  buildControls(); render(); renderParsedChips();
  if(state.pendingCapNote) showDescribeNote(state.pendingCapNote);
  toast(found.length ? "Filled in from your words \u2014 check the chips, then Plan my loop" : "Couldn't pick that up \u2014 try '90 min, bike, art and parks'");
}
function renderParsedChips(){
  var box=$("parsedChips"); if(!box) return;
  if(!state.parsed||!state.parsed.length){ box.innerHTML=""; return; }
  box.innerHTML='<span class="parsed-heard">We heard:</span>'+state.parsed.map(function(c,i){ return '<span class="pchip">'+c.label+'<button type="button" data-pclear="'+i+'" aria-label="Remove">\u2715</button></span>'; }).join("");
  box.querySelectorAll("[data-pclear]").forEach(function(b){ b.addEventListener("click",function(){ clearParsed(state.parsed[parseInt(b.getAttribute("data-pclear"),10)]); }); });
}
function clearParsed(c){
  if(!c) return;
  if(c.kind==="time"){ state.minutes=90; $("timeRange").value=90; }
  if(c.kind==="mode"){ state.mode="bike"; }
  if(c.kind==="interests"){ state.interests=["nature","art"]; clearDescribeNote(); }
  if(c.kind==="pace"){ state.pace="balanced"; }
  if(c.kind==="paid"){ state.paidPref="free"; syncPaidUI(); }
  if(c.kind==="topo"){ state.topo="balanced"; document.querySelectorAll("#topoRow [data-topo]").forEach(function(x){x.setAttribute("aria-pressed",x.getAttribute("data-topo")==="balanced"?"true":"false");}); }
  state.parsed=state.parsed.filter(function(x){return x!==c;});
  buildControls(); renderParsedChips();
}
