/* SPDX-License-Identifier: AGPL-3.0-only */
// Generated from the validated preview layout by scripts/build.mjs.
import {escape} from '../../shared/components.js';
export const renderLayout=({image})=>`<main class="card dashboard-theme nas">
<div class="dashboard-content"><header class="heading"><div class="nas-brand" aria-hidden="true"></div><div><h1>NAS Synology</h1><p class="subtitle">DiskStation DS216play</p></div></header>
<div class="layout"><section class="hero" aria-label="Vue éclatée interactive du Synology DS216play"><img class="hardware" src="${escape(image)}" alt="Vue éclatée du Synology DS216play : boîtier, ventilateur, deux disques WD, carte électronique et connecteurs."><svg class="leaders" viewBox="0 0 1000 640" aria-hidden="true"><path d="M760 100 H700 L610 132 M190 266 H220 L247 281 M760 278 H700 L598 314 M780 392 H710 L600 423 M180 500 H270 L377 505 M180 400 H220 L325 460 M780 518 H705 L675 475"/></svg><div class="hotspots" id="hotspots"></div></section><aside class="details" id="details" aria-live="polite"></aside></div></div>
<nav class="dock" id="dock" aria-label="Composants du NAS"></nav></main>`;
