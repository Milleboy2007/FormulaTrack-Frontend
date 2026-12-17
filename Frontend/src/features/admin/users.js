// Filtrage local de la liste des comptes (administration).
export function filterUsers(users, search) {
  const query = String(search ?? '').trim().toLowerCase();
  if (!query) return users;
  return users.filter(u => String(u.name ?? '').toLowerCase().includes(query) || String(u.email ?? '').toLowerCase().includes(query));
}

/** « 0 pilote », « 1 pilote », « 2 pilotes » (règle française : pluriel à partir de 2). */
export function plural(count, word) {
  const n = Number(count) || 0;
  return n + ' ' + word + (n >= 2 ? 's' : '');
}
