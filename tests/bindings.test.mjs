/* SPDX-License-Identifier: AGPL-3.0-only */
import test from 'node:test';
import assert from 'node:assert/strict';
import {bindHass,validateBindings} from '../shared/bindings.js';
import {bindings as fb} from '../freebox/src/bindings.js';
import {bindings as nas} from '../nas/src/bindings.js';
import {liveData as freeboxData,recordedHistory as freeboxHistory} from '../freebox/src/live-model.js';
import {number as fbNumber,link,series as fbSeries} from '../freebox/src/model.js';
import {liveData as nasData,recordedHistory as nasHistory,historyFields} from '../nas/src/live-model.js';
import {number as nasNumber,pendingUpdates,diskField,series as nasSeries} from '../nas/src/model.js';
import {rate,temperature,bytes,thresholds} from '../nuc/src/model.js';
const entity=(state,unit,attributes={})=>({state,attributes:{unit_of_measurement:unit,...attributes}});
const at=Date.UTC(2020,0,1),hass=states=>({states,connection:{connected:true},config:{time_zone:'UTC'}});
test('deux cartes peuvent suivre deux équipements sans partager leur configuration',()=>{
 const source=hass({'sensor.router_a':entity('12','°C'),'sensor.router_b':entity('34','°C')});
 assert.equal(fbNumber(freeboxData(bindHass(source,fb,{entities:{cpu:'sensor.router_a'}}),[]),'cpu'),12);
 assert.equal(fbNumber(freeboxData(bindHass(source,fb,{entities:{cpu:'sensor.router_b'}}),[]),'cpu'),34);
 assert.equal(source.states[fb.cpu],undefined);
});
test('les ports et le tracker de la Freebox suivent aussi la configuration',()=>{
 const bound=bindHass(hass({'binary_sensor.port':entity('on'),'sensor.speed':entity('1000','Mbit/s'),'device_tracker.router':entity('home',null,{firmware_version:'demo',uptime:'2020-01-01T00:00:00Z'})}),fb,{entities:{ethernet1Link:'binary_sensor.port',ethernet1Speed:'sensor.speed',box:'device_tracker.router'}});
 const data=freeboxData(bound,[]);assert.equal(link(data,1).speed,1000);assert.equal(data.firmware,'demo');
});
test('les appareils non sélectionnés restent exclus des données de la carte',()=>{
 const bound=bindHass(hass({'device_tracker.selected':entity('home'),'device_tracker.other':entity('home')}),fb,{tracker_entities:['device_tracker.selected']});
 assert.ok(bound.states['device_tracker.selected']);assert.equal(bound.states['device_tracker.other'],undefined);
});
test('entités absentes, désactivées et connexion perdue restent indisponibles',()=>{
 const source=hass({[fb.cpu]:entity('42','°C')});
 assert.equal(fbNumber(freeboxData(bindHass(source,fb,{entities:{cpu:null}}),[]),'cpu'),null);
 assert.equal(fbNumber(freeboxData(bindHass(hass({}),fb),[]),'cpu'),null);
 source.connection.connected=false;assert.equal(fbNumber(freeboxData(bindHass(source,fb),[]),'cpu'),null);
 assert.equal(bindHass(undefined,fb),undefined);
});
test('historique Freebox : les requêtes utilisent les vrais IDs et les courbes les alias',async()=>{
 const source=hass({});let sent;
 source.callWS=async request=>{sent=request;return {'sensor.download':[{start:at,mean:25}]};};
 const bound=bindHass(source,fb,{entities:{down:'sensor.download'}});
 const result=await bound.callWS({type:'recorder/statistics_during_period',statistic_ids:[fb.down],period:'hour'});
 assert.deepEqual(sent.statistic_ids,['sensor.download']);assert.equal(sent.period,'hour');
 const data={states:{},history:freeboxHistory(result,['down'],at)};assert.equal(fbSeries(data,'down')[0].value,25);
});
test('historique NAS : correspondance des disques et préservation des mesures manquantes',async()=>{
 const id=diskField(2,'temperature'),source=hass({});
 source.callWS=async request=>{assert.deepEqual(request.statistic_ids,['sensor.drive_b']);return {'sensor.drive_b':[{start:at,mean:null}]};};
 const bound=bindHass(source,nas,{entities:{disk2Temperature:'sensor.drive_b'}});
 const result=await bound.callWS({type:'recorder/statistics_during_period',statistic_ids:[id]});
 assert.equal(nasSeries({history:nasHistory(result,[id],at)},id)[0].value,null);
 assert.ok(historyFields.disks.includes(id));
});
test('un historique entièrement désactivé ne fait aucun appel',async()=>{
 const source=hass({});source.callWS=()=>{throw Error('appel inattendu');};
 assert.deepEqual(await bindHass(source,fb,{entities:{cpu:null}}).callWS({type:'recorder/statistics_during_period',statistic_ids:[fb.cpu]}),{});
});
test('DSM et logiciels sélectionnés : pas de mises à jour des autres équipements',()=>{
 const bound=bindHass(hass({'update.my_dsm':entity('on',null,{installed_version:'1',latest_version:'2'}),'update.my_package':entity('on'),'update.other_nas':entity('on'),'sensor.my_cpu':entity('9','%')}),nas,{entities:{dsm:'update.my_dsm',cpu:'sensor.my_cpu'},update_entities:['update.my_package']});
 const data=nasData(bound);assert.equal(nasNumber(data,'cpu'),9);assert.equal(pendingUpdates(data).length,2);assert.equal(data.updates.some(u=>u.entity_id==='update.other_nas'),false);
});
test('la validation détecte les fautes de clé et les valeurs invalides',()=>{
 assert.throws(()=>validateBindings(fb,{entities:{typo:'sensor.demo'}}));
 assert.throws(()=>validateBindings(nas,{entities:{cpu:'https://example.invalid'}}));
 assert.throws(()=>validateBindings(fb,{tracker_entities:'device_tracker.demo'}));
 assert.doesNotThrow(()=>validateBindings(nas,{entities:{cpu:null},update_entities:[]}));
});
test('le relais de lecture refuse les commandes de service',async()=>{
 const source=hass({});source.callWS=()=>{throw Error('ne doit pas être appelé');};
 await assert.rejects(bindHass(source,fb).callWS({type:'call_service'}),/non prise en charge/);
});
test('conversions du serveur et validation de seuils',()=>{
 assert.equal(rate(entity('8','Mbit/s')),1);assert.equal(temperature(entity('104','°F')),40);
 assert.equal(bytes(entity('1','GiB')),1024**3);assert.equal(rate(entity('4','inconnue')),null);
 assert.throws(()=>thresholds({cpu:{warning:99,critical:80}}));
});
