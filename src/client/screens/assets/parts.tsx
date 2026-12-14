import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DateField } from '../../components/DateField.tsx';
import { StatusSymbol, STATUS_ORDER, STATUS_TONE } from '../../components/StatusSymbol.tsx';
import { useI18n, type TextKey } from '../../i18n/i18n.tsx';
import { activeFilterCount, rangeIsBad, type AssetQueryState } from '../../query/assetQuery.ts';
import type { AssetListDto, AssetQuery, Status } from '../../query/useAssetQuery.ts';
import type { CategoryRow } from '../Categories.tsx';

/** Pieces shared by the map page (SCR-03) and the list page (SCR-04): both read the same query (P-10, T-25). */
export const statusKey = (s: Status): TextKey => (`st${s}` as const) satisfies TextKey;

export function categoryName(c: { categoryNameAr: string; categoryNameEn: string }, lang: 'ar' | 'en'): string {
  return lang === 'ar' ? c.categoryNameAr : c.categoryNameEn;
}

/** The map / list switch keeps the query string (T-25). */
export function ViewSwitch({ mode, search }: { mode: 'map' | 'list'; search: string }) {
  const { t } = useI18n();
  return (
    <div className="seg" role="group" aria-label={`${t('map')} / ${t('list')}`}>
      <Link to={{ pathname: '/assets', search }} aria-current={mode === 'map' ? 'page' : undefined} data-testid="view-map" className={mode === 'map' ? 'on' : undefined}>
        <i className="bi bi-map" aria-hidden="true" />
        {t('map')}
      </Link>
      <Link to={{ pathname: '/assets/list', search }} aria-current={mode === 'list' ? 'page' : undefined} data-testid="view-list" className={mode === 'list' ? 'on' : undefined}>
        <i className="bi bi-list-ul" aria-hidden="true" />
        {t('list')}
      </Link>
    </div>
  );
}

/** KPI tiles: Total + one per status. A status tile toggles `st`; counts are over the other filters (P-10). */
export function KpiTiles({ query }: { query: AssetQuery }) {
  const { t } = useI18n();
  const data = query.data;
  const byStatus = data?.byStatus ?? { GOOD: 0, MAINT: 0, OUT: 0 };
  const total = byStatus.GOOD + byStatus.MAINT + byStatus.OUT;
  const tile = (key: Status | '', label: string, value: number, icon: ReactNode, tone: string, share: number | null) => (
    <button type="button" key={key || 'all'} className="kt glass pe" aria-pressed={key === '' ? query.state.st === '' : query.state.st === key} onClick={() => query.change({ st: key === query.state.st ? '' : key })} data-testid={`kpi-${key || 'all'}`}>
      <span className="itile" style={{ background: `color-mix(in srgb, var(${tone}) 14%, transparent)`, color: `var(${tone})` }}>
        {icon}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="lb" style={{ display: 'block' }}>
          {label}
        </span>
        <span className="v num" style={{ display: 'block' }} data-testid={`kpi-${key || 'all'}-value`}>
          {value}
        </span>
      </span>
      {share !== null && (
        <span className="bar" aria-hidden="true">
          <i style={{ width: `${share}%`, background: `var(${tone})` }} />
        </span>
      )}
    </button>
  );
  return (
    <>
      {tile('', t('total'), total, <i className="bi bi-geo-alt-fill" aria-hidden="true" />, '--primary', null)}
      {STATUS_ORDER.map((s) => tile(s, t(statusKey(s)), byStatus[s], <StatusSymbol status={s} />, STATUS_TONE[s], total ? (byStatus[s] * 100) / total : 0))}
    </>
  );
}

function Pill({ on, children, onClick, testId }: { on: boolean; children: ReactNode; onClick: () => void; testId: string }) {
  return (
    <button type="button" className="pillb" aria-pressed={on} onClick={onClick} data-testid={testId}>
      {children}
    </button>
  );
}

/** Search box with a 300 ms debounce; the URL stays the source of truth (P-10). */
function SearchBox({ query }: { query: AssetQuery }) {
  const { t } = useI18n();
  const urlValue = query.state.q;
  const [text, setText] = useState(urlValue);
  // `known` is the address value this box last saw or sent. A different address value means a change from outside
  // (Clear, back / forward): show it. Typing never trips this because the box updates `known` when it sends.
  const [known, setKnown] = useState(urlValue);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  if (urlValue !== known) {
    setKnown(urlValue);
    setText(urlValue);
  }
  return (
    <div className="field search" style={{ marginBottom: 8 }}>
      <label htmlFor="fq" className="sr">
        {t('search')}
      </label>
      <i className="bi bi-search" aria-hidden="true" />
      <input
        id="fq"
        type="search"
        placeholder={t('search')}
        value={text}
        data-testid="search"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setKnown(value);
            query.change({ q: value }, true);
          }, 300);
        }}
      />
    </div>
  );
}

