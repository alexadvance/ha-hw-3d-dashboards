/* SPDX-License-Identifier: AGPL-3.0-only */
export const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function metricTile(label,value,big=false){return `<div class="tile"><span class="tile-label">${escape(label)}</span><span class="tile-value${big?' big':''}">${escape(value)}</span></div>`;}
// Geometry and typography of the NUC reference. Input points are already projected.
export function renderChartSvg({label,segments,max,formatTick=v=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(v),startLabel='−24 h',endLabel=''}){
 return `<svg class="chart" viewBox="0 0 570 176" role="img" aria-label="${escape(label)}">${[0,.5,1].map(f=>`<line class="grid" x1="48" x2="552" y1="${146-f*122}" y2="${146-f*122}"/><text x="40" y="${150-f*122}" text-anchor="end">${escape(formatTick(max*f))}</text>`).join('')}${segments.map(s=>s.length===1?`<circle cx="${s[0][0]}" cy="${s[0][1]}" r="3"/>`:`<polyline points="${s.map(p=>p.join(',')).join(' ')}"/>`).join('')}<text x="48" y="170">${escape(startLabel)}</text><text x="552" y="170" text-anchor="end">${escape(endLabel)}</text></svg>`;
}
