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
