import { CHART_ORDER, LEVELS, pct } from '../levels';
import { useLang } from '../i18n/LanguageContext';

/** Barre empilée 100 % : راضٍ | راضٍ نسبيا | غير راضٍ, avec info-bulle au survol. */
export default function StackedBar({ counts, size = 'md', label }) {
  const { t } = useLang();
  const total = counts.total;
  if (!total) return <div className={`stacked stacked-${size} stacked-empty`} aria-label={t('noData')} />;

  return (
    <div className={`stacked stacked-${size}`} role="img"
      aria-label={`${label ?? ''} ${CHART_ORDER.map((l) => `${t(LEVELS[l].labelKey)} ${pct(counts[LEVELS[l].key], total)}%`).join(', ')}`}>
      {CHART_ORDER.map((level) => {
        const value = counts[LEVELS[level].key];
        if (!value) return null;
        const p = pct(value, total);
        return (
          <div key={level} className={`seg ${level === 'PARTIALLY_SATISFIED' ? 'seg-dark' : ''}`} style={{ flexGrow: value, background: LEVELS[level].color }} tabIndex={0}>
            {size !== 'sm' && p >= 9 && <span className="seg-label">{Math.round(p)}%</span>}
            <span className="tip" role="tooltip">
              {label && <strong>{label}</strong>}
              <span className="tip-row">
                <i className="dot" style={{ background: LEVELS[level].color }} />
                {t(LEVELS[level].labelKey)}
              </span>
              <span className="tip-value">{value} · {p}%</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Legend() {
  const { t } = useLang();
  return (
    <div className="legend">
      {CHART_ORDER.map((level) => (
        <span key={level} className="legend-item">
          <i className="dot" style={{ background: LEVELS[level].color }} />
          {t(LEVELS[level].labelKey)}
        </span>
      ))}
    </div>
  );
}
