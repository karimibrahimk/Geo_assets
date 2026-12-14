import type { Status } from '../query/useAssetQuery.ts';

/** Status is never shown by colour alone (FR-032 AC2, D-02): circle = good, diamond = needs maintenance, square = out of service. */
const VAR: Record<Status, string> = { GOOD: '--st-good', MAINT: '--st-maint', OUT: '--st-out' };

export function StatusSymbol({ status, size = 16 }: { status: Status; size?: number }) {
  const s = size;
  return (
    <svg className="sym" width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
      <g style={{ fill: `var(${VAR[status]})` }}>
        {status === 'GOOD' && <circle cx={s / 2} cy={s / 2} r={s / 2 - 1.5} />}
        {status === 'MAINT' && <polygon points={`${s / 2},1 ${s - 1},${s / 2} ${s / 2},${s - 1} 1,${s / 2}`} />}
        {status === 'OUT' && <rect x="2" y="2" width={s - 4} height={s - 4} rx="2" />}
      </g>
    </svg>
  );
}

export const STATUS_ORDER: Status[] = ['GOOD', 'MAINT', 'OUT'];
export const STATUS_TONE: Record<Status, string> = VAR;
