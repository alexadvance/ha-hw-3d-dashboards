/* SPDX-License-Identifier: AGPL-3.0-only */
import {bindHass,validateBindings} from '../../shared/bindings.js';
import {bindings} from './bindings.js';
import {styles} from '../../shared/theme.js';
import {createDashboard} from './dashboard.js';
import {equipmentStyles} from './equipment-styles.js';
import {renderLayout} from './layout.js';
import {liveData,historyFields,recordedHistory,trackedIds} from './live-model.js';

export class SynologyNasCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.historyCache=new Map();this.historyPending=new Set();}
 setConfig(config){validateBindings(bindings,config);this.historyCache.clear();this.dashboard?.destroy();this.config={title:'NAS Synology',...config};const image=new URL(config.image??'./assets/synology-ds216play-transparent-v2.png',import.meta.url);if(!['http:','https:'].includes(image.protocol))throw Error('URL de visuel invalide');
  this.shadowRoot.innerHTML=`<style>${styles}\n${equipmentStyles}</style>`+renderLayout({image:image.href});this.shadowRoot.querySelector('h1').textContent=this.config.title;
  this._hass=bindHass(this.rawHass,bindings,this.config);this.dashboard=createDashboard(this.shadowRoot,this.model(),{onSelect:()=>queueMicrotask(()=>{this.dashboard?.update(this.model());this.loadHistory();})});this.refresh();
 }
 set hass(value){this.rawHass=value;value=bindHass(value,bindings,this.config);const previous=this._hass;this._hass=value;const ids=new Set([...trackedIds(previous),...trackedIds(value)]);if(!previous||previous.connection?.connected!==value?.connection?.connected||[...ids].some(id=>previous.states?.[id]!==value?.states?.[id]))this.refresh();}get hass(){return this._hass;}
 connectedCallback(){this.timer=setInterval(()=>this.refresh(),30000);this.refresh();}
 disconnectedCallback(){clearInterval(this.timer);}
 getCardSize(){return 16;}getGridOptions(){return {columns:'full',rows:'auto',min_columns:12};}
 static getStubConfig(){return {type:'custom:synology-nas-card'};}
 model(){const history=this.historyCache.get(this.dashboard?.selected)?.value??{statistics:{}};return liveData(this._hass,{history});}
 refresh(){this.dashboard?.update(this.model());if(this.isConnected&&this._hass?.connection?.connected!==false)this.loadHistory();}
 async loadHistory(){const key=this.dashboard?.selected,ids=historyFields[key],cached=this.historyCache.get(key);if(!ids||!this._hass?.callWS||!this.isConnected||this._hass.connection?.connected===false||this.historyPending.has(key)||cached&&Date.now()-cached.fetched<300000)return;
  this.historyPending.add(key);const end=Date.now();let value={statistics:{}};
  try{const result=await this._hass.callWS({type:'recorder/statistics_during_period',start_time:new Date(end-86400000).toISOString(),end_time:new Date(end).toISOString(),statistic_ids:ids,period:'hour',types:['mean'],units:{temperature:'°C',data_rate:'kB/s',information:'TB'}});value=recordedHistory(result,ids,end);}catch{/* Unavailable history remains empty. No replacement measurements. */}
  finally{this.historyCache.set(key,{value,fetched:Date.now()});this.historyPending.delete(key);this.dashboard?.update(this.model());}
 }
}
if(!customElements.get('synology-nas-card'))customElements.define('synology-nas-card',SynologyNasCard);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='synology-nas-card'))window.customCards.push({type:'synology-nas-card',name:'Synology DS216play',description:'Suivi du NAS en vue éclatée',preview:true});
