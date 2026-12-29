/* SPDX-License-Identifier: AGPL-3.0-only */
export const ENTITIES = Object.freeze({
  cpu: 'sensor.server_cpu',
  temperature: 'sensor.server_temperature',
  memory: 'sensor.server_memory',
  memoryUsed: 'sensor.server_memory_used',
  memoryFree: 'sensor.server_memory_free',
  diskTotal: 'sensor.home_assistant_host_disk_total',
  diskUsed: 'sensor.home_assistant_host_disk_used',
  diskFree: 'sensor.home_assistant_host_disk_free',
  rx: 'sensor.server_rx',
  tx: 'sensor.server_tx',
  received: 'sensor.server_received',
  sent: 'sensor.server_sent',
  boot: 'sensor.server_boot',
  backup: 'sensor.backup_last_successful_automatic_backup',
  nextBackup: 'sensor.backup_next_scheduled_automatic_backup',
  backupState: 'sensor.backup_backup_manager_state',
  coreUpdate: 'update.home_assistant_core_update',
  osUpdate: 'update.home_assistant_operating_system_update',
  supervisorUpdate: 'update.home_assistant_supervisor_update',
  coreCpu: 'sensor.home_assistant_core_cpu_percent',
  coreMemory: 'sensor.home_assistant_core_memory_percent',
  supervisorCpu: 'sensor.home_assistant_supervisor_cpu_percent',
  supervisorMemory: 'sensor.home_assistant_supervisor_memory_percent',
});

// Dashboard proposals, not manufacturer limits or a background monitoring service.
export const DEFAULT_THRESHOLDS = Object.freeze({
  temperature: { warning: 70, critical: 85, warningSeconds: 60, criticalSeconds: 30 },
  cpu: { warning: 80, critical: 95, warningSeconds: 300, criticalSeconds: 300 },
  memory: { warning: 85, critical: 95, warningSeconds: 300, criticalSeconds: 300 },
  diskFree: { warning: 15, critical: 5, warningSeconds: 0, criticalSeconds: 0, low: true },
  backupAge: { warning: 36, critical: 72, warningSeconds: 0, criticalSeconds: 0 },
});

export function thresholds(overrides = {}) {
  const result = {};
  for (const [key, defaults] of Object.entries(DEFAULT_THRESHOLDS)) {
    const r = { ...defaults, ...overrides[key], low: Boolean(defaults.low) };
    for (const field of ['warning', 'critical', 'warningSeconds', 'criticalSeconds']) {
      if (!Number.isFinite(r[field]) || r[field] < 0) throw new Error(`Seuil invalide : ${key}.${field}`);
    }
    if (r.low ? r.warning <= r.critical : r.warning >= r.critical) throw new Error(`Ordre des seuils invalide : ${key}`);
    result[key] = r;
  }
  return result;
}

export function numeric(entity) {
  const raw = entity?.state;
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

const BYTE_UNITS = { B: 1, kB: 1e3, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4 };
export function bytes(entity) {
  const n = numeric(entity), factor = BYTE_UNITS[entity?.attributes?.unit_of_measurement];
  return n === null || !factor || n < 0 ? null : n * factor;
}
export function temperature(entity) {
  const n = numeric(entity), unit = entity?.attributes?.unit_of_measurement;
  if (n === null) return null;
  return unit === '°C' ? n : unit === '°F' ? (n - 32) / 1.8 : null;
}
export function percent(entity) {
  const n = numeric(entity);
  return n !== null && n >= 0 && n <= 100 && entity?.attributes?.unit_of_measurement === '%' ? n : null;
}
export function rate(entity) {
  const n = numeric(entity), unit = entity?.attributes?.unit_of_measurement;
  const factors = { 'B/s': 1e-6, 'kB/s': 1e-3, 'MB/s': 1, 'GB/s': 1000, 'KiB/s': 1024 / 1e6, 'MiB/s': 1024 ** 2 / 1e6, 'Mbit/s': 0.125, 'Mbps': 0.125 };
  return n !== null && n >= 0 && factors[unit] !== undefined ? n * factors[unit] : null;
}
export const number = (value, digits = 1) => value === null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits }).format(value);
export const amount = (value, divisor = 1e9, unit = 'Go') => value === null ? 'Non disponible' : `${number(value / divisor)} ${unit}`;
export function date(value) {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(ms) : 'Non disponible';
}
export function elapsed(value, now = Date.now()) {
  const ms = Date.parse(value), hours = (now - ms) / 36e5;
  if (!Number.isFinite(hours) || hours < 0) return 'Non disponible';
  return hours >= 24 ? `${Math.floor(hours / 24)} j ${Math.floor(hours % 24)} h` : `${Math.floor(hours)} h ${Math.floor(hours % 1 * 60)} min`;
}

