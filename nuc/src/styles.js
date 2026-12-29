/* SPDX-License-Identifier: AGPL-3.0-only */
import { styles as sharedStyles } from '../../shared/theme.js';
export const styles = sharedStyles + `
.brand{background:transparent;padding:0}.brand-logo{display:block;width:56px;height:56px;object-fit:contain}
@container(max-width:480px){.brand{padding:0}.brand-logo{width:40px;height:40px}}
.hotspot[data-select=cpu] .caption,.hotspot[data-select=network] .caption{left:auto;right:42px}
@container(max-width:480px){.hotspot[data-select=cpu] .caption,.hotspot[data-select=network] .caption{right:31px}}
@container(max-width:480px){.hotspot[data-select=storage] .caption,.hotspot[data-select=ram] .caption{left:auto;right:-20px;top:-23px}.hotspot[data-select=network] .caption{left:20px;right:auto;top:34px}}
`;
