// Correspondances pilotes : portraits locaux et couleurs d'écurie.
import photos from '../data/photos.json' with { type: 'json' };

const ALIASES = {
  'andrea-kimi-antonelli': 'kimi-antonelli',
  'alex-albon': 'alexander-albon',
  'zhou-guanyu': 'guanyu-zhou',
  'sergio-perez-mendoza': 'sergio-perez',
};

export const normalizeKey = value => String(value || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Chemin du portrait servi depuis public/pilotes, ou undefined. */
export function localPortrait(driverKey) {
  const key = normalizeKey(driverKey);
  return photos[ALIASES[key] || key];
}

const TEAM_COLORS = [
  ['mclaren', '#ff8700'], ['ferrari', '#ff3046'], ['mercedes', '#29dec0'], ['red bull', '#558aff'],
  ['williams', '#48baff'], ['aston', '#1fc799'], ['alpine', '#fc97de'], ['haas', '#e9f4ff'],
  ['racing bulls', '#889bff'], ['audi', '#ff564e'],
];

export function teamColor(name = '') {
  const lower = String(name).toLowerCase();
  return TEAM_COLORS.find(([key]) => lower.includes(key))?.[1] || '#8faffa';
}

/** Saison la plus récente d'un pilote de /api/v1/pilotes (écurie, numéro). */
export function latestSeason(driver) {
  return [...(driver?.seasons ?? [])].sort((a, b) => b.year - a.year)[0] ?? null;
}

/** Couleur d'écurie OpenF1 (« 3671C6 ») convertie en couleur CSS, sinon null. */
export function teamHex(colour) {
  const value = String(colour ?? '').trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(value) ? '#' + value : null;
}

/** Saisons triées de la plus récente à la plus ancienne. */
export function seasonsOfDriver(driver) {
  return [...(driver?.seasons ?? [])].sort((a, b) => b.year - a.year);
}

/** Années et écuries présentes dans la liste des pilotes, pour les filtres. */
export function driverFilters(drivers) {
  const seasons = (drivers ?? []).flatMap(d => d.seasons ?? []);
  return {
    years: [...new Set(seasons.map(s => s.year))].sort((a, b) => b - a),
    teams: [...new Set(seasons.map(s => s.teamName).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')),
  };
}

const plain = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Recherche locale dans /pilotes : nom, acronyme, clé, numéro ou écurie (accents ignorés).
 * `year` et `team` restreignent aux pilotes ayant couru cette saison ou pour cette écurie
 * (la même saison si les deux sont fournis).
 */
export function searchDrivers(drivers, { query = '', year = '', team = '' } = {}) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return (drivers ?? []).filter(driver => {
    const seasons = driver.seasons ?? [];
    const matching = seasons.filter(s => (!year || String(s.year) === String(year)) && (!team || s.teamName === team));
    if ((year || team) && !matching.length) return false;
    if (!words.length) return true;
    const haystack = plain([driver.fullName, driver.firstName, driver.lastName, driver.acronym, driver.driverKey?.replaceAll('-', ' '),
      ...seasons.flatMap(s => [s.teamName, s.number])].join(' '));
    return words.every(word => haystack.includes(word));
  }).sort((a, b) => (latestSeason(b)?.year ?? 0) - (latestSeason(a)?.year ?? 0)
    || String(a.lastName || a.driverKey).localeCompare(String(b.lastName || b.driverKey), 'fr'));
}
