/* SPDX-License-Identifier: AGPL-3.0-only */
import {fields,diskField} from './model.js';

const updateId=id=>id.startsWith('update.');
export function trackedIds(hass){return new Set([...Object.values(fields),...[1,2].flatMap(n=>['state','smart','temperature','badSectors','life'].map(k=>diskField(n,k))),...Object.keys(hass?.states??{}).filter(updateId)]);}
export function liveData(hass,{history={statistics:{}},now=Date.now()}={}){
 const connected=Boolean(hass)&&hass.connection?.connected!==false,states={};
 for(const id of trackedIds(hass)){const e=hass?.states?.[id];if(e)states[id]={state:connected?e.state:'unavailable',unit:e.attributes?.unit_of_measurement??null,name:e.attributes?.friendly_name??id};}
 const updates=Object.entries(hass?.states??{}).filter(([id])=>updateId(id)).map(([id,e])=>({entity_id:id,name:e.attributes?.friendly_name??id,installed:connected?e.attributes?.installed_version??null:null,latest:connected?e.attributes?.latest_version??null:null}));
 const raw=connected?hass?.states?.[fields.security]?.attributes??{}:{};
 const security=Object.fromEntries(['malware','network','securitySetting','systemCheck','userInfo','update'].filter(k=>typeof raw[k]==='string').map(k=>[k,raw[k]]));
 return {captured_at:new Date(now).toISOString(),states,updates,security,history:connected?history:{statistics:{}}};
}
export const historyFields={cpu:[fields.cpu,fields.ram,fields.temperature],disks:[diskField(1,'temperature'),diskField(2,'temperature')],volume:[fields.used],network:[fields.rx,fields.tx]};
export function recordedHistory(result,ids,end){return {end_time:new Date(end).toISOString(),statistics:Object.fromEntries(ids.map(id=>{
 const unit=id===fields.used?'TB':[fields.rx,fields.tx].includes(id)?'kB/s':[fields.cpu,fields.ram].includes(id)?'%':'°C';
 const rows=(result[id]??[]).map(row=>{const time=typeof row.start==='number'?row.start:Date.parse(row.start);return Number.isFinite(time)?`${new Date(time).toISOString()},${typeof row.mean==='number'&&Number.isFinite(row.mean)?row.mean:''}`:null;}).filter(Boolean);
 return [id,{unit,csv:'start,mean\n'+rows.join('\n')}];
 }))};}
