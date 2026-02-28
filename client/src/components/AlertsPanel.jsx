const STATUS_FILTERS = ['All', 'New', 'Acknowledged', 'Resolved'];

export default function AlertsPanel({ alerts, canEdit, onAcknowledge, onResolve, activeFilter, onFilterChange }) {
  return (
    <>
      <div className="status-legend">
        {STATUS_FILTERS.map((filter) => (
          <button key={filter} className={`badge ${activeFilter === filter ? 'critical' : 'slate'}`} onClick={() => onFilterChange(filter)}>
            {filter}
          </button>
        ))}
      </div>

      <div className="alerts-list">
        {alerts.map((alert) => (
          <article key={alert.id} className="alert-card">
            <div className="alert-head">
              <span className={`badge ${alert.priority.toLowerCase()}`}>{alert.priority}</span>
              <small>{new Date(alert.createdAt).toLocaleString()}</small>
            </div>
            <h4>{alert.title}</h4>
            <p>{alert.message}</p>
            <div className="alert-actions">
              <span className={`badge ${alert.status.toLowerCase()}`}>{alert.status}</span>
              {canEdit && alert.status === 'New' ? (
                <button onClick={() => onAcknowledge(alert.id)}>Acknowledge</button>
              ) : null}
              {canEdit && alert.status === 'Acknowledged' ? (
                <button onClick={() => onResolve(alert.id)}>Resolve</button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
