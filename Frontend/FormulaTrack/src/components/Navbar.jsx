import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        Formula<span>Track</span>
      </Link>

      <nav className="nav-links">
        <NavLink to="/" end>Accueil</NavLink>
        <NavLink to="/dashboard">Dashboard</NavLink>
        {user && <NavLink to="/profil">Profil</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
      </nav>

      <div className="nav-user">
        {user ? (
          <>
            <span className="badge">{user.role}</span>
            <span className="nav-name">{user.name}</span>
            <button className="btn btn-ghost" onClick={handleLogout}>Déconnexion</button>
          </>
        ) : (
          <Link to="/connexion" className="btn">Connexion</Link>
        )}
      </div>
    </header>
  );
}
