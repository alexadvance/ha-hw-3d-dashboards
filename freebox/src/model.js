/* SPDX-License-Identifier: AGPL-3.0-only */
export const prefix='sensor.freebox_';
export const fields={cpu:prefix+'temperature_cpu_0',board:prefix+'temperature_1',fan:prefix+'ventilateur_1',down:prefix+'vitesse_de_telechargement',up:prefix+'vitesse_d_envoi',connection:prefix+'connection_state',capacityDown:prefix+'download_bandwidth',capacityUp:prefix+'upload_bandwidth',wifi:'switch.freebox_wi_fi',repeater:'device_tracker.freebox_repeater'};
export function state(data,key){return data.states[fields[key]??key]?.state??'unknown';}
export function number(data,key){const raw=state(data,key);if(['unknown','unavailable','',null].includes(raw))return null;const n=Number(raw);return Number.isFinite(n)?n:null;}
export function format(value,unit=''){return value===null?'Indisponible':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(value)+(unit?' '+unit:'');}
export function link(data,n){const raw=state(data,`binary_sensor.freebox_ethernet_${n}_link`);return {label:raw==='on'?'Connecté':raw==='off'?'Déconnecté':'Indisponible',speed:raw==='on'?number(data,prefix+`ethernet_${n}_link_speed`):null,on:raw==='on'};}
export function series(data,key){const entry=data.history?.statistics?.[fields[key]];if(!entry)return [];return entry.csv.trim().split('\n').slice(1).map(line=>{const [time,mean]=line.split(',');return {time:Date.parse(time),value:mean?.trim()?Number(mean):null};}).filter(p=>Number.isFinite(p.time));}
export function uptime(data){if(!data.started_at)return 'Indisponible';const started=Date.parse(data.started_at.replace(' ','T')+(/(?:Z|[+-]\d\d:\d\d)$/i.test(data.started_at)?'':'+01:00')),elapsed=Date.parse(data.captured_at)-started;if(!Number.isFinite(elapsed)||elapsed<0)return 'Indisponible';return `${Math.floor(elapsed/86400000)} j ${Math.floor(elapsed/3600000)%24} h`;}
export function peripherals(data){return (data.devices??[]).map(device=>{
 const value=state(data,device.entity_id);
 const status=device.disabled_by?'disabled':value==='home'?'present':value==='not_home'?'absent':'unknown';
 return {...device,status,label:{disabled:'Suivi désactivé',present:'Présent',absent:'Absent',unknown:'Indisponible'}[status]};
});}
// Seuils de présentation locaux, sans automatisation ni commande HA.
export const thresholds={cpu:{warning:70,critical:85}};
export function health(data,id){
 if(id==='internet')return ({up:'normal',down:'critical',going_up:'warning',going_down:'warning'})[state(data,'connection')]??'unknown';
 if(id==='thermal'){const cpu=number(data,'cpu');if(cpu===null)return 'unknown';if(cpu>=thresholds.cpu.critical)return 'critical';if(cpu>=thresholds.cpu.warning)return 'warning';return number(data,'board')===null?'unknown':'normal';}
 if(id==='fan'){const fan=number(data,'fan');return fan===null?'unknown':fan<=0?'warning':'normal';}
 if(id==='network'){const wifi=state(data,'wifi'),repeater=state(data,'repeater');if(wifi==='off'||repeater==='not_home')return 'warning';if(!['on','off'].includes(wifi)||!['home','not_home'].includes(repeater)||[1,2,3].some(n=>link(data,n).label==='Indisponible'))return 'unknown';return 'normal';}
 if(id==='system'){const box=state(data,'device_tracker.freebox');return box==='not_home'?'critical':box==='home'?'normal':'unknown';}
 return 'unknown';
}
