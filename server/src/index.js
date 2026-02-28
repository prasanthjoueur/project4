import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { allowRoles, authRequired, signToken } from './middleware/auth.js';
import {
  appendAlert,
  appendAuditLog,
  getAlerts,
  getAuditLogs,
  getParcels,
  getUsers,
  setAlerts
} from './data/store.js';

const app = express();
const PORT = 4000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

app.use(cors());
app.use(express.json());

function getSummary() {
  const parcels = getParcels();
  const alerts = getAlerts();
  const totalParcels = parcels.length;
  const encroachedParcels = parcels.filter((parcel) => parcel.encroached).length;
  const highRiskZones = new Set(parcels.filter((parcel) => parcel.status === 'critical').map((parcel) => parcel.zone)).size;
  const openAlerts = alerts.filter((alert) => alert.status !== 'Resolved').length;

  return { totalParcels, encroachedParcels, highRiskZones, openAlerts };
}

function getLastAuditHash() {
  const logs = getAuditLogs();
  if (logs.length === 0) {
    return 'GENESIS';
  }

  return logs[logs.length - 1].hash;
}

function computeAuditHash(entry) {
  const input = [
    entry.id,
    entry.actor,
    entry.role,
    entry.action,
    entry.targetId ?? '',
    entry.details ?? '',
    entry.timestamp,
    entry.prevHash
  ].join('|');

  return crypto.createHash('sha256').update(input).digest('hex');
}

function addAuditLog(actor, role, action, targetId, details) {
  const logs = getAuditLogs();
  const entry = {
    id: logs.length + 1,
    actor,
    role,
    action,
    targetId,
    details,
    timestamp: new Date().toISOString(),
    prevHash: getLastAuditHash()
  };

  entry.hash = computeAuditHash(entry);
  appendAuditLog(entry);
}

function normalizeAlertPriority(priority) {
  const values = ['Low', 'Medium', 'High'];
  if (!priority || !values.includes(priority)) {
    return 'Medium';
  }

  return priority;
}

function findAlertById(id) {
  return getAlerts().find((alert) => alert.id === id);
}

function sortByDateDesc(items, dateKey) {
  return [...items].sort((a, b) => new Date(b[dateKey]) - new Date(a[dateKey]));
}

function verifyAuditIntegrity() {
  const logs = getAuditLogs();

  if (logs.length === 0) {
    return { valid: true, checkedEntries: 0 };
  }

  for (let i = 0; i < logs.length; i += 1) {
    const entry = logs[i];
    const expectedPrevHash = i === 0 ? 'GENESIS' : logs[i - 1].hash;

    if (entry.prevHash !== expectedPrevHash) {
      return { valid: false, checkedEntries: i + 1, error: `Broken chain at log ${entry.id}` };
    }

    if (computeAuditHash(entry) !== entry.hash) {
      return { valid: false, checkedEntries: i + 1, error: `Hash mismatch at log ${entry.id}` };
    }
  }

  return { valid: true, checkedEntries: logs.length };
}

function bootstrapAuditChain() {
  const logs = getAuditLogs();

  for (let i = 0; i < logs.length; i += 1) {
    const entry = logs[i];
    entry.prevHash = i === 0 ? 'GENESIS' : logs[i - 1].hash;
    entry.hash = computeAuditHash(entry);
  }
}

bootstrapAuditChain();

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  const found = getUsers().find((user) => user.username === username && user.password === password);

  if (!found) {
    addAuditLog(username || 'unknown', 'anonymous', 'LOGIN_FAILED', null, 'Invalid credentials');
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = signToken({ id: found.id, role: found.role, name: found.name });
  addAuditLog(found.name, found.role, 'LOGIN_SUCCESS', found.id, 'Authenticated user session');

  return res.json({
    token,
    user: {
      id: found.id,
      role: found.role,
      name: found.name
    }
  });
});

app.get('/dashboard/summary', authRequired, (_req, res) => {
  res.json(getSummary());
});

app.get('/parcels', authRequired, (_req, res) => {
  const parcels = getParcels();
  const sorted = [...parcels].sort((a, b) => b.riskScore - a.riskScore);
  res.json(sorted);
});

app.get('/alerts', authRequired, (req, res) => {
  const { status } = req.query;
  const alerts = getAlerts();
  const filtered = status ? alerts.filter((alert) => alert.status === status) : alerts;
  const sorted = sortByDateDesc(filtered, 'createdAt');
  res.json(sorted);
});

