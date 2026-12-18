// Les 3 degrés de satisfaction.
// SURVEY_ORDER : ordre des colonnes du questionnaire (comme sur la fiche papier)
// CHART_ORDER  : ordre logique pour les graphiques (du plus positif au plus négatif)
export const LEVELS = {
  SATISFIED: { key: 'satisfied', labelKey: 'satisfied', color: 'var(--lvl-satisfied)' },
  PARTIALLY_SATISFIED: { key: 'partiallySatisfied', labelKey: 'partiallySatisfied', color: 'var(--lvl-partial)' },
  NOT_SATISFIED: { key: 'notSatisfied', labelKey: 'notSatisfied', color: 'var(--lvl-not)' },
};

export const SURVEY_ORDER = ['SATISFIED', 'NOT_SATISFIED', 'PARTIALLY_SATISFIED'];
export const CHART_ORDER = ['SATISFIED', 'PARTIALLY_SATISFIED', 'NOT_SATISFIED'];

export const pct = (value, total) => (total ? Math.round((value * 1000) / total) / 10 : 0);
