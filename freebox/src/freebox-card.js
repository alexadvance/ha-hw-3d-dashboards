/* SPDX-License-Identifier: AGPL-3.0-only */
import {bindHass,validateBindings} from '../../shared/bindings.js';
import {bindings} from './bindings.js';
import {styles} from '../../shared/theme.js';
import {createDashboard} from './dashboard.js';
import {equipmentStyles} from './equipment-styles.js';
import {renderLayout} from './layout.js';
import {liveData,historyFields,recordedHistory} from './live-model.js';
import {fields} from './model.js';

export class FreeboxCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.registry=[];this.registryStatus='loading';this.historyCache=new Map();this.historyPending=new Set();}
 setConfig(config){validateBindings(bindings,config);this.historyCache.clear();this.dashboard?.destroy();this.config={ssid:'Mon Wi-Fi',...config};const image=new URL(config.image??'./assets/freebox-exploded-transparent-v1.png',import.meta.url),logo=new URL(config.logo??'./assets/Free-blanc.png',import.meta.url);if(![image,logo].every(u=>['http:','https:'].includes(u.protocol)))throw Error('URL de visuel invalide');
  this.shadowRoot.innerHTML=`<style>${styles}\n${equipmentStyles}</style>`+renderLayout({image:image.href,logo:logo.href});
  this._hass=bindHass(this.rawHass,bindings,this.config);this.registry=(this.config.tracker_entities??[]).map(entity_id=>({entity_id,platform:'freebox'}));this.registryStatus='ready';this.registryAt=Date.now();
  this.shadowRoot.querySelector('h1').textContent=this.config.title??'Freebox';this.dashboard=createDashboard(this.shadowRoot,this.model(),{onSelect:()=>queueMicrotask(()=>{this.dashboard?.update(this.model());this.loadHistory();})});this.refresh();
 }
 set hass(value){this.rawHass=value;value=bindHass(value,bindings,this.config);const previous=this._hass;this._hass=value;const ids=new Set([...Object.values(fields),'device_tracker.freebox',...this.registry.map(e=>e.entity_id),...[1,2,3].flatMap(n=>[`binary_sensor.freebox_ethernet_${n}_link`,`sensor.freebox_ethernet_${n}_link_speed`])]);if(!previous||!this.registryAt||previous.connection?.connected!==value?.connection?.connected||[...ids].some(id=>previous.states?.[id]!==value?.states?.[id]))this.refresh();}get hass(){return this._hass;}
 connectedCallback(){this.timer=setInterval(()=>this.refresh(),30000);this.refresh();}
 disconnectedCallback(){clearInterval(this.timer);}
 getCardSize(){return 16;}getGridOptions(){return {columns:'full',rows:'auto',min_columns:12};}
 static getStubConfig(){return {type:'custom:freebox-card',ssid:'Mon Wi-Fi'};}
 model(){const history=this.historyCache.get(this.dashboard?.selected)?.value??{statistics:{}};return liveData(this._hass,this.registry,{ssid:this.config?.ssid,history,registryStatus:this.registryStatus});}
 refresh(){this.dashboard?.update(this.model());if(this.isConnected&&this._hass?.connection?.connected!==false){this.loadHistory();}}
 async loadHistory(){const key=this.dashboard?.selected,keys=historyFields[key],cached=this.historyCache.get(key);if(!keys||!this._hass?.callWS||!this.isConnected||this._hass.connection?.connected===false||this.historyPending.has(key)||cached&&Date.now()-cached.fetched<300000)return;
  this.historyPending.add(key);const end=Date.now();let value={statistics:{}};
  try{const result=await this._hass.callWS({type:'recorder/statistics_during_period',start_time:new Date(end-86400000).toISOString(),end_time:new Date(end).toISOString(),statistic_ids:keys.map(k=>fields[k]),period:'hour',types:['mean'],units:{temperature:'°C',data_rate:'kB/s'}});value=recordedHistory(result,keys,end);}catch{/* Missing history is displayed as unavailable; no synthetic points. */}
  finally{this.historyCache.set(key,{value,fetched:Date.now()});this.historyPending.delete(key);this.dashboard?.update(this.model());}
 }
}
if(!customElements.get('freebox-card'))customElements.define('freebox-card',FreeboxCard);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='freebox-card'))window.customCards.push({type:'freebox-card',name:'Freebox Pop S',description:'Suivi Freebox en vue éclatée',preview:true});
