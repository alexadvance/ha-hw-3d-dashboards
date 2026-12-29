/* SPDX-License-Identifier: AGPL-3.0-only */
import {fields} from './model.js';

export function timestamp(value,timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 if(typeof value!=='string')return null;
 if(/(?:Z|[+-]\d\d:\d\d)$/i.test(value)){const time=Date.parse(value);return Number.isFinite(time)?time:null;}
 const match=value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?$/);if(!match)return null;
 const wall=Date.UTC(...match.slice(1).map((v,i)=>Number(v)-(i===1?1:0)));
 try{const formatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});let instant=wall;
  for(let i=0;i<2;i++){const parts=Object.fromEntries(formatter.formatToParts(instant).map(p=>[p.type,p.value]));const rendered=Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second);instant+=wall-rendered;}return instant;
 }catch{return null;}
}
export function liveData(hass,registry,{ssid='Mon Wi-Fi',history={statistics:{}},registryStatus='loading',now=Date.now()}={}){
 const connected=Boolean(hass)&&hass.connection?.connected!==false;
 const states=Object.fromEntries(Object.entries(hass?.states??{}).map(([id,e])=>[id,{state:connected?e.state:'unavailable',unit:e.attributes?.unit_of_measurement??null}]));
 const box=connected?hass.states?.['device_tracker.freebox']:null;
 const boot=timestamp(box?.attributes?.uptime,hass?.config?.time_zone);
 const devices=(registry??[]).filter(e=>e.platform==='freebox'&&e.entity_id.startsWith('device_tracker.')&&e.entity_id!=='device_tracker.freebox').map(e=>({entity_id:e.entity_id,name:hass?.states?.[e.entity_id]?.attributes?.friendly_name??e.name??e.original_name??e.entity_id,disabled_by:e.disabled_by??null})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 return {captured_at:new Date(now).toISOString(),states,devices,ssid,firmware:box?.attributes?.firmware_version??null,connection_type:box?.attributes?.connection_type??null,started_at:boot===null?null:new Date(boot).toISOString(),history:connected?history:{statistics:{}},devicesLoading:registryStatus==='loading',devicesError:registryStatus==='error'};
}
export const historyFields={internet:['down','up'],thermal:['cpu','board'],fan:['fan']};
export function recordedHistory(result,keys,end){return {end_time:new Date(end).toISOString(),statistics:Object.fromEntries(keys.map(key=>{
 const id=fields[key],unit={down:'kB/s',up:'kB/s',cpu:'°C',board:'°C',fan:'rpm'}[key];
 const rows=(result[id]??[]).map(row=>{const time=typeof row.start==='number'?row.start:Date.parse(row.start);return Number.isFinite(time)?`${new Date(time).toISOString()},${typeof row.mean==='number'&&Number.isFinite(row.mean)?row.mean:''}`:null;}).filter(Boolean);
 return [id,{unit,csv:'start,mean\n'+rows.join('\n')}];
 }))};}