export class HealthTracker {
  constructor() { this.since = new Map(); }
  reset() { this.since.clear(); }
  observe(key, value, rule, now) {
    if (value === null || !Number.isFinite(value)) {
      this.since.delete(`${key}:warning`); this.since.delete(`${key}:critical`);
      return { level: 'unknown', message: 'Donnée indisponible', key };
    }
    const reached = (limit) => rule.low ? value <= limit : value >= limit;
    let active = 'normal', pending = false;
    for (const level of ['warning', 'critical']) {
      const id = `${key}:${level}`;
      if (!reached(rule[level])) { this.since.delete(id); continue; }
      if (!this.since.has(id)) this.since.set(id, now);
      if (now - this.since.get(id) >= rule[`${level}Seconds`] * 1000) active = level;
      else pending = true;
    }
    return { level: active === 'normal' && pending ? 'pending' : active, key,
      message: active === 'critical' ? 'Critique' : active === 'warning' ? 'Attention' : pending ? 'Confirmation en cours' : 'Normal' };
  }
}

const priority = { normal: 0, info: 1, pending: 2, unknown: 3, warning: 4, critical: 5 };
export function worst(items) { return items.reduce((a, b) => priority[b.level] > priority[a.level] ? b : a, { level: 'normal', message: 'Normal' }); }

export function viewModel(states, tracker, options = {}) {
  const now = options.now ?? Date.now(), ids = { ...ENTITIES, ...options.entities };
  const limits = thresholds(options.thresholds), connected = options.connected !== false;
  if (!connected) tracker.reset();
  const e = (key) => connected ? states[ids[key]] : undefined;
  const values = {
    cpu: percent(e('cpu')), temperature: temperature(e('temperature')), memory: percent(e('memory')),
    memoryUsed: bytes(e('memoryUsed')), memoryFree: bytes(e('memoryFree')),
    diskTotal: bytes(e('diskTotal')), diskUsed: bytes(e('diskUsed')), diskFree: bytes(e('diskFree')),
    rx: rate(e('rx')), tx: rate(e('tx')), received: bytes(e('received')), sent: bytes(e('sent')),
  };
  const metric = (key, value = values[key]) => tracker.observe(key, value, limits[key], now);
  const cpuItems = [metric('temperature'), metric('cpu')];
  cpuItems[0].reason = 'Température CPU'; cpuItems[1].reason = 'Charge CPU';
  const ramItems = [metric('memory')];
  if (values.memoryFree === null || values.memoryUsed === null) ramItems.push({ level: 'unknown', message: 'Mesure RAM manquante' });
  const diskItems = [metric('diskFree', values.diskFree === null ? null : values.diskFree / 1e9)];
  if (values.diskTotal === null || values.diskUsed === null) diskItems.push({ level: 'unknown', message: 'Mesure disque manquante' });
  const networkItems = [{ level: values.rx === null || values.tx === null ? 'unknown' : 'normal', message: values.rx === null || values.tx === null ? 'Débits indisponibles' : 'Débits reçus' }];
  if(values.received===null||values.sent===null) networkItems.push({level:'unknown',message:'Volume réseau indisponible'});
  const updates = ['coreUpdate', 'osUpdate', 'supervisorUpdate'].map(key => {
    const entry = e(key), known = ['on', 'off'].includes(entry?.state);
    return { key, name: { coreUpdate: 'Core', osUpdate: 'OS', supervisorUpdate: 'Supervisor' }[key],
      installed: entry?.attributes?.installed_version ?? 'Non disponible', latest: entry?.attributes?.latest_version,
      level: !known ? 'unknown' : entry.state === 'on' ? 'info' : 'normal',
      message: !known ? 'État inconnu' : entry.state === 'on' ? 'Mise à jour disponible' : 'À jour' };
  });
  const backupDate = Date.parse(e('backup')?.state), age = (now - backupDate) / 36e5;
  const backup = metric('backupAge', Number.isFinite(age) && age >= 0 ? age : null);
  backup.reason = 'Ancienneté de la dernière sauvegarde réussie';
  const systemItems = [...updates, backup];
  if(!Number.isFinite(Date.parse(e('boot')?.state))) systemItems.push({level:'unknown',message:'Dernier démarrage indisponible'});
  if (!['idle', 'create_backup', 'receive_backup', 'restore_backup', 'blocked'].includes(e('backupState')?.state)) systemItems.push({ level: 'unknown', message: 'Gestionnaire de sauvegarde indisponible' });
  if (e('backupState')?.state === 'blocked') systemItems.push({ level: 'warning', message: 'Sauvegardes bloquées' });
  return { values, connected, ids, updates, backup, now, limits,
    boot: e('boot')?.state, backupDate: e('backup')?.state, nextBackup: e('nextBackup')?.state,
    backupState: e('backupState')?.state,
    services: ['coreCpu', 'coreMemory', 'supervisorCpu', 'supervisorMemory'].map(k => percent(e(k))),
    items: { cpu: cpuItems, ram: ramItems, storage: diskItems, network: networkItems, system: systemItems },
    health: { cpu: worst(cpuItems), ram: worst(ramItems), storage: worst(diskItems), network: worst(networkItems), system: worst(systemItems) },
  };
}

// Keep null intervals as gaps: never connect a chart across missing recordings.
export function chartSegments(points, start, end, min = 0, max = 100) {
  const segments = []; let current = [];
  const flush = () => { if (current.length) segments.push(current); current = []; };
  for (const p of points) {
    if (!Number.isFinite(p.value) || !Number.isFinite(p.time)) { flush(); continue; }
    if (p.time < start || p.time > end) continue;
    current.push([48 + (p.time - start) / (end - start) * 504, 146 - (p.value - min) / (max - min || 1) * 122]);
  }
  flush(); return segments;
}
