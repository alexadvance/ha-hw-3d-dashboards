/* SPDX-License-Identifier: AGPL-3.0-only */
import {readdir,mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
for(const kind of ['nuc','freebox','nas']){
 await mkdir(new URL(kind+'/dist/shared/',root),{recursive:true});
 await mkdir(new URL(kind+'/dist/assets/',root),{recursive:true});
 for(const file of await readdir(new URL(kind+'/src/',root)))if(file.endsWith('.js'))await writeFile(new URL(kind+'/dist/'+file,root),(await readFile(new URL(kind+'/src/'+file,root),'utf8')).replaceAll('../../shared/','./shared/'));
 for(const file of await readdir(new URL('shared/',root)))if(file.endsWith('.js'))await copyFile(new URL('shared/'+file,root),new URL(kind+'/dist/shared/'+file,root));
 for(const file of await readdir(new URL(kind+'/assets/',root)))await copyFile(new URL(kind+'/assets/'+file,root),new URL(kind+'/dist/assets/'+file,root));
 await copyFile(new URL('LICENSE',root),new URL(kind+'/dist/LICENSE',root));
}
console.log('Trois cartes construites ; aucune connexion à Home Assistant.');
