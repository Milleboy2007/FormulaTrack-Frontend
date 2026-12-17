import { NAME_MAX } from './identity.js';

/** Champs nom et courriel, partagés par le profil et l'administration. */
export function IdentityFields({ user }) {
  return <div className="pace-controls">
    <label>Nom<input name="name" defaultValue={user.name} maxLength={NAME_MAX} autoComplete="name" required/></label>
    <label>Courriel<input name="email" type="email" defaultValue={user.email} autoComplete="email" required/></label>
  </div>;
}
