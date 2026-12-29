/* SPDX-License-Identifier: AGPL-3.0-only */
import {metricTile,renderChartSvg} from '../../shared/components.js';
import {icon} from '../../shared/icons.js';
import {fields,state,number,format,link,series,uptime,health,peripherals} from './model.js';
export function createDashboard(root,initialData,{onSelect=()=>{}}={}){
let data=initialData,selected='internet';
const meta={internet:['↕','Internet','Débits & connexion'],thermal:['◈','Températures','CPU & carte électronique'],fan:['✣','Ventilation','Refroidissement'],network:['⇄','Réseau','Ethernet, Wi-Fi & périphériques'],system:['⌁','Système','Disponibilité & informations']};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const measure=(key,unit)=>format(number(data,key),unit);
const wifi=()=>state(data,'wifi')==='on'?'Activé':state(data,'wifi')==='off'?'Désactivé':'Indisponible';
const connection=()=>({up:'Connectée',down:'Coupée',going_up:'Connexion en cours',going_down:'Déconnexion en cours'}[state(data,'connection')]??'Indisponible');
function tiles(items){return '<div class="metrics">'+items.map(([label,value])=>metricTile(label,value,true)).join('')+'</div>';}
function fact(label,value){return `<div class="fact"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;}
function chart(key,title){
 const points=series(data,key),values=points.filter(p=>Number.isFinite(p.value));
 const heading='<div class="chart-top"><h3>'+esc(title)+'</h3></div>';
 if(!values.length)return heading+'<div class="chart-empty">Aucune donnée historique disponible.</div>';
 const max=Math.max(...values.map(p=>p.value))*1.15||1,start=Date.parse(data.history?.end_time??data.captured_at)-86400000,end=Date.parse(data.history?.end_time??data.captured_at);
 const segments=[];let segment=[];
 for(let i=0;i<points.length;i++){const p=points[i];if(!Number.isFinite(p.value)||(i&&p.time-points[i-1].time>5400000)){if(segment.length)segments.push(segment);segment=[];}if(Number.isFinite(p.value)&&p.time>=start&&p.time<=end)segment.push([48+(p.time-start)/(end-start)*504,146-p.value/max*122]);}
 if(segment.length)segments.push(segment);
 const unit=data.states[fields[key]]?.unit??'';
 return heading+renderChartSvg({label:title+' · moyennes horaires',segments,max,endLabel:unit});
}
function ethernetSummary(){return [1,2,3].some(n=>link(data,n).label==='Indisponible')?'Indisponible':`${[1,2,3].filter(n=>link(data,n).on).length} / 3 connectés`;}
function summary(id){return {internet:connection(),thermal:measure('cpu','°C'),fan:measure('fan','tr/min'),network:data.devicesLoading?'Chargement…':data.devicesError?'Inventaire indisponible':`${peripherals(data).length} périphériques connus`,system:uptime(data)}[id];}
function deviceList(){if(data.devicesLoading)return '<p class="note">Chargement des périphériques…</p>';if(data.devicesError)return '<p class="note">Liste des périphériques indisponible pour cette session.</p>';const devices=peripherals(data),present=devices.filter(d=>d.status==='present').length,disabled=devices.filter(d=>d.status==='disabled').length;
 return `<h3 class="section-title">Périphériques</h3><p class="device-summary">${devices.length} connus · ${present} présent${present>1?'s':''} · ${disabled} suivis désactivés</p><ul class="device-list" tabindex="0" aria-label="Périphériques connus de la Freebox">${devices.map(d=>`<li class="device-row"><span class="device-name">${esc(d.name)}</span><span class="device-status ${d.status}">${d.label}</span></li>`).join('')}</ul>`;
}
function detail(){let body='';if(selected==='internet')body=`<div class="connection-state ${state(data,'connection')==='up'?'good':'muted'}">● Ligne ${connection().toLowerCase()}</div>`+tiles([['↓ Téléchargement',measure('down','kB/s')],['↑ Envoi',measure('up','kB/s')]])+fact('Capacité descendante',measure('capacityDown','Mbit/s'))+fact('Capacité montante',measure('capacityUp','Mbit/s'))+'<p class="note">Capacités annoncées par la Freebox. Les débits mesurent le trafic utilisé, sans test de vitesse.</p>'+chart('down','Téléchargement · 24 h')+chart('up','Envoi · 24 h');
 if(selected==='thermal')body=tiles([['CPU 0',measure('cpu','°C')],['Température 1',measure('board','°C')]])+'<p class="note">La fonction exacte de la sonde « Température 1 » n’est pas précisée par l’intégration.</p>'+chart('cpu','Température CPU · 24 h')+chart('board','Température 1 · 24 h');
 if(selected==='fan')body=tiles([['Ventilateur 1',measure('fan','tr/min')]])+chart('fan','Rotation · 24 h');
 if(selected==='network')body=tiles([['Wi-Fi',wifi()],['SSID',data.ssid??'Non renseigné']])+`<h3 class="section-title">Ports Ethernet</h3>`+[1,2,3].map(n=>{const l=link(data,n);return `<div class="port"><span class="port-icon ${l.on?'good':''}">▣</span><div><h3>Ethernet ${n}</h3><p>${l.label}</p></div><strong>${l.on?esc(format(l.speed,'Mbit/s')):'—'}</strong></div>`;}).join('')+deviceList();
 if(selected==='system')body=tiles([['Depuis le démarrage',uptime(data)]])+fact('Firmware',data.firmware??'Indisponible')+fact('Accès',state(data,'device_tracker.freebox')==='unavailable'?'Indisponible':String(data.connection_type??'Indisponible').toUpperCase())+fact('Freebox sur le réseau',state(data,'device_tracker.freebox')==='home'?'Présente':state(data,'device_tracker.freebox')==='not_home'?'Absente':'Indisponible');
 root.querySelector('#details').innerHTML=`<h2>${meta[selected][1]}</h2><p class="detail-subtitle">${meta[selected][2]}</p>${body}`;
}
let renderedSelection;
function render(){
 const preserve=renderedSelection===selected,detailScroll=preserve?root.querySelector('#details')?.scrollTop:0,listScroll=preserve?root.querySelector('.device-list')?.scrollTop:0,active=root.activeElement;
 const focus=active?.dataset.marker?`[data-marker="${active.dataset.marker}"]`:active?.dataset.select?`#dock [data-select="${active.dataset.select}"]`:active?.classList?.contains('device-list')?'.device-list':null;
 root.querySelector('#dock').innerHTML=Object.entries(meta).map(([id,[,title]])=>{
 const level=health(data,id),status={normal:'Normal',warning:'À surveiller',critical:'Anomalie',unknown:'Données indisponibles'}[level];
 return `<button class="component status-${level}" data-select="${id}" aria-pressed="${selected===id}" aria-label="${esc(title+': '+status+' ; '+summary(id))}"><span class="large-icon">${icon(id)}</span><span class="component-copy"><h3>${title}</h3><span class="component-value">${esc(summary(id))}</span><span class="component-state">${status}</span></span></button>`;
 }).join('');
 const spots=[['system',79,21,'Système',uptime(data)],['fan',18,44,'Ventilateur',measure('fan','tr/min')],['thermal',79,53,'CPU 0',measure('cpu','°C')],['network',79,73,'Ethernet',ethernetSummary(),'ethernet'],['internet',18,78,'Fibre',connection()],['network',18,60,'Wi-Fi',data.ssid??'Non renseigné','wifi']];
 root.querySelector('#hotspots').innerHTML=spots.map(([id,x,y,label,value,marker=id])=>`<button class="hotspot ${marker} status-${health(data,id)}" style="left:${x}%;top:${y}%" data-marker="${marker}" data-select="${id}" aria-pressed="${selected===id}"><span class="caption"><b>${label}</b>${esc(value)}</span></button>`).join('');detail();
 renderedSelection=selected;root.querySelector('#details').scrollTop=detailScroll??0;const list=root.querySelector('.device-list');if(list)list.scrollTop=listScroll??0;if(preserve&&focus)root.querySelector(focus)?.focus({preventScroll:true});
}
const onClick=e=>{const button=e.target.closest('[data-select]');if(!button)return;selected=button.dataset.select;onSelect(selected);const inDock=Boolean(button.closest('#dock')),marker=button.dataset.marker;render();root.querySelector(inDock?`#dock [data-select="${selected}"]`:`#hotspots [data-marker="${marker}"]`)?.focus();};
root.addEventListener('click',onClick);
render();return {update(next){data=next;render();},destroy(){root.removeEventListener('click',onClick);},get selected(){return selected;}};
}
