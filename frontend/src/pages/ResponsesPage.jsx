import { Fragment, useEffect, useState } from 'react';
import api, { errorCode } from '../api/client';
import { useLang } from '../i18n/LanguageContext';
import { LEVELS } from '../levels';
import StackedBar from '../components/StackedBar';

/**
 * Liste des questionnaires reçus (administrateurs uniquement) — version simple :
 * citoyen, date, taux de satisfaction de la réponse, remarque.
 * Un clic sur une ligne affiche le détail : le degré choisi pour chaque élément, axe par axe.
 */
export default function ResponsesPage() {
  const { t, formatDate } = useLang();
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api.get('/admin/responses', { params: { page, size: 20 } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorCode(e)));
    setOpenId(null);
  }, [page]);

  // les noms des axes et des éléments, pour afficher le détail
  useEffect(() => {
    api.get('/public/categories').then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!data) return <p className="muted">{t('loading')}</p>;

  const toggle = (id) => setOpenId(openId === id ? null : id);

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
                    <th aria-label={t('viewDetails')} />
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => {
                    const open = openId === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr className={`clickable ${open ? 'row-open' : ''}`} onClick={() => toggle(r.id)}>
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
                          <td className="toggle-cell">
                            <button
                              type="button"
                              className="link-btn"
                              aria-expanded={open}
                              onClick={(e) => { e.stopPropagation(); toggle(r.id); }}
                            >
                              {open ? t('hideDetails') : t('viewDetails')}
                            </button>
                          </td>
                        </tr>
                        {open && (
                          <tr className="detail-row">
                            <td colSpan={5}>
                              <ResponseDetail id={r.id} categories={categories} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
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

/** Détail d'un questionnaire : pour chaque axe, le degré choisi pour chaque élément. */
function ResponseDetail({ id, categories }) {
  const { t, name, formatDate } = useLang();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get(`/admin/responses/${id}`)
      .then((r) => setDetail(r.data))
      .catch((e) => setError(errorCode(e)));
  }, [id]);

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!detail || !categories) return <p className="muted">{t('loading')}</p>;

  const levelOf = Object.fromEntries(detail.answers.map((a) => [a.itemId, a.level]));
  const totalItems = categories.reduce((n, c) => n + c.items.length, 0);

  return (
    <div className="response-detail">
      <div className="detail-head">
        <span>
          {detail.anonymous
            ? <span className="muted">{t('anonymous')}</span>
            : <><span className="strong">{detail.fullName}</span> <bdi className="muted">{detail.username}</bdi></>}
        </span>
        <span className="muted">{formatDate(detail.submittedAt)}</span>
        <span className="muted">{t('answeredCount', { n: detail.answers.length, total: totalItems })}</span>
      </div>
      <div className="detail-grid">
        {categories.map((cat) => (
          <div key={cat.id} className="detail-cat">
            <h3>{name(cat)}</h3>
            <ul>
              {cat.items.map((item) => {
                const level = levelOf[item.id];
                return (
                  <li key={item.id}>
                    <span className="detail-item">{name(item)}</span>
                    {level ? (
                      <span className="level-tag">
                        <span className="level-dot" style={{ background: LEVELS[level].color }} aria-hidden="true" />
                        {t(LEVELS[level].labelKey)}
                      </span>
                    ) : (
                      <span className="muted">{t('noAnswerItem')}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {detail.comment && (
        <p className="detail-comment"><span className="strong">{t('remark')} : </span><bdi dir="auto">{detail.comment}</bdi></p>
      )}
    </div>
  );
}
