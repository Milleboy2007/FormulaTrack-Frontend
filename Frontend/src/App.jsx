import { useAuth } from './auth/auth-context.js';
import { LoginPage } from './auth/LoginPage.jsx';
import { RacePage } from './features/race/RacePage.jsx';

export default function App() {
  const { profile, expired, login, logout } = useAuth();
  if (!profile) return <LoginPage onLogin={login} expired={expired}/>;
  return <RacePage profile={profile} logout={logout}/>;
}
