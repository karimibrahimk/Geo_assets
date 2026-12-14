import { Link } from 'react-router';
import { StatusSymbol } from '../../components/StatusSymbol.tsx';
import { formatDate } from '../../dates.ts';
import { useI18n } from '../../i18n/i18n.tsx';
import { useAssetQuery, type AssetRowDto } from '../../query/useAssetQuery.ts';
import { useSession } from '../../session.tsx';
import { AppShell } from '../../shell/AppShell.tsx';
import { categoryName, EmptyMessage, FilterPanel, statusKey, ViewSwitch } from './parts.tsx';
import { useCategories } from './useCategories.ts';

/**
 * SCR-04 the list (FR-016, FR-034): the same query as the map (P-10). 50 rows per page, ordered by number; the page is in
 * the address. A table on desktop, cards on phones. A row opens the details; "Show on map" opens the map with it selected.
 */
export function AssetList() {
  const { t, lang } = useI18n();
  const { me } = useSession();
  const query = useAssetQuery(true);
  const categories = useCategories();
  const data = query.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const actions = (a: AssetRowDto) => (
    <>
      <Link to={`/assets/${a.id}`} data-testid={`details-${a.id}`}>
        {t('details')}
      </Link>
      {' · '}
      <Link to={{ pathname: '/assets', search: query.search }} state={{ focus: a.id }} data-testid={`onmap-${a.id}`}>
        {t('showOnMap')}
      </Link>
      {me?.role === 'ADMIN' && (
        <>
          {' · '}
          <Link to={`/assets/${a.id}/edit`}>{t('edit')}</Link>
        </>
      )}
    </>
  );

  return (
    <AppShell>
      <div className="page page-fade" data-testid="asset-list-page">
        <div className="head">
          <div>
            <h1>{t('mapOf')}</h1>
            <div style={{ color: 'var(--text-2)', fontSize: 13 }}>{t('subOf').replace('{n}', String(data?.total ?? 0))}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <ViewSwitch mode="list" search={query.search} />
            {me?.role === 'ADMIN' && (
              <Link className="btn primary sm" to="/assets/new" data-testid="add-asset">
                <i className="bi bi-plus-lg" aria-hidden="true" />
                {t('addAsset')}
              </Link>
            )}
          </div>
        </div>
        <div className="card listfilters">
          <FilterPanel query={query} categories={categories} />
        </div>
        {query.failed && (
          <div className="empty" role="alert">
            <p>{t('listLoadError')}</p>
            <button type="button" className="btn" onClick={query.reload}>
              {t('retry')}
            </button>
          </div>
        )}
        {query.loading && !data && <div className="empty">{t('loading')}</div>}
        {data && data.total === 0 && <EmptyMessage data={data} state={query.state} onClear={() => query.change({ q: '', cat: '', st: '', from: '', to: '' })} />}
        {data && data.rows.length > 0 && (
          <>
            <div className="tablewrap resp">
              <table className="resp" data-testid="asset-table">
                <thead>
                  <tr>
                    <th>{t('number')}</th>
                    <th>{t('name')}</th>
                    <th>{t('category')}</th>
                    <th>{t('status')}</th>
                    <th>{t('regDate')}</th>
                    <th>
                      <span className="sr-only">{t('actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((a) => (
                    <tr key={a.id} data-testid={`row-${a.id}`}>
                      <td className="num">{a.number}</td>
                      <td style={{ fontWeight: 500 }}>{a.name}</td>
                      <td>{categoryName(a, lang)}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <StatusSymbol status={a.status} />
                          {t(statusKey(a.status))}
                        </span>
                      </td>
                      <td className="num">{formatDate(a.registeredOn)}</td>
                      <td style={{ fontSize: 14 }}>{actions(a)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="cards" data-testid="asset-cards">
              {data.rows.map((a) => (
                <div className="card" key={a.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="num" style={{ color: 'var(--text-2)', fontSize: 13 }}>
                      {a.number}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <StatusSymbol status={a.status} />
                      {t(statusKey(a.status))}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, margin: '4px 0' }}>{a.name}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-2)' }}>
                    <span>{categoryName(a, lang)}</span>
                    <span className="num">{formatDate(a.registeredOn)}</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 14 }}>{actions(a)}</div>
                </div>
              ))}
            </div>
            <div className="pager" data-testid="pager">
              <button type="button" className="btn sm" disabled={query.state.page <= 1} aria-label={t('prev')} onClick={() => query.setPage(query.state.page - 1)} data-testid="page-prev">
                <i className={`bi bi-chevron-${lang === 'ar' ? 'right' : 'left'}`} aria-hidden="true" />
              </button>
              <span className="num" data-testid="page-of">
                {t('pageOf').replace('{p}', String(data.page)).replace('{n}', String(pages))}
              </span>
              <button type="button" className="btn sm" disabled={data.page >= pages} aria-label={t('next')} onClick={() => query.setPage(query.state.page + 1)} data-testid="page-next">
                <i className={`bi bi-chevron-${lang === 'ar' ? 'left' : 'right'}`} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
