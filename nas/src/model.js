/* SPDX-License-Identifier: AGPL-3.0-only */
export const prefix='sensor.nas_';
export const fields={cpu:prefix+'utilisation_du_processeur_totale',cpuUser:prefix+'utilisation_du_processeur_utilisateur',cpuSystem:prefix+'utilisation_du_processeur_systeme',cpuOther:prefix+'utilisation_du_processeur_autre',load1:prefix+'charge_moyenne_du_processeur_1_min',load5:prefix+'charge_moyenne_du_processeur_5_min',load15:prefix+'charge_moyenne_du_processeur_15_min',ram:prefix+'utilisation_de_la_memoire_reelle',ramFree:prefix+'memoire_disponible_reelle',ramTotal:prefix+'memoire_totale_reelle',ramSize:prefix+'taille_de_la_memoire',cache:prefix+'memoire_mise_en_cache',swapFree:prefix+'memoire_disponible_espace_d_echange',swapTotal:prefix+'memoire_totale_espace_d_echange',temperature:prefix+'temperature',volume:prefix+'volume_1_etat',total:prefix+'volume_1_taille_totale',used:prefix+'volume_1_espace_utilise',occupancy:prefix+'volume_1_volume_utilise',diskAverage:prefix+'volume_1_temperature_moyenne_du_disque',rx:prefix+'debit_de_telechargement',tx:prefix+'debit_de_televersement',fan:'select.nas_mode_de_vitesse_du_ventilateur',security:'binary_sensor.nas_etat_de_securite',dsm:'update.nas_mise_a_jour_dsm'};
export const diskField=(n,key)=>(key==='badSectors'?'binary_sensor.nas_drive_'+n+'_depassement_du_nombre_maximal_de_secteurs_defectueux':key==='life'?'binary_sensor.nas_drive_'+n+'_en_dessous_de_la_duree_de_vie_restante_minimale':prefix+'drive_'+n+'_'+({temperature:'temperature',smart:'etat_smart',state:'etat'}[key]));
export const state=(data,key)=>data.states[fields[key]??key]?.state??'unknown';
export function number(data,key){const raw=state(data,key);if(typeof raw!=='string'&&typeof raw!=='number'||String(raw).trim()===''||['unknown','unavailable'].includes(raw))return null;const n=Number(raw);return Number.isFinite(n)?n:null;}
export const format=(value,unit='',precision=2)=>value===null?'Indisponible':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:precision}).format(value)+(unit?' '+unit:'');
export function bytes(data,key){const n=number(data,key),unit=data.states[fields[key]??key]?.unit,factor={B:1,kB:1e3,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1024**2,GiB:1024**3,TiB:1024**4}[unit];return n===null||n<0||!factor?null:n*factor;}
export function freeSpace(data){const total=bytes(data,'total'),used=bytes(data,'used');return total===null||used===null||used>total?null:total-used;}
export function series(data,key){const csv=data.history?.statistics?.[fields[key]??key]?.csv;if(!csv)return [];return csv.trim().split('\n').slice(1).map(row=>{const [time,mean]=row.split(',');return {time:Date.parse(time),value:mean?.trim()?Number(mean):null};}).filter(p=>Number.isFinite(p.time));}
const unavailable=value=>['unknown','unavailable',''].includes(value);
function percentage(value,warning,critical){return value===null?'unknown':value>=critical?'critical':value>=warning?'warning':'normal';}
function merge(levels){return levels.includes('critical')?'critical':levels.includes('warning')?'warning':levels.includes('unknown')?'unknown':'normal';}
function storageState(value){return unavailable(value)?'unknown':value==='normal'?'normal':['degraded','crashed','failing','error','critical','bad'].includes(value)?'critical':'warning';}
export function diskHealth(data,n){const bad=state(data,diskField(n,'badSectors')),life=state(data,diskField(n,'life'));return merge([storageState(state(data,diskField(n,'state'))),storageState(state(data,diskField(n,'smart'))),bad==='on'||life==='on'?'critical':bad!=='off'||life!=='off'||number(data,diskField(n,'temperature'))===null?'unknown':'normal']);}
export function pendingUpdates(data){return (data.updates??[]).filter(u=>state(data,u.entity_id)==='on');}
export function health(data,key){
 if(key==='cpu')return merge([percentage(number(data,'cpu'),80,95),percentage(number(data,'ram'),85,95),number(data,'temperature')===null?'unknown':'normal']);
 if(key==='disks')return merge([diskHealth(data,1),diskHealth(data,2)]);
 if(key==='volume')return merge([storageState(state(data,'volume')),percentage(number(data,'occupancy'),85,95),freeSpace(data)===null?'unknown':'normal']);
 if(key==='network')return number(data,'rx')===null||number(data,'tx')===null?'unknown':'normal';
 if(key==='system'){const security=state(data,'security'),fan=state(data,'fan');if(security==='on'||pendingUpdates(data).length)return 'warning';if(security!=='off'||unavailable(fan)||state(data,'dsm')==='unknown'||state(data,'dsm')==='unavailable')return 'unknown';return 'normal';}
 return 'unknown';
}
