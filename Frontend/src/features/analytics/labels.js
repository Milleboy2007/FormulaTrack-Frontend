// Libellés des facteurs de la question Q6 (clés produites par gold.py).
export const FACTOR_LABELS = {
  stSpeed: 'Vitesse au radar',
  lapNumber: 'Numéro du tour',
  tyreAge: 'Âge des pneus',
  trackTemperature: 'Température de piste',
};

/** Versions courtes pour les en-têtes du tableau de saison (ordre des colonnes). */
export const FACTOR_SHORT_LABELS = {
  tyreAge: 'Âge des pneus',
  trackTemperature: 'Temp. piste',
  stSpeed: 'Vitesse radar',
  lapNumber: 'N° du tour',
};

export const factorLabel = key => FACTOR_LABELS[key] || key;