app.post('/alerts/:id/acknowledge', authRequired, allowRoles('admin', 'officer'), (req, res) => {
  const id = Number(req.params.id);
  const existing = findAlertById(id);

  if (!existing) {
    return res.status(404).json({ message: 'Alert not found' });
  }

  if (existing.status !== 'New') {
    return res.status(409).json({ message: `Only New alerts can be acknowledged. Current status: ${existing.status}` });
  }

  const alerts = getAlerts();
  const nextAlerts = alerts.map((alert) => {
    if (alert.id === id) {
      return { ...alert, status: 'Acknowledged' };
    }
    return alert;
  });

  setAlerts(nextAlerts);
  addAuditLog(req.user.name, req.user.role, 'ALERT_ACKNOWLEDGED', id, 'Alert transitioned to Acknowledged');

  return res.json({ ok: true, id, status: 'Acknowledged' });
});

app.post('/alerts/:id/resolve', authRequired, allowRoles('admin', 'officer'), (req, res) => {
  const id = Number(req.params.id);
  const existing = findAlertById(id);

  if (!existing) {
    return res.status(404).json({ message: 'Alert not found' });
  }

  if (existing.status !== 'Acknowledged') {
    return res.status(409).json({ message: `Only Acknowledged alerts can be resolved. Current status: ${existing.status}` });
  }

  const alerts = getAlerts();
  const nextAlerts = alerts.map((alert) => {
    if (alert.id === id) {
      return { ...alert, status: 'Resolved' };
    }
    return alert;
  });

  setAlerts(nextAlerts);
  addAuditLog(req.user.name, req.user.role, 'ALERT_RESOLVED', id, 'Alert transitioned to Resolved');

  return res.json({ ok: true, id, status: 'Resolved' });
});

app.post('/alerts', authRequired, allowRoles('admin', 'officer'), (req, res) => {
  const { parcelId, zone, title, message, priority } = req.body;

  if (!title || !message) {
    return res.status(400).json({ message: 'title and message are required' });
  }

  const nextId = Math.max(...getAlerts().map((alert) => alert.id), 1000) + 1;
  const nextAlert = {
    id: nextId,
    parcelId: parcelId || null,
    zone: zone || null,
    title,
    message,
    priority: normalizeAlertPriority(priority),
    status: 'New',
    createdAt: new Date().toISOString()
  };

  appendAlert(nextAlert);
  addAuditLog(req.user.name, req.user.role, 'ALERT_CREATED', nextAlert.id, `Created alert for parcel ${parcelId || 'N/A'}`);

  return res.status(201).json(nextAlert);
});

app.post('/encroachments/events', authRequired, allowRoles('admin', 'officer'), (req, res) => {
  const { parcelId, zone, riskScore, message, overlapDetected, areaLossPercent } = req.body;

  if (!parcelId || !zone || typeof riskScore !== 'number') {
    return res.status(400).json({ message: 'parcelId, zone and numeric riskScore are required' });
  }

  let priority = 'Low';
  if (riskScore >= 75 || overlapDetected === true) {
    priority = 'High';
  } else if (riskScore >= 40 || areaLossPercent >= 2) {
    priority = 'Medium';
  }

  const alert = {
    id: Math.max(...getAlerts().map((item) => item.id), 1000) + 1,
    parcelId,
    zone,
    title: 'Automated Encroachment Detection',
    message: message || `Risk update for ${parcelId} in ${zone}`,
    priority,
    status: 'New',
    createdAt: new Date().toISOString()
  };

  appendAlert(alert);
  addAuditLog(req.user.name, req.user.role, 'ENCROACHMENT_EVENT_INGESTED', alert.id, `Risk score ${riskScore}`);

  return res.status(201).json(alert);
});

app.get('/audit-logs', authRequired, allowRoles('admin'), (req, res) => {
  const { action } = req.query;
  const logs = getAuditLogs();
  const filtered = action ? logs.filter((log) => log.action === action) : logs;
  const sorted = sortByDateDesc(filtered, 'timestamp');
  res.json(sorted);
});

app.get('/audit-logs/integrity', authRequired, allowRoles('admin'), (_req, res) => {
  const report = verifyAuditIntegrity();
  const statusCode = report.valid ? 200 : 409;
  res.status(statusCode).json(report);
});

app.use(express.static(clientDistPath));
app.get('*', (req, res, next) => {
  const isApiPath = req.path.startsWith('/auth')
    || req.path === '/dashboard/summary'
    || req.path.startsWith('/parcels')
    || req.path.startsWith('/alerts')
    || req.path.startsWith('/audit-logs')
    || req.path.startsWith('/encroachments')
    || req.path === '/health';

  if (isApiPath) {
    return next();
  }

  return res.sendFile(path.join(clientDistPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Land Guardian API running on http://localhost:${PORT}`);
});
