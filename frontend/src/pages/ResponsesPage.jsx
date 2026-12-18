import { useEffect, useState } from 'react';
import api, { errorCode } from '../api/client';
import { useLang } from '../i18n/LanguageContext';
import StackedBar from '../components/StackedBar';

/**
 * Liste des questionnaires reçus (administrateurs uniquement) — version simple :
 * citoyen, date, taux de satisfaction de la réponse, remarque.
 */
export default function ResponsesPage() {
  const { t, formatDate } = useLang();
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/admin/responses', { params: { page, size: 20 } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorCode(e)));
  }, [page]);

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!data) return <p className="muted">{t('loading')}</p>;

  return (
    <div>
      <div className="page-head">
        <h1>{t('responses')} <span className="muted count">({data.totalElements})</span></h1>
      </div>
      <section className="card">
        {data.totalElements === 0 ? (
          <p className="muted">{t('noData')}</p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table responses-simple">
                <thead>
                  <tr>
                    <th>{t('citizen')}</th>
                    <th>{t('date')}</th>
                    <th>{t('satisfactionCol')}</th>
                    <th>{t('remark')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td className="nowrap">
                        {r.anonymous ? <span className="muted">{t('anonymous')}</span> : <span className="strong">{r.fullName}</span>}
                      </td>
                      <td className="nowrap muted">{formatDate(r.submittedAt)}</td>
                      <td className="rate-cell">
                        <span className="rate-value">{r.counts.satisfactionRate}%</span>
                        <StackedBar counts={r.counts} size="sm" label={r.anonymous ? t('anonymous') : r.fullName} />
                      </td>
                      <td className="comment-cell">
                        {/* dir="auto" : une remarque en français s'affiche correctement même en mode arabe */}
                        {r.comment ? <bdi dir="auto">{r.comment}</bdi> : <span className="muted">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.totalPages > 1 && (
              <div className="pager">
                <button className="btn btn-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('previous')}</button>
                <span>{t('pageOf', { page: page + 1, pages: data.totalPages })}</span>
                <button className="btn btn-outline" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>{t('next')}</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
