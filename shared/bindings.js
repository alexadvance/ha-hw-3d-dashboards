/* SPDX-License-Identifier: AGPL-3.0-only */
// Per-card aliases keep data, refreshes and recorder queries on the same mapping.
export function validateBindings(bindings, config={}) {
 const entities=config.entities??{};
 if(!entities || typeof entities!=='object' || Array.isArray(entities))throw Error('entities doit être un objet');
 for(const [key,id] of Object.entries(entities)){
  if(!(key in bindings))throw Error('Clé inconnue dans entities : '+key);
  if(id!==null && (typeof id!=='string'|| !/^[a-z_]+\.[a-z0-9_]+$/.test(id)))throw Error('Entité invalide : '+key);
 }
 for(const key of ['tracker_entities','update_entities'])if(config[key]!==undefined && (!Array.isArray(config[key])||config[key].some(id=>typeof id!=='string'|| !/^[a-z_]+\.[a-z0-9_]+$/.test(id))))throw Error('Liste invalide : '+key);
}
export function bindHass(hass, bindings, config={}) {
 if(!hass)return hass;
 const aliases=Object.fromEntries(Object.entries(bindings).map(([key,id])=>[id,Object.hasOwn(config.entities??{},key)?config.entities[key]:id]));
 const states={};
 for(const [alias,id] of Object.entries(aliases))if(id && hass.states?.[id])states[alias]=hass.states[id];
 for(const id of [...(config.tracker_entities??[]),...(config.update_entities??[])])if(hass.states?.[id])states[id]=hass.states[id];
 const bound={states,connection:hass.connection,config:hass.config};
 if(hass.callWS)bound.callWS=async request=>{
  if(request.type!=='recorder/statistics_during_period')throw Error('Requête non prise en charge');
  const ids=request.statistic_ids.filter(id=>aliases[id]!==null);
  if(!ids.length)return {};
  const result=await hass.callWS({...request,statistic_ids:[...new Set(ids.map(id=>aliases[id]??id))]});
  return Object.fromEntries(ids.map(id=>[id,result[aliases[id]??id]??[]]));
 };
 return bound;
}
