/* SPDX-License-Identifier: AGPL-3.0-only */
import {readdir,readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),failures=[];
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){
 const url=new URL(entry.name+(entry.isDirectory()?'/':''),dir),name=fileURLToPath(url).slice(fileURLToPath(root).length).replaceAll('\\','/');
 if(entry.isDirectory()){
  if(['.git','node_modules'].includes(entry.name))continue;
  if(/^(?:preview|test-results|releases|releves|\.storage)$/i.test(entry.name))failures.push('Dossier privé : '+name);
  await walk(url);continue;
 }
 if(/(?:ha-snapshot|inventory|readback|devices\.json|secrets\.yaml|\.env|\.zip$)/i.test(entry.name))failures.push('Fichier à examiner : '+name);
 if(/\.(?:js|mjs|json|yaml|md|css)$/.test(entry.name)){
  const text=await readFile(url,'utf8');
  if(/\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text))failures.push('Secret potentiel : '+name);
  if(/\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b|\b(?:[a-f\d]{2}:){5}[a-f\d]{2}\b|[A-Z]:[\\/](?:Users|home)[\\/]/i.test(text))failures.push('Adresse ou chemin personnel : '+name);
  if(entry.name.endsWith('.js')){
   for(const match of text.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g))try{await stat(new URL(match[1],url));}catch{failures.push('Import absent : '+name+' → '+match[1]);}
   if(name.includes('/dist/'))for(const match of text.matchAll(/\.\/assets\/[a-zA-Z0-9_.-]+/g))try{await stat(new URL(match[0],url));}catch{failures.push('Visuel absent : '+name+' → '+match[0]);}
  }
 }
 if(entry.name.endsWith('.png')){
  const data=await readFile(url);
  for(let offset=8;offset+12<=data.length;){const length=data.readUInt32BE(offset),type=data.toString('ascii',offset+4,offset+8);if(['tEXt','zTXt','iTXt','eXIf'].includes(type))failures.push('Métadonnées PNG à examiner : '+name+' ('+type+')');offset+=12+length;}
 }
}}
await walk(root);
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
else console.log('Audit local réussi : imports, visuels, métadonnées PNG et motifs courants de données privées.');
