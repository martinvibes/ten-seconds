// Ten seconds, laid flat. Every step of a call lands where it happened, so
// the distance between the answer and the network's limit is plain to see.

export type RulerMark = { atMs: number; label: string; final?: boolean };

const RANGE_MS = 10_600;
const LEFT = 24;
const WIDTH = 952;
const AXIS = 132;

const x = (ms: number) => LEFT + (Math.min(Math.max(ms, 0), RANGE_MS) / RANGE_MS) * WIDTH;
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

type Placed = RulerMark & { px: number; row: number; anchor: "start" | "end" };

// Put each label in the lowest row where it does not run into the one before.
function place(marks: RulerMark[]): Placed[] {
  const rowEnds: number[] = [];
  return marks.map((mark) => {
    const px = x(mark.atMs);
    const text = `${secs(mark.atMs)}  ${mark.label}`;
    const width = text.length * 6.3 + 14;
    const anchor = px + width > LEFT + WIDTH ? "end" : "start";
    const from = anchor === "start" ? px : px - width;
    let row = rowEnds.findIndex((end) => from > end);
    if (row === -1) row = Math.min(rowEnds.length, 4);
    rowEnds[row] = anchor === "start" ? px + width : px;
    return { ...mark, px, row, anchor };
  });
}

export function Ruler({
  marks,
  nowMs,
  caption,
}: {
  marks: RulerMark[];
  nowMs: number | null;
  caption: string;
}) {
  const ticks = [];
  for (let t = 0; t <= RANGE_MS; t += 100) {
    const whole = t % 1000 === 0;
    const half = t % 500 === 0;
    ticks.push(
      <line
        key={t}
        className={whole ? "tick tick--major" : "tick"}
        x1={x(t)}
        x2={x(t)}
        y1={AXIS}
        y2={AXIS + (whole ? 16 : half ? 10 : 6)}
      />,
    );
    if (whole) {
      ticks.push(
        <text key={`l${t}`} className="tick-label" x={x(t)} y={AXIS + 32} textAnchor="middle">
          {t / 1000} s
        </text>,
      );
    }
  }
  const placed = place(marks);
  return (
    <figure className="ruler" aria-label={caption}>
      <svg viewBox="0 0 1000 176" role="img" aria-hidden="true">
        <line className="zone-hold" x1={x(7500)} x2={x(7500)} y1={20} y2={AXIS + 6} />
        <text className="zone-label" x={x(7500) - 6} y={14} textAnchor="end" fill="var(--accent)">
          7.5 s  holding screen
        </text>
        <line className="zone-end" x1={x(10000)} x2={x(10000)} y1={20} y2={AXIS + 16} />
        <text className="zone-label" x={x(10000) + 6} y={14} textAnchor="start" fill="var(--refuse)">
          10 s
        </text>
        <text className="zone-label" x={x(10000) + 6} y={28} textAnchor="start" fill="var(--refuse)">
          network
        </text>
        <text className="zone-label" x={x(10000) + 6} y={42} textAnchor="start" fill="var(--refuse)">
          gives up
        </text>
        <line className="tick" x1={LEFT} x2={LEFT + WIDTH} y1={AXIS} y2={AXIS} />
        {ticks}
        {nowMs !== null ? (
          <>
            <rect className="sweep-fill" x={LEFT} y={AXIS - 5} width={Math.max(0, x(nowMs) - LEFT)} height={10} rx={2} />
            <line className="sweep" x1={x(nowMs)} x2={x(nowMs)} y1={AXIS - 22} y2={AXIS + 10} />
          </>
        ) : null}
        {placed.map((m, i) => {
          const y = AXIS - 30 - m.row * 22;
          const dx = m.anchor === "start" ? 7 : -7;
          return (
            <g key={`${m.atMs}-${i}`}>
              <line className="tick" x1={m.px} x2={m.px} y1={y + 4} y2={AXIS} />
              <circle className={m.final ? "mark mark--answer" : "mark"} cx={m.px} cy={AXIS} r={m.final ? 6 : 4.5} />
              <text x={m.px + dx} y={y} textAnchor={m.anchor}>
                <tspan className="mark-time">{secs(m.atMs)}</tspan>
                <tspan className="mark-label" dx={6}>
                  {m.label}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}
