export function raceUrl(src, key) {
  if (!Number.isSafeInteger(key) || key <= 0) return src;
  const url = new URL(src);
  const filter = url.searchParams.get('filter');
  const match = { sessionKey: key };
  url.searchParams.set('filter', JSON.stringify(filter ? {$and:[JSON.parse(filter),match]} : match));
  return url.href;
}
