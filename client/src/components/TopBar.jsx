import { useAuth } from '../context/AuthContext';

export default function TopBar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div>
        <div className="pill">Decision Support Dashboard</div>
        <h2>Land Guardian Control Center</h2>
      </div>

      <div className="topbar-right">
        <div className="user-chip">
          <strong>{user?.name}</strong>
          <span>{user?.role}</span>
        </div>
        <button className="ghost" onClick={logout}>Logout</button>
      </div>
    </header>
  );
}
