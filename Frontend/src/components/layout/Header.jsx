import { LogOut, Menu, X } from 'lucide-react';
import { Brand } from './Brand.jsx';

/**
 * En-tête : marque, onglets, compte et menu mobile.
 * @param {[string, string][]} menu paires [identifiant, libellé]
 */
export function Header({ menu, tab, onNavigate, profile, onLogout, mobileOpen, onToggleMobile }) {
  return <header className="header"><Brand/>
    <nav className={mobileOpen ? 'nav open' : 'nav'}>{menu.map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => onNavigate(id)}>{label}</button>)}</nav>
    <div className="header-right"><button className="signin" aria-label="Se déconnecter" onClick={onLogout}><span>{profile.name || profile.email}</span><LogOut size={16}/></button> <button className="mobile-btn" aria-label="Menu" onClick={onToggleMobile}>{mobileOpen ? <X/> : <Menu/>}</button></div>
  </header>;
}

export function Footer() {
  return <footer><b>FT<span>.</span></b><span>FORMULATRACK</span><span>DONNÉES / OPENF1</span></footer>;
}
