import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SAMPLE_USERS = [
  { role: 'Admin', username: 'admin', password: 'admin123' },
  { role: 'Officer', username: 'officer', password: 'officer123' },
  { role: 'Viewer', username: 'viewer', password: 'viewer123' }
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('officer');
  const [password, setPassword] = useState('officer123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(username, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="pill">Government Land Monitoring</div>
        <h1>Land Guardian Access</h1>
        <p>Secure dashboard for officials, risk alerts, and audit-ready workflows.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter username" />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </label>

          {error ? <div className="error">{error}</div> : null}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Secure Sign In'}
          </button>
        </form>

        <div className="sample-users">
          <h4>Sample credentials</h4>
          {SAMPLE_USERS.map((user) => (
            <code key={user.username}>
              {user.role}: {user.username} / {user.password}
            </code>
          ))}
        </div>
      </div>
    </div>
  );
}
