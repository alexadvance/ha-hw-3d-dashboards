/* SPDX-License-Identifier: AGPL-3.0-only */
import {escape as esc,metricTile,renderChartSvg} from '../../shared/components.js';
import {icon} from '../../shared/icons.js';
import {fields,diskField,state,number,format,bytes,freeSpace,series,health,diskHealth,pendingUpdates} from './model.js';
export function createDashboard(root,initialData,{selected:initialSelection='system',onSelect=()=>{}}={}){
let data=initialData;
const meta={cpu:{title:'CPU / RAM',subtitle:'Processeur, mémoire & température NAS',icon:'cpu'},disks:{title:'Disques',subtitle:'Deux emplacements de disques',icon:'storage'},volume:{title:'Volume',subtitle:'Volume 1 · capacité & occupation',icon:'storage'},network:{title:'Réseau',subtitle:'Trafic reçu et envoyé par le NAS',icon:'network'},system:{title:'Système',subtitle:'DSM, sécurité, logiciels & ventilation',icon:'system'}};
let selected=Object.hasOwn(meta,initialSelection)?initialSelection:'system',rendered;
const levelNames={normal:'Normal',warning:'À surveiller',critical:'Anomalie',unknown:'Données indisponibles'};
const reading=(key,unit='',precision=2)=>format(number(data,key),unit,precision);
const storage=(key,divisor=1e12,unit='To')=>{const value=bytes(data,key);return format(value===null?null:value/divisor,unit);};
const fanMode=()=>({quiet:'Silencieux',cool:'Refroidissement',full_speed:'Pleine vitesse'}[state(data,'fan')]??'Indisponible');
const describe=value=>value==='normal'?'Normal':['unknown','unavailable'].includes(value)?'Indisponible':value;
const tiles=(items,extra='')=>`<div class="metrics ${items.length===1?'single ':''}${extra}">${items.map(([label,value,big=true])=>metricTile(label,value,big)).join('')}</div>`;
const fact=(label,value)=>`<div class="fact"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
const note=text=>`<p class="note">${esc(text)}</p>`;
const notice=(text,unknown=false)=>`<div class="notice status-${unknown?'unknown':'warning'}">${icon(unknown?'info':'alert')}<span>${esc(text)}</span></div>`;
const thresholdLabel=(key,clear,alert)=>state(data,key)==='off'?clear:state(data,key)==='on'?alert:'Indisponible';

function chart(key,title,{percentage=false}={}){
 const points=series(data,key),values=points.filter(p=>Number.isFinite(p.value));const heading=`<div class="chart-top"><h3>${esc(title)}</h3></div>`;
 if(!values.length)return heading+'<div class="chart-empty">Aucune donnée historique disponible.</div>';
 const max=percentage?100:Math.max(...values.map(p=>p.value))*1.15||1,end=Date.parse(data.history?.end_time??data.captured_at),start=end-86400000,segments=[];let segment=[];
 for(let i=0;i<points.length;i++){const p=points[i];if(!Number.isFinite(p.value)||(i&&p.time-points[i-1].time>5400000)){if(segment.length)segments.push(segment);segment=[];}if(Number.isFinite(p.value)&&p.time>=start&&p.time<=end)segment.push([48+(p.time-start)/(end-start)*504,146-p.value/max*122]);}
 if(segment.length)segments.push(segment);
 const unit=data.history.statistics[fields[key]??key]?.unit??data.states[fields[key]??key]?.unit??'';
 return heading+renderChartSvg({label:title+' · moyennes horaires sur 24 heures',segments,max,endLabel:unit==='TB'?'To':unit});
}
function cpuDetails(){return tiles([['Charge CPU',reading('cpu','%')],['Mémoire utilisée',reading('ram','%')],['Température NAS',reading('temperature','°C')]])+
 fact('CPU utilisateur / système / autre',`${reading('cpuUser','%')} / ${reading('cpuSystem','%')} / ${reading('cpuOther','%')}`)+fact('Charge moyenne · 1 / 5 / 15 min',`${reading('load1')} / ${reading('load5')} / ${reading('load15')}`)+
 '<h3 class="section-title">Mémoire & espace d’échange</h3>'+tiles([['Mémoire physique',storage('ramSize',1024**3,'Gio'),false],['Total réel exposé',storage('ramTotal',1e6,'Mo'),false],['Disponible réelle',storage('ramFree',1e6,'Mo'),false],['Cache',storage('cache',1e6,'Mo'),false],['Swap disponible',storage('swapFree',1e9,'Go'),false],['Swap total',storage('swapTotal',1e9,'Go'),false]],'memory')+
 note('La température est celle du NAS. La capacité physique, le total réel et la mémoire disponible sont des mesures distinctes.')+chart('cpu','Utilisation CPU · 24 h',{percentage:true})+chart('ram','Utilisation RAM · 24 h',{percentage:true})+chart('temperature','Température NAS · 24 h');}
function diskDetails(n){const level=diskHealth(data,n);return `<section class="drive status-${level}"><h3><span>${icon('storage')} Disque ${n}</span><span class="drive-state">${levelNames[level]}</span></h3>`+
 tiles([['Température',reading(diskField(n,'temperature'),'°C')],['État SMART',describe(state(data,diskField(n,'smart')))]])+fact('État du disque',describe(state(data,diskField(n,'state'))))+
 fact('Seuil de secteurs défectueux',thresholdLabel(diskField(n,'badSectors'),'Non dépassé','Dépassé'))+fact('Seuil de durée de vie restante',thresholdLabel(diskField(n,'life'),'Non franchi','Franchi'))+chart(diskField(n,'temperature'),`Température disque ${n} · 24 h`)+'</section>';}
function volumeDetails(){const free=freeSpace(data),occupation=number(data,'occupancy'),level=health(data,'volume');return tiles([['Occupation',reading('occupancy','%')],['Espace libre calculé',format(free===null?null:free/1e12,'To')],['Espace utilisé',storage('used')],['Capacité totale',storage('total')]])+
 (occupation===null?'':`<div class="utilization status-${level}" role="meter" aria-label="Occupation du volume" aria-valuenow="${occupation}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(0,Math.min(100,occupation))}%"></span></div>`)+fact('État du volume',describe(state(data,'volume')))+fact('Température moyenne des disques',reading('diskAverage','°C'))+fact('Température maximale du volume','Suivi non activé')+
 note('L’espace libre est calculé à partir du total et de l’espace utilisé. Le type RAID n’est pas exposé par les capteurs consultés.')+chart('used','Espace utilisé · 24 h');}
function networkDetails(){return tiles([['↓ Réception',reading('rx','kB/s')],['↑ Émission',reading('tx','kB/s')]])+note('Trafic du NAS sur le réseau. La vitesse négociée du lien Ethernet n’est pas exposée.')+chart('rx','Débit reçu · 24 h')+chart('tx','Débit envoyé · 24 h');}
function systemDetails(){const dsm=data.updates.find(u=>u.entity_id===fields.dsm),missing=['unknown','unavailable'].includes(state(data,'dsm')),pending=pendingUpdates(data),security=state(data,'security');
 let html=tiles([['Mode du ventilateur',fanMode()]])+fact('DSM installé',missing?'Indisponible':dsm?.installed??'Indisponible')+fact('Dernière version DSM',missing?'Indisponible':dsm?.latest??'Indisponible')+fact('Mise à jour DSM',state(data,'dsm')==='on'?'Disponible':state(data,'dsm')==='off'?'À jour':'Indisponible')+fact('Durée de fonctionnement','Suivi non activé')+note('Le mode de ventilation est disponible. La vitesse mesurée en tours/minute n’est pas exposée.')+'<h3 class="section-title">Sécurité</h3>';
 if(security==='on')html+=notice('Le contrôle de sécurité signale un point à examiner.');else if(security!=='off')html+=notice('Contrôle de sécurité indisponible.',true);
 for(const [key,label] of [['malware','Logiciels malveillants'],['network','Réseau'],['securitySetting','Réglages de sécurité'],['systemCheck','Système'],['userInfo','Comptes'],['update','Mises à jour']]){const value=data.security[key];html+=fact(label,security==='unknown'||security==='unavailable'?'Indisponible':value==='safe'?'Aucun problème signalé':value==='outOfDate'?'À examiner · outOfDate':value??'Indisponible');}
 html+='<h3 class="section-title">Mises à jour des logiciels</h3>';
 if(pending.length){html+=pending.map(u=>`<div class="package-row"><strong>${esc(u.name.replace(/^DiskStation /,''))}</strong><span>Mise à jour disponible</span><br><small>${esc(u.installed??'Version inconnue')} → ${esc(u.latest??'Version inconnue')}</small></div>`).join('');}
 else html+=note(!data.updates.length?'État des logiciels indisponible.':data.updates.every(u=>state(data,u.entity_id)==='off')?'Aucune mise à jour signalée.':'Aucune mise à jour confirmée disponible.');
 const unknown=data.updates.filter(u=>['unknown','unavailable'].includes(state(data,u.entity_id)));if(unknown.length)html+=note('État de mise à jour indisponible : '+unknown.map(u=>u.name.replace(/^DiskStation /,'')).join(', ')+'.');
 return html+note('Les mises à jour Hyper Backup concernent le logiciel ; elles ne renseignent pas la réussite des sauvegardes.');}
function summary(key){return {cpu:`${reading('cpu','%')} CPU · ${reading('ram','%')} RAM`,disks:`${reading(diskField(1,'temperature'),'°C')} · ${reading(diskField(2,'temperature'),'°C')}`,volume:reading('occupancy','%')+' utilisé',network:`↓ ${reading('rx','kB/s')}`,system:health(data,'system')==='warning'?'Sécurité / mises à jour':health(data,'system')==='unknown'?'Données indisponibles':'DSM & logiciels'}[key];}

function render(){const preserve=rendered===selected,scroll=preserve?root.querySelector('#details').scrollTop:0,active=root.activeElement,focus=active?.dataset.marker?`[data-marker="${active.dataset.marker}"]`:active?.dataset.select?`#dock [data-select="${active.dataset.select}"]`:null;
 root.querySelector('#dock').innerHTML=Object.entries(meta).map(([id,m])=>{const level=health(data,id);return `<button class="component status-${level}" data-select="${id}" aria-pressed="${selected===id}" aria-label="${esc(m.title+': '+levelNames[level]+' ; '+summary(id))}"><span class="large-icon">${icon(m.icon)}</span><span class="component-copy"><h3>${m.title}</h3><span class="component-value">${esc(summary(id))}</span><span class="component-state">${levelNames[level]}</span></span></button>`;}).join('');
 const spots=[['system','system',80,16,'Système','DSM & sécurité'],['system','fan',15,43,'Ventilateur',fanMode()],['disks','drive1',82,43,'Disque 1',reading(diskField(1,'temperature'),'°C')],['disks','drive2',83,61,'Disque 2',reading(diskField(2,'temperature'),'°C')],['cpu','cpu',19,80,'CPU / RAM',reading('cpu','%')+' · '+reading('ram','%')],['network','network',16,63,'Réseau',reading('rx','kB/s')],['volume','volume',82,82,'Volume',reading('occupancy','%')]];
 root.querySelector('#hotspots').innerHTML=spots.map(([id,marker,x,y,label,value])=>`<button class="hotspot ${marker} status-${marker.startsWith('drive')?diskHealth(data,Number(marker.slice(-1))):health(data,id)}" data-select="${id}" data-marker="${marker}" aria-pressed="${selected===id}" style="left:${x}%;top:${y}%"><span class="caption"><b>${label}</b>${esc(value)}</span></button>`).join('');
 const bodies={cpu:cpuDetails,disks:()=>diskDetails(1)+diskDetails(2),volume:volumeDetails,network:networkDetails,system:systemDetails};root.querySelector('#details').innerHTML=`<h2>${meta[selected].title}</h2><p class="detail-subtitle">${meta[selected].subtitle}</p>${bodies[selected]()}`;
 rendered=selected;root.querySelector('#details').scrollTop=scroll;if(preserve&&focus)root.querySelector(focus)?.focus({preventScroll:true});
}
const onClick=e=>{const button=e.target.closest('[data-select]');if(!button)return;selected=button.dataset.select;const marker=button.dataset.marker;render();onSelect(selected);root.querySelector(marker?`[data-marker="${marker}"]`:`#dock [data-select="${selected}"]`)?.focus({preventScroll:true});};
root.addEventListener('click',onClick);root.querySelector('.nas-brand').innerHTML=icon('nas');render();
return {update(next){data=next;render();},destroy(){root.removeEventListener('click',onClick);},get selected(){return selected;}};
}
