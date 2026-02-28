export const users = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'District Admin' },
  { id: 2, username: 'officer', password: 'officer123', role: 'officer', name: 'Field Officer' },
  { id: 3, username: 'viewer', password: 'viewer123', role: 'viewer', name: 'Audit Viewer' }
];

export const parcels = [
  { id: 'PRC-001', zone: 'North Block', riskScore: 18, status: 'safe', encroached: false, updatedAt: '2026-02-24T09:15:00Z' },
  { id: 'PRC-002', zone: 'North Block', riskScore: 51, status: 'watch', encroached: false, updatedAt: '2026-02-25T05:20:00Z' },
  { id: 'PRC-003', zone: 'East Belt', riskScore: 87, status: 'critical', encroached: true, updatedAt: '2026-02-25T10:42:00Z' },
  { id: 'PRC-004', zone: 'East Belt', riskScore: 72, status: 'critical', encroached: true, updatedAt: '2026-02-25T13:05:00Z' },
  { id: 'PRC-005', zone: 'River Edge', riskScore: 43, status: 'watch', encroached: false, updatedAt: '2026-02-24T15:04:00Z' },
  { id: 'PRC-006', zone: 'South Sector', riskScore: 12, status: 'safe', encroached: false, updatedAt: '2026-02-23T08:00:00Z' },
  { id: 'PRC-007', zone: 'South Sector', riskScore: 78, status: 'critical', encroached: true, updatedAt: '2026-02-25T11:37:00Z' },
  { id: 'PRC-008', zone: 'West Corridor', riskScore: 29, status: 'safe', encroached: false, updatedAt: '2026-02-24T18:40:00Z' },
  { id: 'PRC-009', zone: 'West Corridor', riskScore: 57, status: 'watch', encroached: true, updatedAt: '2026-02-25T07:45:00Z' },
  { id: 'PRC-010', zone: 'Hill Strip', riskScore: 82, status: 'critical', encroached: true, updatedAt: '2026-02-25T12:20:00Z' }
];

let alerts = [
  {
    id: 1001,
    title: 'Encroachment Pattern Spike',
    message: 'PRC-003 and PRC-004 show boundary change anomalies in East Belt.',
    priority: 'High',
    status: 'New',
    createdAt: '2026-02-25T13:15:00Z'
  },
  {
    id: 1002,
    title: 'Risk Threshold Exceeded',
    message: 'PRC-010 crossed critical threshold (score 82).',
    priority: 'High',
    status: 'Acknowledged',
    createdAt: '2026-02-25T12:30:00Z'
  },
  {
    id: 1003,
    title: 'Watchlist Expansion',
    message: 'Two parcels in West Corridor moved from safe to watch.',
    priority: 'Medium',
    status: 'New',
    createdAt: '2026-02-25T09:20:00Z'
  }
];

const auditLogs = [
  {
    id: 1,
    actor: 'system',
    role: 'system',
    action: 'ALERT_CREATED',
    targetId: 1001,
    timestamp: '2026-02-25T13:15:00Z',
    prevHash: 'GENESIS',
    hash: 'GENESIS-ALERT-1001'
  }
];

export function getUsers() {
  return users;
}

export function getParcels() {
  return parcels;
}

export function getAlerts() {
  return alerts;
}

export function setAlerts(nextAlerts) {
  alerts = nextAlerts;
}

export function appendAlert(nextAlert) {
  alerts = [nextAlert, ...alerts];
  return nextAlert;
}

export function getAuditLogs() {
  return auditLogs;
}

export function appendAuditLog(entry) {
  auditLogs.push(entry);
  return entry;
}
