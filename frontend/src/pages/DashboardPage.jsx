import { Fragment, useCallback, useEffect, useState } from 'react';
import api, { errorCode } from '../api/client';
import { useLang } from '../i18n/LanguageContext';
import StackedBar from '../components/StackedBar';
import { CHART_ORDER, LEVELS } from '../levels';

/**
 * Statistiques (administrateurs uniquement) — version simple :
 * un bandeau de 3 chiffres + un tableau des axes ; cliquer sur un axe affiche ses éléments.
 */
export default function DashboardPage() {
  const { t, name } = useLang();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState({}); // { categoryId: true } axes dépliés

  const load = useCallback(() => {
    setError(null);
    api.get('/admin/statistics').then((r) => setStats(r.data)).catch((e) => setError(errorCode(e)));
  }, []);

  useEffect(load, [load]);

  const exportCsv = async () => {
    const res = await api.get('/admin/statistics/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'statistiques-satisfaction.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!stats) return <p className="muted">{t('loading')}</p>;

  const toggle = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  return (
    <div className="dashboard">
      <div className="page-head page-head-row">
        <h1>{t('dashboard')}</h1>
        <div className="toolbar">
          <button className="btn btn-outline" onClick={load}>{t('refresh')}</button>
          <button className="btn btn-primary" onClick={exportCsv}>{t('exportCsv')}</button>
        </div>
      </div>

      <div className="card summary">
        <div className="summary-item">
          <span className="summary-label">{t('totalResponses')}</span>
          <span className="summary-value">{stats.totalResponses}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">{t('overallSatisfaction')}</span>
          <span className="summary-value">{stats.overall.satisfactionRate}%</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">{t('anonymousResponses')} / {t('registeredResponses')}</span>
          <span className="summary-value">{stats.anonymousResponses} / {stats.registeredResponses}</span>
        </div>
      </div>

      <section className="card">
        <h2 className="simple-title">{t('byCategory')}</h2>
        {stats.overall.total === 0 ? (
          <p className="muted">{t('noData')}</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table simple-table">
              <thead>
                <tr>
                  <th />
                  {CHART_ORDER.map((l) => (
                    <th key={l} className="num">
                      <i className="dot" style={{ background: LEVELS[l].color }} /> {t(LEVELS[l].labelKey)}
                    </th>
                  ))}
                  <th className="col-bar" />
                </tr>
              </thead>
              <tbody>
                {stats.categories.map((c) => (
                  <Fragment key={c.id}>
                    <tr className="axis-row" onClick={() => toggle(c.id)}>
                      <td className="row-name">
                        <button type="button" className="toggle" aria-expanded={!!open[c.id]}>
                          <span className="chevron" aria-hidden="true">{open[c.id] ? '▾' : '▸'}</span>
                          {name(c)}
                        </button>
                      </td>
                      <Percents counts={c.counts} />
                      <td className="col-bar"><StackedBar counts={c.counts} size="sm" label={name(c)} /></td>
                    </tr>
                    {open[c.id] && c.items.map((i) => (
                      <tr key={i.id} className="item-row">
                        <td className="row-name">{name(i)}</td>
                        <Percents counts={i.counts} />
                        <td className="col-bar"><StackedBar counts={i.counts} size="sm" label={name(i)} /></td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
                <tr className="total-row">
                  <td className="row-name">{t('total')}</td>
                  <Percents counts={stats.overall} />
                  <td className="col-bar"><StackedBar counts={stats.overall} size="sm" label={t('total')} /></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/** Les 3 pourcentages d'une ligne (satisfait, moyennement, non satisfait). */
function Percents({ counts }) {
  const rates = {
    SATISFIED: counts.satisfactionRate,
    PARTIALLY_SATISFIED: counts.partialRate,
    NOT_SATISFIED: counts.dissatisfactionRate,
  };
  return CHART_ORDER.map((l) => (
    <td key={l} className="num">{counts.total ? `${rates[l]}%` : '—'}</td>
  ));
}
