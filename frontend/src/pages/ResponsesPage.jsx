import { useEffect, useState } from 'react';
import api, { errorCode } from '../api/client';
import { useLang } from '../i18n/LanguageContext';
import { CHART_ORDER, LEVELS } from '../levels';
import StackedBar from '../components/StackedBar';

/** Liste des questionnaires reçus — administrateurs uniquement. */
export default function ResponsesPage() {
  const { t, formatDate } = useLang();
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/admin/responses', { params: { page, size: 15 } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorCode(e)));
  }, [page]);

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!data) return <p className="muted">{t('loading')}</p>;

  return (
    <div>
      <div className="page-head"><h1>{t('responses')}</h1></div>
      <section className="card">
        {data.totalElements === 0 ? (
          <p className="muted">{t('noData')}</p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table responses-table">
                <thead>
                  <tr>
                    <th>{t('citizen')}</th>
                    <th>{t('date')}</th>
                    {CHART_ORDER.map((l) => (
                      <th key={l} className="num"><i className="dot" style={{ background: LEVELS[l].color }} /> {t(LEVELS[l].labelKey)}</th>
                    ))}
                    <th className="col-bar" />
                    <th>{t('comment').split('(')[0]}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td>
                        {r.anonymous ? (
                          <span className="muted">{t('anonymous')}</span>
                        ) : (
                          <><div className="strong">{r.fullName}</div><div className="muted small" dir="ltr">@{r.username}</div></>
                        )}
                      </td>
                      <td className="nowrap">{formatDate(r.submittedAt)}</td>
                      {CHART_ORDER.map((l) => <td key={l} className="num">{r.counts[LEVELS[l].key]}</td>)}
                      <td className="col-bar"><StackedBar counts={r.counts} size="sm" label={r.anonymous ? t('anonymous') : r.fullName} /></td>
                      <td className="comment-cell">{r.comment || t('noComment')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <button className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('previous')}</button>
              <span>{t('pageOf', { page: page + 1, pages: data.totalPages })}</span>
              <button className="btn btn-outline" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>{t('next')}</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
