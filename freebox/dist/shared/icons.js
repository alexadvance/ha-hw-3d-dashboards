/* SPDX-License-Identifier: AGPL-3.0-only */
import { escape } from './components.js';
const paths = {
  nas: '<rect x="4" y="2" width="16" height="20" rx="2"/><rect x="7" y="6" width="4" height="10" rx=".7"/><rect x="13" y="6" width="4" height="10" rx=".7"/><path d="M8 9h2m4 0h2M8 13h2m4 0h2"/><circle cx="8" cy="19" r=".5"/><circle cx="12" cy="19" r=".5"/><path d="M16 18v2"/>',
  internet: '<path d="M8 3v18m-4-4 4 4 4-4M16 21V3m-4 4 4-4 4 4"/>',
  thermal: '<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z"/><path d="M12 8v9"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10C3 9 5 1 10 3c3 1 3 4 2 7Zm2 2c1-9 9-7 7-2-1 3-4 3-7 2Zm-2 2c9 1 7 9 2 7-3-1-3-4-2-7Zm-2-2c-1 9-9 7-7 2 1-3 4-3 7-2Z"/>',
  ethernet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v5m3-5v5m4-5v5m3-5v5M9 19v-4h6v4"/>',
  wifi: '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>',
  ram: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 10v4m5-4v4m5-4v4M7 18v3m5-3v3m5-3v3"/>',
  storage: '<path d="M5 3h14l3 15v3H2v-3L5 3Z"/><path d="M3 16h18M7 7h3m4 0h3"/><circle cx="17" cy="19" r=".6"/>',
  network: '<circle cx="12" cy="4" r="3"/><circle cx="4" cy="19" r="3"/><circle cx="20" cy="19" r="3"/><path d="m10.5 6.5-5 10m8-10 5 10M7 19h10"/>',
  system: '<path d="m12 2 10 5-10 5L2 7l10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',
  home: '<path d="m3 11 9-8 9 8M6 9v12h12V9M10 21v-7h4v7"/>',
  alert: '<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3v1"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v7m0-12v1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
export const icon = (id, label = '') => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${escape(label)}"` : 'aria-hidden="true"'}>${paths[id] ?? paths.info}</svg>`;
