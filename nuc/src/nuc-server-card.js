/* SPDX-License-Identifier: AGPL-3.0-only */
import { icon } from '../../shared/icons.js';
import { renderChartSvg, metricTile } from '../../shared/components.js';
import { ENTITIES, thresholds, HealthTracker, viewModel, number, amount, date, elapsed, chartSegments } from './model.js';
import { styles } from './styles.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels = { cpu: 'CPU', ram: 'RAM', storage: 'Stockage', network: 'Réseau', system: 'Système' };
const titles = { cpu: 'Processeur', ram: 'Mémoire vive', storage: 'Stockage', network: 'Réseau', system: 'Système' };
const metrics = { cpu: ['temperature', 'cpu'], ram: ['memory'], storage: ['diskFree'], network: ['rx', 'tx'], system: [] };
const metricLabels = { temperature: 'Température CPU', cpu: 'Charge CPU', memory: 'Utilisation RAM', diskFree: 'Espace disque libre', rx: 'Débit reçu', tx: 'Débit envoyé' };
const metricUnit = { temperature: '°C', cpu: '%', memory: '%', diskFree: 'GB', rx: 'MB/s', tx: 'MB/s' };

export class NucServerCard extends HTMLElement {
  constructor() {
    super(); this.attachShadow({ mode: 'open' }); this.selected = 'system'; this.period = 24;
    this.tracker = new HealthTracker(); this.historyCache = new Map(); this.historyLoading = new Set();
    this.shadowRoot.addEventListener('click', event => {
      const target = event.target.closest('button');
      if (target?.dataset.select) { this.selected = target.dataset.select; this.render(); this.loadHistory(); }
      if (target?.dataset.period) { this.period = Number(target.dataset.period); this.render(); this.loadHistory(); }
    });
  }
  setConfig(config) {
    thresholds(config.thresholds);
    this.config = { title: 'Serveur Home Assistant', ...config };
    this.tracker.reset(); this.historyCache.clear();
    const url = new URL(config.image ?? './assets/nuc-exploded-transparent-v1.png', import.meta.url);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL du visuel invalide');
    this.logoUrl = new URL(config.logo ?? './assets/logoHA.png', import.meta.url).href;
    this.imageUrl = url.href; this.selected = 'system'; this.render();
  }
  set hass(value) {
    const previous=this._hass; this._hass=value;
    const ids=Object.values({...ENTITIES,...this.config?.entities});
    if (!previous || previous.connection?.connected!==value?.connection?.connected || ids.some(id=>previous.states?.[id]!==value?.states?.[id])) {
      this.render(); this.loadHistory();
    }
  }
  get hass() { return this._hass; }
  getCardSize() { return 16; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 12 }; }
  static getStubConfig() { return { type: 'custom:nuc-server-card' }; }
  connectedCallback() {
    this.timer = setInterval(() => { this.render(); this.loadHistory(); }, 15000);
    this.render(); this.loadHistory();
  }
  disconnectedCallback() { clearInterval(this.timer); this.tracker.reset(); }
  model() {
    return viewModel(this._hass?.states ?? {}, this.tracker, { entities: this.config?.entities,
      thresholds: this.config?.thresholds, connected: Boolean(this._hass) && this._hass?.connection?.connected !== false });
  }
  render() {
    if (!this.config) return;
    const active = this.shadowRoot.activeElement;
    const focus = active?.dataset.select ? `[data-select="${active.dataset.select}"]` : active?.dataset.period ? `[data-period="${active.dataset.period}"]` : null;
    const m = this.model();
    if (!this.shadowRoot.querySelector('.card')) this.shadowRoot.innerHTML = `<style>${styles}</style><section class="card" aria-label="Diagnostic du serveur Home Assistant"><div class="dashboard-content"><header class="heading"><div class="brand"><img class="brand-logo" src="${escape(this.logoUrl)}" alt="Home Assistant"></div><div><h1></h1><p class="subtitle">Serveur</p></div></header><div class="layout"><div class="hero"><img class="hardware" alt="Illustration de référence : serveur NUC"><div class="hotspots"></div></div><section class="details" aria-label="Fiche détaillée"></section></div></div><nav class="dock" aria-label="Composants et états"></nav></section>`;
    this.shadowRoot.querySelector('h1').textContent = this.config.title;
    const img = this.shadowRoot.querySelector('.hardware'); if (img.src !== this.imageUrl) img.src = this.imageUrl;
    const value = {
      cpu: `${number(m.values.temperature)} °C · ${number(m.values.cpu)} %`, ram: `${number(m.values.memory)} %`,
      storage: m.values.diskFree === null ? 'Non disponible' : `${amount(m.values.diskFree)} libres`,
      network: m.values.rx === null ? 'Non disponible' : `${number(m.values.rx, 3)} Mo/s`,
      system: m.updates.some(u => u.level === 'info') ? 'Mise à jour disponible' : m.health.system.level === 'normal' ? 'Versions à jour' : 'À consulter',
    };
    this.shadowRoot.querySelector('.dock').innerHTML = Object.keys(labels).map(id => {
      const h = m.health[id], informational = h.level === 'info' || h.level === 'unknown' || h.level === 'pending';
      const badge = ['critical','warning'].includes(h.level) ? 'alert' : informational ? 'info' : null;
      const stateLabel = h.level === 'normal' ? 'Normal' : h.level === 'info' ? 'Information' : h.message;
      return `<button type="button" class="component status-${h.level}" data-select="${id}" aria-pressed="${this.selected === id}" aria-label="${escape(`${labels[id]} : ${stateLabel} ; ${value[id]}`)}"><span class="large-icon">${icon(id)}</span><span class="component-copy"><h3>${labels[id]}</h3><span class="component-value">${badge ? icon(badge) : ''}${escape(value[id])}</span><span class="component-state">${escape(stateLabel)}</span></span></button>`;
    }).join('');
    const spots = [ ['cpu',49,59], ['ram',77,55], ['storage',73,70], ['network',30,64] ];
    this.shadowRoot.querySelector('.hotspots').innerHTML = spots.map(([id,x,y]) => `<button type="button" class="hotspot status-${m.health[id].level}" data-select="${id}" style="left:${x}%;top:${y}%" aria-label="Afficher ${labels[id]}" aria-pressed="${this.selected === id}"><span class="caption"><b>${labels[id]}</b>${escape(value[id])}</span></button>`).join('');
    this.shadowRoot.querySelector('.details').innerHTML = this.detail(m);
    if (focus && this.shadowRoot.activeElement !== active) this.shadowRoot.querySelector(focus)?.focus({ preventScroll: true });
  }
  notices(m) {
    const items = m.items[this.selected].filter(h => h.level !== 'normal');
    if (!m.connected) return this.notice('unknown', 'Connexion indisponible', 'Les valeurs actuelles ne peuvent pas être confirmées.');
    return items.map(h => this.notice(h.level, `${h.reason ?? h.name ?? ''} ${h.message}`.trim(), h.level === 'pending' ? 'Dépassement observé. Confirmation après la durée proposée, tant que la carte reste ouverte.' : h.level === 'unknown' ? 'Consulter la disponibilité du capteur dans HA.' : h.key === 'temperature' ? 'Examiner le refroidissement et la ventilation du serveur.' : h.key === 'cpu' ? 'Examiner les tâches en cours et les consommations des services.' : h.key === 'diskFree' ? 'Examiner les sauvegardes et données stockées avant toute suppression.' : h.key === 'backupAge' ? 'Vérifier la politique et le résultat des sauvegardes.' : h.level === 'info' ? 'Consulter les versions dans Home Assistant.' : 'Examiner le détail de la mesure dans Home Assistant.')).join('');
  }
  notice(level, title, text) { return `<div class="notice status-${level}">${icon(['critical','warning'].includes(level) ? 'alert' : 'info')}<div><strong>${escape(title)}</strong><p>${escape(text)}</p></div></div>`; }
  tile(label, value, big = false) { return metricTile(label,value,big); }
  detail(m) {
    const id = this.selected, v = m.values;
    const subtitles = { cpu: 'Processeur du serveur', ram: 'Mémoire du serveur', storage: 'Stockage du serveur', network: 'Interface réseau configurée', system: 'Home Assistant' };
    let html = `<h2>${titles[id]}</h2><p class="detail-subtitle">${subtitles[id]}</p>${this.notices(m)}`;
    if (id === 'cpu') html += `<div class="metrics">${this.tile('Température', v.temperature === null ? 'Non disponible' : number(v.temperature) + ' °C',true)}${this.tile('Charge globale',v.cpu === null ? 'Non disponible' : number(v.cpu) + ' %',true)}</div><div class="facts"><p>Fréquence <strong>non renseignée</strong></p><p>Caractéristiques matérielles non renseignées</p></div>`;
    if (id === 'ram') html += `<div class="metrics">${this.tile('Occupation',v.memory === null ? 'Non disponible' : number(v.memory) + ' %',true)}${this.tile('Disponible',amount(v.memoryFree,1024**3,'Gio'),true)}${this.tile('Utilisée',amount(v.memoryUsed,1024**3,'Gio'))}${this.tile('Emplacements occupés','Non renseigné')}</div><p class="muted">Les caractéristiques des barrettes ne sont pas renseignées. Température RAM non disponible.</p>`;
    if (id === 'storage') html += `<div class="metrics">${this.tile('Espace libre',amount(v.diskFree),true)}${this.tile('Espace utilisé',amount(v.diskUsed))}${this.tile('Total exposé par HA',amount(v.diskTotal))}${this.tile('Capacité physique','Non renseignée')}</div><p class="muted">Le total exposé et l’espace réservé peuvent différer ; utilisé + libre ne vaut pas nécessairement total. Température, SMART et IOPS non disponibles.</p>`;
    if (id === 'network') html += `<div class="metrics">${this.tile('Débit reçu',v.rx === null ? 'Non disponible' : number(v.rx,3) + ' Mo/s',true)}${this.tile('Débit envoyé',v.tx === null ? 'Non disponible' : number(v.tx,3) + ' Mo/s',true)}${this.tile('Volume reçu',amount(v.received,1024**3,'Gio'))}${this.tile('Volume envoyé',amount(v.sent,1024**3,'Gio'))}</div><p class="muted">Volumes cumulés, susceptibles de se réinitialiser ; ce ne sont pas des totaux journaliers. La vitesse de lien négociée n’est pas mesurée.</p>`;
    if (id === 'system') html += `<div class="versions">${m.updates.map(u=>`<div class="version">${icon('system')}<span>${u.name}<small>${escape(u.message)}</small></span><span class="value">${escape(u.installed)}</span><span class="badge-icon status-${u.level}">${icon(u.level === 'normal' ? 'check' : 'info')}</span></div>`).join('')}</div><div class="tile"><span class="tile-label">Dernier démarrage · ${escape(elapsed(m.boot,m.now))}</span><strong>${escape(date(m.boot))}</strong></div><h3 class="section-title">Sauvegarde automatique</h3><div class="facts"><p>Dernière réussite : <strong>${escape(date(m.backupDate))}</strong></p><p>Prochaine prévue : <strong>${escape(date(m.nextBackup))}</strong></p><p>Gestionnaire : <strong>${escape(({idle:'Au repos',create_backup:'Sauvegarde en cours',receive_backup:'Réception en cours',restore_backup:'Restauration en cours',blocked:'Bloqué'})[m.backupState] ?? 'Non disponible')}</strong></p></div><h3 class="section-title">Ressources des services</h3><div class="service-row"><strong>Core</strong><span>CPU ${number(m.services[0],2)} % · RAM ${number(m.services[1])} %</span></div><div class="service-row"><strong>Supervisor</strong><span>CPU ${number(m.services[2],2)} % · RAM ${number(m.services[3])} %</span></div><p class="muted">Les anomalies CPU, RAM et stockage restent visibles dans le bandeau. Une synthèse favorable porte seulement sur les mesures suivies.</p>`;
    if (metrics[id].length) html += this.charts(m);
    return html;
  }
  historyKey() { return `${this.selected}:${this.period}`; }
  async loadHistory() {
    if (!this.config || !this._hass?.callWS || !this.isConnected || this._hass.connection?.connected === false || !metrics[this.selected].length) return;
    const key = this.historyKey(), cached = this.historyCache.get(key);
    if (this.historyLoading.has(key) || cached && Date.now() - cached.fetched < 300000) return;
    this.historyLoading.add(key);
    const now = Date.now(), period = this.period, names = metrics[this.selected], ids = { ...ENTITIES, ...this.config.entities };
    try {
      const data = await this._hass.callWS({ type:'recorder/statistics_during_period', start_time:new Date(now-period*36e5).toISOString(), end_time:new Date(now).toISOString(), statistic_ids:names.map(n=>ids[n]), period:period===24?'5minute':'hour', types:['mean'], units:{temperature:'°C',data_rate:'MB/s',information:'GB'} });
      this.historyCache.set(key,{data,now,fetched:Date.now()});
    } catch { this.historyCache.set(key,{error:true,now,fetched:Date.now()}); }
    finally { this.historyLoading.delete(key); if (this.isConnected && this.historyKey() === key) this.render(); }
  }
  charts(m) {
    const entry = this.historyCache.get(this.historyKey());
    return metrics[this.selected].map((name,index) => {
      const buttons = index === 0 ? `<div class="periods" aria-label="Période de l’historique">${[24,168].map(p=>`<button type="button" data-period="${p}" aria-pressed="${this.period===p}">${p===24?'24 h':'7 j'}</button>`).join('')}</div>` : '';
      let html = `<div class="chart-top"><h3>${metricLabels[name]}</h3>${buttons}</div>`;
      if (!entry || entry.error) return html+`<div class="chart-empty">${entry?.error?'Historique indisponible ou accès refusé.':'Chargement de l’historique…'}</div>`;
      const raw = entry.data[m.ids[name]] ?? [];
      const points = []; let previous;
      for (const record of raw) {
        const time = typeof record.start === 'number' ? record.start : Date.parse(record.start);
        if (previous !== undefined && time-previous > (this.period===24?300000:3600000)*1.6) points.push({time:previous+1,value:null});
        const value = record.mean;
        points.push({time,value:typeof value==='number' && Number.isFinite(value)?value:null}); previous=time;
      }
      const numbers = points.map(p=>p.value).filter(n=>Number.isFinite(n));
      if (!numbers.length) return html+'<div class="chart-empty">Aucune donnée enregistrée sur cette période.</div>';
      const max = ['cpu','memory'].includes(name)?100:Math.max(...numbers)*1.15 || 1;
      const start=entry.now-this.period*36e5, segments=chartSegments(points,start,entry.now,0,max);
      html += renderChartSvg({label:metricLabels[name],segments,max,formatTick:v=>number(v,1),startLabel:this.period===24?'−24 h':'−7 j',endLabel:'Maintenant · '+metricUnit[name]}) + `<p class="history-note">Moyennes ${this.period===24?'sur 5 minutes':'horaires'} · ${numbers.length} relevés disponibles · les interruptions restent visibles</p>`;
      return html;
    }).join('');
  }
}
if (!customElements.get('nuc-server-card')) customElements.define('nuc-server-card',NucServerCard);
window.customCards = window.customCards || [];
if (!window.customCards.some(card=>card.type==='nuc-server-card')) window.customCards.push({type:'nuc-server-card',name:'Serveur NUC',description:'Diagnostic du serveur en vue éclatée, en lecture seule',preview:true});