/** The accordion filter panel: category, status and registration-date range (FR-034). One value per filter. */
export function FilterPanel({ query, categories, compact }: { query: AssetQuery; categories: CategoryRow[]; compact?: boolean }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  const s = query.state;
  const bad = rangeIsBad(s);
  const catLabel = s.cat ? (() => { const c = categories.find((x) => String(x.id) === s.cat); return c ? (lang === 'ar' ? c.nameAr : c.nameEn) : t('all'); })() : t('all');
  const row = (id: string, icon: string, name: string, value: string, isSet: boolean, options: ReactNode) => (
    <div className="frow" data-open={open === id} data-testid={`frow-${id}`}>
      <button type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)} data-testid={`ftoggle-${id}`}>
        <span className="itile sm">
          <i className={`bi bi-${icon}`} aria-hidden="true" />
        </span>
        <span style={{ minWidth: 0 }}>
          <span className="ft">{name}</span>
          <span className={isSet ? 'fv set' : 'fv'}>{value}</span>
        </span>
        <i className="bi bi-chevron-down chev" aria-hidden="true" />
      </button>
      <div className="opts">{options}</div>
    </div>
  );
  const clearable = s.q.trim() !== '' || activeFilterCount(s) > 0;
  return (
    <>
      <SearchBox query={query} />
      <div className="facc">
        {row(
          'cat',
          'tags',
          t('category'),
          catLabel,
          s.cat !== '',
          <>
            <Pill on={s.cat === ''} onClick={() => query.change({ cat: '' })} testId="cat-all">
              {t('all')}
            </Pill>
            {categories.map((c) => (
              <Pill key={c.id} on={s.cat === String(c.id)} onClick={() => query.change({ cat: String(c.id) })} testId={`cat-${c.id}`}>
                {lang === 'ar' ? c.nameAr : c.nameEn}
              </Pill>
            ))}
          </>,
        )}
        {row(
          'st',
          'activity',
          t('status'),
          s.st ? t(statusKey(s.st as Status)) : t('all'),
          s.st !== '',
          <>
            <Pill on={s.st === ''} onClick={() => query.change({ st: '' })} testId="st-all">
              {t('all')}
            </Pill>
            {STATUS_ORDER.map((v) => (
              <Pill key={v} on={s.st === v} onClick={() => query.change({ st: v })} testId={`st-${v}`}>
                <StatusSymbol status={v} size={11} />
                {t(statusKey(v))}
              </Pill>
            ))}
          </>,
        )}
        {row(
          'date',
          'calendar3',
          t('regDate'),
          s.from || s.to ? `${s.from ? s.from.split('-').reverse().join('/') : '…'} – ${s.to ? s.to.split('-').reverse().join('/') : '…'}` : t('all'),
          Boolean(s.from || s.to),
          <>
            <DateField id="ffr" label={t('from')} value={s.from} onChange={(from) => query.change({ from })} />
            <DateField id="fto" label={t('to')} value={s.to} onChange={(to) => query.change({ to })} />
          </>,
        )}
      </div>
      <div className="err-text" id="rangeErr" role="alert" data-testid="range-error">
        {bad ? t('badRange') : ''}
      </div>
      {clearable && !compact && (
        <button type="button" className="btn sm" style={{ width: '100%', marginTop: 8 }} onClick={() => query.change({ q: '', cat: '', st: '', from: '', to: '' })} data-testid="clear-filters">
          <i className="bi bi-x-circle" aria-hidden="true" />
          {t('clearAll')}
        </button>
      )}
      <div className="resultbar" style={{ marginTop: 8 }}>
        <span aria-live="polite" data-testid="result-count">
          <b className="num">{query.data?.total ?? 0}</b> {t('onMap')}
        </span>
      </div>
    </>
  );
}

/** FR-031 AC3 / FR-034 AC8: no active assets, or nothing matches. */
export function EmptyMessage({ data, state, onClear }: { data: AssetListDto | null; state: AssetQueryState; onClear: () => void }) {
  const { t } = useI18n();
  if (!data || data.total > 0) return null;
  const filtered = state.q.trim() !== '' || activeFilterCount(state) > 0;
  return (
    <div className="empty" data-testid="empty-state">
      <i className="bi bi-geo-alt" aria-hidden="true" />
      <p>{filtered ? t('noResults') : t('noAssets')}</p>
      {filtered && (
        <button type="button" className="btn sm" onClick={onClear} data-testid="empty-clear">
          {t('clearFilters')}
        </button>
      )}
    </div>
  );
}
