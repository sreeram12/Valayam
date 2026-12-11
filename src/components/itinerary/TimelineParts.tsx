export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat">
      <div className="sv">{value}</div>
      <div className="sl">{label}</div>
    </div>
  );
}

export function StartFinishRow({
  kind,
  num,
  name,
  clock,
  blurb,
  onFocus,
}: {
  kind: 'start' | 'finish';
  num: string;
  name: string;
  clock: string;
  blurb?: string;
  onFocus: () => void;
}) {
  return (
    <article
      className={`tl-item ${kind}`}
      data-start="1"
      data-map-item-index={-1}
      onClick={(event) => {
        if ((event.target as Element).closest('button,a')) return;
        onFocus();
      }}
    >
      <div className="tl-num">{num}</div>
      <div className="tl-body">
        <div className="tl-top">
          <span className="tl-name">{name}</span>
          <span className="tl-clock">{clock}</span>
        </div>
        {blurb ? <p className="tl-blurb">{blurb}</p> : null}
      </div>
    </article>
  );
}
