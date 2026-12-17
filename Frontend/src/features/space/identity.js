// Validation du nom et du courriel (UpdateUserDto).
export const NAME_MAX = 20; // UpdateUserDto : @MaxLength(20)

/** Nettoie et valide le nom et le courriel avant PATCH /user/me ou PATCH /user/:id. */
export function readIdentity(form) {
  const data = form instanceof FormData ? form : new FormData(form);
  const name = String(data.get('name') ?? '').trim();
  const email = String(data.get('email') ?? '').trim().toLowerCase();
  if (!name) return { error: 'Indique un nom.' };
  if (name.length > NAME_MAX) return { error: 'Le nom est limité à ' + NAME_MAX + ' caractères.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Courriel invalide.' };
  return { values: { name, email } };
}
