/* SPDX-License-Identifier: AGPL-3.0-only */
import {fields,diskField} from './model.js';
export const bindings={...fields,...Object.fromEntries([1,2].flatMap(n=>['state','smart','temperature','badSectors','life'].map(key=>[`disk${n}${key[0].toUpperCase()+key.slice(1)}`,diskField(n,key)])))};
