import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import MetricCard from '../components/MetricCard';
import RiskChart from '../components/RiskChart';
import AlertsPanel from '../components/AlertsPanel';
import ParcelTable from '../components/ParcelTable';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const canEdit = user?.role === 'admin' || user?.role === 'officer';
  const isAdmin = user?.role === 'admin';

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const alertPath = activeFilter === 'All' ? '/alerts' : `/alerts?status=${encodeURIComponent(activeFilter)}`;
      const requests = [
        api.get('/dashboard/summary'),
        api.get(alertPath),
        api.get('/parcels')
      ];

      if (isAdmin) {
        requests.push(api.get('/audit-logs'));
      }

      const [summaryRes, alertsRes, parcelsRes, auditRes] = await Promise.all(requests);
      setSummary(summaryRes.data);
      setAlerts(alertsRes.data);
      setParcels(parcelsRes.data);
      setAuditLogs(auditRes?.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeFilter, isAdmin]);

  const riskCounts = useMemo(() => {
    const counts = { safe: 0, watch: 0, critical: 0 };
    parcels.forEach((parcel) => {
      counts[parcel.status] += 1;
    });
    return counts;
  }, [parcels]);

  const updateAlert = async (id, action) => {
    if (!canEdit) return;
    setError('');
    try {
      await api.post(`/alerts/${id}/${action}`);
      setMessage(`Alert ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || `Unable to ${action} alert`);
    }
  };

  if (loading) {
    return <div className="loading">Loading intelligence dashboard...</div>;
  }

  return (
    <div className="dashboard-shell">
      <TopBar />

      {message ? <div className="toast">{message}</div> : null}
      {error ? <div className="error">{error}</div> : null}

      <section className="metrics-grid">
        <MetricCard title="Total Parcels" value={summary.totalParcels} tone="blue" />
        <MetricCard title="Encroached Parcels" value={summary.encroachedParcels} tone="red" />
        <MetricCard title="High-Risk Zones" value={summary.highRiskZones} tone="amber" />
        <MetricCard title="Open Alerts" value={summary.openAlerts} tone="slate" />
      </section>

      <section className="panel-grid">
        <div className="panel wide">
          <h3>Risk Heat Distribution</h3>
          <RiskChart riskCounts={riskCounts} />
        </div>

        <div className="panel">
          <h3>Status Indicator</h3>
          <div className="status-legend">
            <span className="badge safe">Green - Safe</span>
            <span className="badge watch">Yellow - Watch</span>
            <span className="badge critical">Red - Critical</span>
          </div>
          <p className="muted">Parcel statuses are updated from change-analysis input and auto-prioritized by risk score.</p>
        </div>
      </section>

      <section className="panel-grid">
        <div className="panel wide">
          <h3>Parcel-Wise Status</h3>
          <ParcelTable parcels={parcels} />
        </div>

        <div className="panel">
          <h3>Latest Alerts</h3>
          <AlertsPanel
            alerts={alerts}
            canEdit={canEdit}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            onAcknowledge={(id) => updateAlert(id, 'acknowledge')}
            onResolve={(id) => updateAlert(id, 'resolve')}
          />
        </div>
      </section>

      <section className="panel">
        <h3>Security Workflow</h3>
        <p className="muted">
          Logged in as <strong>{user?.name}</strong> ({user?.role}). Permissions: {canEdit ? 'edit alerts + view records' : 'read only'}.
          {isAdmin ? ' Admin can review immutable audit logs in backend endpoint /audit-logs.' : ''}
        </p>
      </section>

      {isAdmin ? (
        <section className="panel">
          <h3>Recent Audit Logs (Admin)</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Target</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.slice(0, 8).map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.timestamp).toLocaleString()}</td>
                    <td>{log.actor}</td>
                    <td>{log.role}</td>
                    <td>{log.action}</td>
                    <td>{log.targetId ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
