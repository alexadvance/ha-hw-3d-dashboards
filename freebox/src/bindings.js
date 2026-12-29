/* SPDX-License-Identifier: AGPL-3.0-only */
import {fields} from './model.js';
export const bindings={...fields,box:'device_tracker.freebox',...Object.fromEntries([1,2,3].flatMap(n=>[[`ethernet${n}Link`,`binary_sensor.freebox_ethernet_${n}_link`],[`ethernet${n}Speed`,`sensor.freebox_ethernet_${n}_link_speed`]]))};
