// Tint in-app editor: a dev-only overlay that tweaks theme tokens live, restyles
// elements with theme tokens, and copies a change list for a coding agent.
// Plain browser ES module. No dependencies, no build step.

const ACCENT = '#4d7dff';

const COLOR_TOKENS = [
  'background', 'foreground', 'card', 'card-foreground', 'popover', 'primary',
  'primary-foreground', 'secondary', 'muted', 'muted-foreground', 'accent',
  'accent-foreground', 'brand', 'brand-foreground', 'border', 'input', 'ring',
  'destructive', 'success', 'warning', 'info',
];

// [token, label, min, max, step, unit]
const NUM_SECTIONS = [
  ['Shape', [
    ['radius', 'Radius', 0, 32, 1, 'px'],
    ['radius-card', 'Card radius', 0, 40, 1, 'px'],
    ['border-width', 'Stroke', 0, 3, 0.5, 'px'],
    ['ring-width', 'Focus ring', 0, 4, 0.5, 'px'],
  ]],
  ['Space', [
    ['unit', 'Unit', 2, 8, 0.25, 'px'],
    ['control-sm', 'Control sm', 20, 48, 1, 'px'],
    ['control-md', 'Control md', 24, 56, 1, 'px'],
    ['control-lg', 'Control lg', 28, 64, 1, 'px'],
  ]],
  ['Type', [
    ['size-base', 'Base size', 12, 20, 0.5, 'px'],
    ['weight-strong', 'Strong', 300, 900, 50, ''],
  ]],
  ['Motion', [
    ['hover-amount', 'Hover mix', 0, 30, 1, '%'],
    ['press-scale', 'Press scale', 0.85, 1, 0.01, ''],
    ['dur-press', 'Press', 0, 800, 10, 'ms'],
    ['dur-overlay', 'Overlay', 0, 800, 10, 'ms'],
    ['dur-toggle', 'Toggle', 0, 800, 10, 'ms'],
  ]],
];
const NUM_TOKENS = NUM_SECTIONS.flatMap(([, defs]) => defs.map((d) => d[0]));

const SCALE = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12];
const SIZES = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'];
const RADIUS_CSS = {
  none: '0', sm: 'calc(var(--radius) * 0.5)', md: 'calc(var(--radius) * 0.75)',
  lg: 'var(--radius)', xl: 'var(--radius-card)', pill: 'var(--pill)',
};
const WEIGHT_VAR = { normal: 'weight-body', medium: 'weight-medium', strong: 'weight-strong' };

// Element edit keys: how each applies as inline CSS and which Tailwind class it means.
const KEYS = {
  fill: { label: 'fill', css: (v) => ({ 'background-color': v === 'none' ? 'transparent' : `var(--${v})` }), cls: (v) => (v === 'none' ? 'bg-transparent' : `bg-${v}`) },
  text: { label: 'text', css: (v) => ({ color: `var(--${v})` }), cls: (v) => `text-${v}` },
  strokeW: {
    label: 'stroke width',
    css: (v) => (v === '0' ? { 'border-width': '0' } : { 'border-style': 'solid', 'border-width': v === '1' ? 'var(--border-width)' : 'calc(var(--border-width) * 2)' }),
    cls: (v) => (v === '0' ? 'border-0' : v === '1' ? 'border-ui' : 'border-[calc(var(--border-width)*2)]'),
  },
  strokeC: { label: 'stroke color', css: (v) => ({ 'border-color': `var(--${v})` }), cls: (v) => `border-${v}` },
  radius: { label: 'radius', css: (v) => ({ 'border-radius': RADIUS_CSS[v] }), cls: (v) => `rounded-${v}` },
  shadow: { label: 'shadow', css: (v) => ({ 'box-shadow': v === 'none' ? 'none' : `var(--ui-shadow-${v})` }), cls: (v) => (v === 'none' ? 'shadow-none' : `shadow-ui-${v}`) },
  padding: { label: 'padding', css: (v) => ({ padding: `calc(var(--unit) * ${v})` }), cls: (v) => `p-${v}` },
  margin: { label: 'margin', css: (v) => ({ margin: `calc(var(--unit) * ${v})` }), cls: (v) => `m-${v}` },
  gap: { label: 'gap', css: (v) => ({ gap: `calc(var(--unit) * ${v})` }), cls: (v) => `gap-${v}` },
  size: { label: 'size', css: (v) => ({ 'font-size': `var(--size-${v})` }), cls: (v) => `text-${v}` },
  weight: { label: 'weight', css: (v) => ({ 'font-weight': `var(--${WEIGHT_VAR[v]})` }), cls: (v) => `font-${v}` },
};

const ICON = {
  palette: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.9-.9 1.9-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8h2.1A5.2 5.2 0 0 0 22 9.8C22 6 17.5 3 12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7.3" cy="11.6" r="1.6" fill="#ff6b5e"/><circle cx="10" cy="7.4" r="1.6" fill="#ffc53d"/><circle cx="15" cy="7.4" r="1.6" fill="#4d7dff"/></svg>',
  cursor: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M5 3.5 19 10l-6.2 1.9L10.5 18 5 3.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  undo: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chev: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>',
  check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/></svg>',
};

const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';
const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.ui { font: 13px/1.35 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, system-ui, sans-serif; color: #ededed; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; letter-spacing: -0.003em; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-align: inherit; }
button:focus-visible, [tabindex="0"]:focus-visible { outline: 2px solid rgba(77,125,255,.75); outline-offset: 1px; }
.ic { display: inline-grid; place-items: center; flex: none; }
.ic svg { display: block; }

.pill { position: fixed; bottom: 16px; right: 16px; display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 13px 0 10px; border-radius: 999px; background: #161616; border: 1px solid rgba(255,255,255,.1); box-shadow: 0 10px 28px rgba(0,0,0,.28), 0 1px 3px rgba(0,0,0,.3); font-weight: 600; letter-spacing: -.01em; transition: transform .15s ease, background .15s; }
.pill:hover { background: #1c1c1c; transform: translateY(-1px); }
.pill:active { transform: scale(.97); }
.badge { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: ${ACCENT}; color: #fff; font-size: 11px; line-height: 18px; text-align: center; margin-right: -4px; }

.panel { position: fixed; top: 8px; bottom: 8px; right: 8px; width: 300px; display: flex; flex-direction: column; background: #161616; border: 1px solid rgba(255,255,255,.08); border-radius: 18px; box-shadow: 0 24px 64px rgba(0,0,0,.42), 0 2px 8px rgba(0,0,0,.28); overflow: hidden; outline: none; animation: pin .2s cubic-bezier(.2,.8,.2,1); }
.left .pill { right: auto; left: 16px; }
.left .panel { right: auto; left: 8px; animation-name: pinl; }
@keyframes pin { from { opacity: 0; transform: translateX(12px) scale(.985); } }
@keyframes pinl { from { opacity: 0; transform: translateX(-12px) scale(.985); } }

.head { display: flex; align-items: center; gap: 2px; padding: 11px 10px 0 14px; }
.brand { display: flex; align-items: center; gap: 7px; font-weight: 600; flex: 1; font-size: 13px; }
.brand small { color: #777; font-weight: 500; font-size: 11px; }
.ib { width: 28px; height: 28px; border-radius: 9px; display: grid; place-items: center; color: #9a9a9a; transition: background .12s, color .12s; }
.ib:hover { background: #242424; color: #f2f2f2; }
.ib:disabled { opacity: .3; cursor: default; background: none; color: #9a9a9a; }

.tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin: 10px 10px 2px; padding: 3px; background: #0e0e0e; border-radius: 12px; box-shadow: inset 0 0 0 1px #212121; }
.tabs::before { content: ""; position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px); background: #2b2b2b; border-radius: 9px; box-shadow: 0 1px 2px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06); transition: transform .22s cubic-bezier(.3,.75,.2,1); }
.tabs.d::before { transform: translateX(100%); }
.tabs button { position: relative; height: 27px; border-radius: 9px; color: #8c8c8c; font-weight: 500; font-size: 12.5px; text-align: center; transition: color .15s; }
.tabs button:hover { color: #cfcfcf; }
.tabs button[aria-selected="true"] { color: #f2f2f2; }

.body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 2px 10px 14px; scrollbar-width: thin; scrollbar-color: #333 transparent; }
.body::-webkit-scrollbar { width: 8px; }
.body::-webkit-scrollbar-thumb { background: #2f2f2f; border-radius: 8px; border: 2px solid #161616; }
.sec { margin-top: 14px; }
.sec-h { display: flex; align-items: center; font-size: 11.5px; font-weight: 600; color: #d4d4d4; padding: 0 4px 6px; }
.sec-h span { margin-left: auto; color: #666; font-weight: 500; }
.rows { display: flex; flex-direction: column; gap: 3px; }
.row { position: relative; display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 0 8px 0 12px; background: #222; border-radius: 10px; }
.rows .row:first-child { border-top-left-radius: 12px; border-top-right-radius: 12px; }
.rows .row:last-child { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.lbl { color: #999; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.changed .lbl { color: #e4e4e4; }
.val { color: #f2f2f2; font: 11.5px/1 ${MONO}; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dot { position: absolute; z-index: 2; left: 3px; top: 50%; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: ${ACCENT}; display: none; }
.dot::after { content: ""; position: absolute; inset: -6px; }
.dot:hover { box-shadow: 0 0 0 3px rgba(77,125,255,.3); }
.changed .dot { display: block; }

.crow { cursor: pointer; transition: background .12s; }
.crow:hover { background: #282828; }
.crow .lbl { flex: 1; }
.crow input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; margin: 0; }
.sw { width: 16px; height: 16px; border-radius: 5px; flex: none; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
.sw.none { background: repeating-linear-gradient(135deg, #2a2a2a 0 3px, #3a3a3a 3px 6px) !important; }
.crow .val { width: 60px; text-align: right; }

.nrow .lbl { width: 78px; flex: none; }
.nrow .val { width: 46px; text-align: right; }
input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 20px; margin: 0; background: transparent; cursor: pointer; --p: 50%; }
input[type=range]:focus { outline: none; }
input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 4px; background: linear-gradient(to right, #8a8a8a var(--p), #383838 var(--p)); }
.changed input[type=range]::-webkit-slider-runnable-track { background: linear-gradient(to right, ${ACCENT} var(--p), #383838 var(--p)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 13px; height: 13px; margin-top: -4.5px; border-radius: 50%; background: #f4f4f4; box-shadow: 0 1px 3px rgba(0,0,0,.6); transition: transform .1s; }
input[type=range]:active::-webkit-slider-thumb { transform: scale(1.15); }
input[type=range]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 3px rgba(77,125,255,.55); }
input[type=range]::-moz-range-track { height: 4px; border-radius: 4px; background: #383838; }
input[type=range]::-moz-range-progress { height: 4px; border-radius: 4px; background: #8a8a8a; }
.changed input[type=range]::-moz-range-progress { background: ${ACCENT}; }
input[type=range]::-moz-range-thumb { width: 13px; height: 13px; border: 0; border-radius: 50%; background: #f4f4f4; }

.wide { display: block; width: 100%; height: 32px; margin-top: 14px; border-radius: 10px; color: #a3a3a3; font-size: 12px; font-weight: 500; text-align: center; box-shadow: inset 0 0 0 1px #262626; transition: background .12s, color .12s; }
.wide:hover:not(:disabled) { background: #1e1e1e; color: #f2f2f2; }
.wide:disabled { opacity: .4; cursor: default; }

.select { position: relative; display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 40px; margin-top: 12px; border-radius: 12px; background: ${ACCENT}; color: #fff; font-weight: 600; font-size: 13px; box-shadow: inset 0 1px 0 rgba(255,255,255,.2), 0 1px 2px rgba(0,0,0,.4); transition: background .12s; }
.select:hover { background: #5c89ff; }
.select kbd { position: absolute; right: 10px; font: 600 10.5px/1 ${MONO}; padding: 4px 6px; border-radius: 6px; background: rgba(255,255,255,.18); }
.select.on { background: rgba(77,125,255,.12); color: #a9c0ff; box-shadow: inset 0 0 0 1px rgba(77,125,255,.55); }
.select.on kbd { background: rgba(77,125,255,.2); }
.select.on .ic { animation: blink 1.1s ease-in-out infinite; }
@keyframes blink { 50% { opacity: .35; } }

.empty { margin-top: 10px; padding: 26px 18px; border-radius: 12px; text-align: center; color: #7d7d7d; font-size: 12px; line-height: 1.5; border: 1px dashed #2a2a2a; }
.empty b { display: block; color: #cfcfcf; font-weight: 600; font-size: 12.5px; margin-bottom: 3px; }

.el { margin-top: 10px; padding: 10px 10px 10px 12px; background: #222; border-radius: 12px; }
.el-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.el-tag { font: 600 12px/1 ${MONO}; color: #f2f2f2; }
.el-slot { padding: 3px 6px; border-radius: 6px; background: rgba(77,125,255,.16); color: #a9c0ff; font: 500 10.5px/1 ${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.mini { margin-left: auto; flex: none; height: 24px; padding: 0 8px; border-radius: 7px; font-size: 11.5px; color: #a3a3a3; }
.mini:hover:not(:disabled) { background: #2e2e2e; color: #f2f2f2; }
.mini:disabled { opacity: .35; cursor: default; }
.el-text { margin-top: 7px; color: #e8e8e8; font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.el-path { margin-top: 3px; color: #6f6f6f; font: 10.5px/1.4 ${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.irow .lbl { width: 56px; flex: none; }
.ctl { flex: 1; min-width: 0; display: flex; justify-content: flex-end; align-items: center; }
.seg { display: flex; flex: 1; gap: 1px; padding: 2px; border-radius: 8px; background: #171717; }
.seg button { flex: 1; min-width: 0; height: 22px; border-radius: 6px; font-size: 11px; color: #8a8a8a; text-align: center; white-space: nowrap; transition: background .12s, color .12s; }
.seg button:hover { color: #ededed; }
.seg button.on { background: #3a3a3a; color: #f2f2f2; box-shadow: 0 1px 1px rgba(0,0,0,.35); }
.changed .seg button.on { background: ${ACCENT}; color: #fff; }

.pick { display: flex; align-items: center; gap: 7px; height: 24px; max-width: 100%; padding: 0 5px 0 7px; border-radius: 7px; color: #f2f2f2; font-size: 12px; transition: background .12s; }
.pick:hover, .pick[aria-expanded="true"] { background: #2e2e2e; }
.pick .sw { width: 14px; height: 14px; border-radius: 4px; }
.pick .t { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pick .muted { color: #8a8a8a; }
.pick .ic { color: #7a7a7a; }

.steps { flex: 1; display: flex; align-items: center; height: 24px; border-radius: 7px; outline: none; }
.steps span { flex: 1 1 0; height: 24px; display: grid; place-items: center; cursor: pointer; }
.steps span::before { content: ""; width: 4px; height: 4px; border-radius: 50%; background: #4a4a4a; transition: background .1s, transform .1s; }
.steps span:hover::before { background: #b0b0b0; transform: scale(1.4); }
.steps span.on { flex: 0 0 auto; padding: 0 1px; }
.steps span.on::before { display: none; }
.steps b { min-width: 20px; height: 18px; padding: 0 5px; border-radius: 9px; background: #3a3a3a; color: #f2f2f2; font: 600 10.5px/18px ${MONO}; text-align: center; }
.changed .steps b { background: ${ACCENT}; color: #fff; }
.steps i { font-style: normal; color: #666; width: 14px; text-align: right; }

.foot { display: flex; align-items: center; gap: 8px; padding: 10px 10px 10px 16px; border-top: 1px solid #222; }
.count { flex: 1; color: #8c8c8c; font-size: 12px; }
.count b { color: #f2f2f2; font-weight: 600; }
.primary { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 13px 0 11px; border-radius: 10px; background: ${ACCENT}; color: #fff; font-weight: 600; font-size: 12.5px; box-shadow: inset 0 1px 0 rgba(255,255,255,.2), 0 1px 2px rgba(0,0,0,.4); transition: background .15s; }
.primary:hover:not(:disabled) { background: #5c89ff; }
.primary:disabled { background: #262626; color: #666; box-shadow: none; cursor: default; }
.primary.ok { background: #1f9d63; }

.menu { position: absolute; z-index: 5; width: 204px; max-height: 300px; overflow-y: auto; padding: 4px; background: #1e1e1e; border-radius: 12px; box-shadow: 0 0 0 1px #2e2e2e, 0 18px 44px rgba(0,0,0,.55); animation: mi .12s ease-out; scrollbar-width: thin; scrollbar-color: #333 transparent; }
@keyframes mi { from { opacity: 0; transform: translateY(-3px); } }
.mi { display: flex; align-items: center; gap: 8px; width: 100%; height: 28px; padding: 0 8px; border-radius: 8px; font-size: 12px; color: #e6e6e6; }
.mi:hover, .mi:focus-visible { background: #2c2c2c; outline: none; }
.mi .sw { width: 14px; height: 14px; border-radius: 4px; }
.mi .hint { margin-left: auto; color: #6f6f6f; font: 10.5px/1 ${MONO}; }
.mi .ck { margin-left: auto; color: ${ACCENT}; }
.mi .hint + .ck { margin-left: 6px; }

.modal { position: absolute; inset: 0; z-index: 6; display: flex; flex-direction: column; gap: 10px; padding: 14px; background: rgba(14,14,14,.94); }
.modal p { margin: 0; color: #bbb; font-size: 12px; }
.modal textarea { flex: 1; resize: none; padding: 10px; border-radius: 10px; border: 0; outline: none; background: #0b0b0b; box-shadow: inset 0 0 0 1px #2a2a2a; color: #e6e6e6; font: 11.5px/1.5 ${MONO}; }

@media (prefers-reduced-motion: reduce) { .panel, .menu { animation: none; } .tabs::before { transition: none; } }
.hl { position: fixed; pointer-events: none; outline: 2px solid ${ACCENT}; background: rgba(77,125,255,.08); }
.hl.sel { background: none; }
.chip { position: absolute; left: -2px; bottom: calc(100% + 5px); padding: 4px 6px; border-radius: 6px; background: ${ACCENT}; color: #fff; font: 600 11px/1 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; white-space: nowrap; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
.chip small { font-weight: 500; opacity: .75; margin-left: 4px; }
.hl.below .chip { bottom: auto; top: calc(100% + 5px); }
`;

/** Tiny DOM builder. */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const icon = (name) => h('span', { class: 'ic', html: ICON[name] });
const round = (n) => Math.round(n * 100) / 100;

// Any CSS color -> [r, g, b, a] via a canvas round-trip (handles oklch, color-mix, names...).
const cv = document.createElement('canvas');
cv.width = cv.height = 1;
const cx = cv.getContext('2d', { willReadFrequently: true });
function rgba(color) {
  if (!color || !cx || !CSS.supports('color', color)) return null;
  cx.clearRect(0, 0, 1, 1);
  cx.fillStyle = color;
  cx.fillRect(0, 0, 1, 1);
  return Array.from(cx.getImageData(0, 0, 1, 1).data);
}
function toHex(color) {
  const c = rgba(color);
  return c ? '#' + c.slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('') : null;
}
function colorKey(color) {
  const c = rgba(color);
  return !c ? null : c[3] === 0 ? 'transparent' : c.join(',');
}

function meaningfulClass(el) {
  return Array.from(el.classList || []).find((c) => !/[:[\]/()!@]/.test(c)) || '';
}
function hop(el) {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `${tag}#${el.id}`;
  const c = meaningfulClass(el);
  return c ? `${tag}.${c}` : tag;
}
function elPath(el) {
  const hops = [];
  for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) hops.unshift(hop(n));
  return hops.slice(-4).join(' > ');
}
function shortDesc(el) {
  return el.getAttribute('data-slot') || hop(el);
}
function tagDesc(el) {
  const tag = el.tagName.toLowerCase();
  const slot = el.getAttribute('data-slot');
  const c = meaningfulClass(el);
  return `<${tag}${slot ? ` data-slot="${slot}"` : el.id ? ` id="${el.id}"` : c ? ` class="${c}"` : ''}>`;
}
function snippet(el) {
  const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  return t.length > 40 ? t.slice(0, 39).trimEnd() + '…' : t;
}
function nearestStep(n) {
  return SCALE.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
}
function isEditable(t) {
  if (!t || !t.tagName) return false;
  if (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return true;
  return t.tagName === 'INPUT' && !['range', 'color', 'checkbox', 'radio', 'button', 'submit'].includes(t.type);
}

let instance = null;

/**
 * Mount the Tint editor overlay.
 * @param {{ root?: HTMLElement, open?: boolean, tab?: 'theme'|'design', position?: 'right'|'left' }} [options]
 * @returns {() => void} unmount
 */
export function mount(options = {}) {
  if (instance) {
    if (options.open) instance.setOpen(true);
    return instance.unmount;
  }
  const root = options.root || document.documentElement;
  const S = { open: !!options.open, tab: options.tab === 'design' ? 'design' : 'theme', selecting: false, selected: null, hover: null, copied: 0 };

  const tokOrig = new Map(); // name -> { inline, prio, value } captured at mount
  const tokSet = new Map(); // name -> overridden value
  const recs = new WeakMap(); // el -> { orig: style attr | null, vals: Map<key, value> }
  const order = []; // elements in first-change order
  const detected = new WeakMap(); // el -> computed initial state
  const undo = [];
  const cleanups = [];
  const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); cleanups.push(() => t.removeEventListener(ev, fn, opt)); };

  const readTok = (name) => getComputedStyle(root).getPropertyValue('--' + name).trim();
  for (const name of [...COLOR_TOKENS, ...NUM_TOKENS]) {
    tokOrig.set(name, { inline: root.style.getPropertyValue('--' + name), prio: root.style.getPropertyPriority('--' + name), value: readTok(name) });
  }

  // ---- DOM ----
  const host = document.createElement('tint-devtools');
  host.setAttribute('style', 'all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483000;');
  const shadow = host.attachShadow({ mode: 'open' });
  const ui = h('div', { class: 'ui' + (options.position === 'left' ? ' left' : '') });
  const hoverBox = h('div', { class: 'hl', hidden: true }, h('div', { class: 'chip' }));
  const selBox = h('div', { class: 'hl sel', hidden: true }, h('div', { class: 'chip' }));
  const pill = h('button', { class: 'pill', 'aria-label': 'Open Tint editor (Alt+T)', title: 'Tint (Alt+T)', onclick: () => setOpen(true) });
  const undoBtn = h('button', { class: 'ib', title: 'Undo (⌘Z)', 'aria-label': 'Undo', onclick: () => undoLast() }, icon('undo'));
  const tabs = h('div', { class: 'tabs', role: 'tablist' },
    h('button', { role: 'tab', 'data-f': 'tab-theme', onclick: () => setTab('theme') }, 'Theme'),
    h('button', { role: 'tab', 'data-f': 'tab-design', onclick: () => setTab('design') }, 'Design'));
  const body = h('div', { class: 'body' });
  const count = h('div', { class: 'count' });
  const copyBtn = h('button', { class: 'primary', onclick: () => copy() });
  const menu = h('div', { class: 'menu', hidden: true, role: 'menu' });
  const modal = h('div', { class: 'modal', hidden: true });
  const panel = h('section', { class: 'panel', tabindex: '-1', 'aria-label': 'Tint editor' },
    h('div', { class: 'head' },
      h('div', { class: 'brand' }, icon('palette'), 'Tint', h('small', null, 'dev')),
      undoBtn,
      h('button', { class: 'ib', title: 'Close (Alt+T)', 'aria-label': 'Close', onclick: () => setOpen(false) }, icon('close'))),
    tabs, body,
    h('div', { class: 'foot' }, count, copyBtn),
    menu, modal);
  const style = document.createElement('style');
  style.textContent = STYLES;
  ui.append(hoverBox, selBox, pill, panel);
  shadow.append(style, ui);
  document.body.appendChild(host);

  // Length probe: lives in the shadow root when it inherits from root, else inside root.
  const probe = document.createElement('div');
  probe.setAttribute('style', 'position:absolute;visibility:hidden;pointer-events:none;top:0;left:0;height:0;padding:0;border:0;box-sizing:content-box;');
  function px(expr) {
    if (!probe.isConnected) {
      (root.contains(host) ? shadow : root).appendChild(probe);
      queueMicrotask(() => probe.remove());
    }
    probe.style.width = '';
    probe.style.width = expr;
    const w = getComputedStyle(probe).width;
    return w.endsWith('px') ? parseFloat(w) : NaN;
  }
  const tokPx = (name) => (readTok(name) ? px(`var(--${name})`) : NaN);
  function tokNum(name, unit) {
    const raw = readTok(name);
    if (!raw) return NaN;
    if (unit === 'px') return round(tokPx(name));
    if (unit === 'ms') return /ms$/.test(raw) ? parseFloat(raw) : /s$/.test(raw) ? parseFloat(raw) * 1000 : parseFloat(raw);
    return parseFloat(raw);
  }

  // ---- theme tokens ----
  function applyTok(name, value) {
    if (value === undefined) {
      tokSet.delete(name);
      const o = tokOrig.get(name);
      if (o && o.inline) root.style.setProperty('--' + name, o.inline, o.prio);
      else root.style.removeProperty('--' + name);
    } else {
      tokSet.set(name, value);
      root.style.setProperty('--' + name, value);
    }
  }
  function setTok(name, value, live) {
    const top = undo[undo.length - 1];
    if (!(live && top && top.t === 'tok' && top.name === name && top.live)) undo.push({ t: 'tok', name, prev: tokSet.get(name), live });
    applyTok(name, value);
  }
  function sealLive() {
    const top = undo[undo.length - 1];
    if (top) top.live = false;
  }

  // ---- element edits ----
  function recOf(el) {
    let r = recs.get(el);
    if (!r) { r = { orig: el.getAttribute('style'), vals: new Map() }; recs.set(el, r); order.push(el); }
    return r;
  }
  function applyEl(el) {
    const r = recs.get(el);
    if (!r) return;
    if (r.orig == null) el.removeAttribute('style'); else el.setAttribute('style', r.orig);
    for (const [k, v] of r.vals) for (const [p, val] of Object.entries(KEYS[k].css(v))) el.style.setProperty(p, val);
  }
  function setVal(el, key, v) {
    const r = recOf(el);
    if (v === undefined) r.vals.delete(key); else r.vals.set(key, v);
    applyEl(el);
  }
  function change(key, v) {
    const el = S.selected;
    if (!el) return;
    undo.push({ t: 'el', el, key, prev: recOf(el).vals.get(key) });
    setVal(el, key, v);
    render();
  }
  function revertEl(el) {
    const r = recs.get(el);
    if (!r || !r.vals.size) return;
    undo.push({ t: 'elAll', el, prev: new Map(r.vals) });
    r.vals.clear();
    applyEl(el);
    render();
  }
  function undoLast() {
    const u = undo.pop();
    if (!u) return;
    if (u.t === 'tok') applyTok(u.name, u.prev);
    else if (u.t === 'toks') for (const [n, v] of u.prev) applyTok(n, v);
    else if (u.t === 'el') { setVal(u.el, u.key, u.prev); if (u.el.isConnected) select(u.el); }
    else if (u.t === 'elAll') { recOf(u.el).vals = new Map(u.prev); applyEl(u.el); if (u.el.isConnected) select(u.el); }
    render();
  }
  const liveEls = () => order.filter((el) => el.isConnected && recs.get(el).vals.size);
  const changeCount = () => liveEls().reduce((n, el) => n + recs.get(el).vals.size, 0) + tokSet.size;

  // ---- detection of an element's current state ----
  function detect(el) {
    const cs = getComputedStyle(el);
    const tokKeys = COLOR_TOKENS.map((t) => [t, colorKey(readTok(t))]).filter(([, k]) => k);
    const matchColor = (c, prefer) => {
      const k = colorKey(c);
      if (!k) return null;
      if (k === 'transparent') return 'none';
      const hit = tokKeys.find(([t, tk]) => t === prefer && tk === k) || tokKeys.find(([, tk]) => tk === k);
      return hit ? hit[0] : 'custom';
    };
    const near = (a, b) => Math.abs(a - b) < 0.6;
    const unit = tokPx('unit');
    const step = (...sides) => {
      const v = sides.map((s) => (s === 'normal' ? 0 : parseFloat(s)));
      if (v.some(isNaN) || v.some((x) => !near(x, v[0])) || !(unit > 0)) return null;
      return nearestStep(v[0] / unit);
    };
    const bw = cs.borderTopStyle === 'none' ? 0 : parseFloat(cs.borderTopWidth) || 0;
    const bwTok = tokPx('border-width');
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const R = tokPx('radius');
    const radii = { none: 0, sm: R * 0.5, md: R * 0.75, lg: R, xl: tokPx('radius-card'), pill: tokPx('pill') };
    let radius = Object.keys(radii).find((k) => near(rad, radii[k])) || 'custom';
    if (radius === 'custom' && rad >= 999) radius = 'pill';
    let shadow = 'custom';
    if (cs.boxShadow === 'none') shadow = 'none';
    else for (const s of ['sm', 'md', 'lg']) {
      if (!readTok('ui-shadow-' + s)) continue;
      probe.style.boxShadow = `var(--ui-shadow-${s})`;
      px('0px');
      if (getComputedStyle(probe).boxShadow === cs.boxShadow) shadow = s;
      probe.style.boxShadow = '';
    }
    const fs = parseFloat(cs.fontSize);
    const fw = parseFloat(cs.fontWeight);
    const display = cs.display;
    const fill = matchColor(cs.backgroundColor);
    return {
      fill,
      text: (() => { const m = matchColor(cs.color, fill + '-foreground'); return m === 'none' ? 'custom' : m; })(),
      strokeW: bw === 0 ? '0' : near(bw, bwTok) ? '1' : near(bw, bwTok * 2) ? '2' : 'custom',
      strokeC: bw === 0 ? null : (() => { const m = matchColor(cs.borderTopColor); return m === 'none' ? 'custom' : m; })(),
      radius,
      shadow,
      padding: step(cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft),
      margin: step(cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft),
      gap: /flex|grid/.test(display) ? step(cs.rowGap, cs.columnGap) : null,
      size: SIZES.find((s) => near(fs, tokPx('size-' + s))) || 'custom',
      weight: Object.keys(WEIGHT_VAR).find((w) => readTok(WEIGHT_VAR[w]) && parseFloat(readTok(WEIGHT_VAR[w])) === fw) || 'custom',
    };
  }

  // ---- select mode ----
  const inside = (e) => e.composedPath().includes(host);
  const pick = (e) => {
    let t = e.target;
    if (!(t instanceof Element) || t === document.documentElement || t === host) return null;
    if (t instanceof SVGElement && t.ownerSVGElement) t = t.closest('svg') || t;
    return t;
  };
  function place(box, el) {
    if (!el || !el.isConnected || !S.open) { box.hidden = true; return; }
    const r = el.getBoundingClientRect();
    box.hidden = false;
    box.style.left = r.left + 'px';
    box.style.top = r.top + 'px';
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
    box.style.borderRadius = getComputedStyle(el).borderTopLeftRadius;
    box.classList.toggle('below', r.top < 28);
    const chip = box.firstChild;
    chip.textContent = shortDesc(el);
    chip.append(h('small', null, `${Math.round(r.width)}×${Math.round(r.height)}`));
  }
  const onMove = (e) => {
    if (inside(e)) { S.hover = null; hoverBox.hidden = true; return; }
    S.hover = pick(e);
    place(hoverBox, S.hover);
  };
  const block = (e) => {
    if (inside(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  };
  const onClick = (e) => {
    if (inside(e)) return;
    block(e);
    const t = pick(e);
    stopSelect();
    if (t) select(t);
  };
  const selectListeners = [['pointermove', onMove], ['click', onClick], ['pointerdown', block], ['pointerup', block], ['mousedown', block], ['mouseup', block], ['dblclick', block], ['auxclick', block], ['contextmenu', block]];
  function startSelect() {
    if (S.selecting) return;
    S.selecting = true;
    S.tab = 'design';
    if (!S.open) setOpen(true);
    for (const [ev, fn] of selectListeners) window.addEventListener(ev, fn, true);
    render();
  }
  function stopSelect() {
    if (!S.selecting) return;
    S.selecting = false;
    for (const [ev, fn] of selectListeners) window.removeEventListener(ev, fn, true);
    S.hover = null;
    hoverBox.hidden = true;
    render();
  }
  let raf = 0;
  function loop() {
    if (S.selected && !S.selected.isConnected) { S.selected = null; render(); }
    const show = S.open && S.tab === 'design' && S.selected;
    place(selBox, show ? S.selected : null);
    // ponytail: per-frame rect read keeps the outline glued through any layout change; cheap for one element.
    raf = show ? requestAnimationFrame(loop) : 0;
  }
  function select(el) {
    if (!detected.has(el)) detected.set(el, detect(el));
    S.selected = el;
    S.tab = 'design';
    render();
    if (!raf) loop();
  }

  // ---- copy ----
  function prompt() {
    const lines = ['Apply these UI changes. Use the Tailwind classes given; they map to the theme tokens in theme.css. Keep everything else as is.'];
    const els = liveEls();
    if (els.length) {
      lines.push('', '## Elements');
      els.forEach((el, i) => {
        const snip = snippet(el);
        lines.push(`${i + 1}. \`${tagDesc(el)}\`${snip ? ` "${snip}"` : ''} (${elPath(el)})`);
        for (const [k, v] of recs.get(el).vals) lines.push(`   - ${KEYS[k].label} → \`${KEYS[k].cls(v)}\``);
      });
    }
    if (tokSet.size) {
      const dark = document.documentElement.classList.contains('dark') || root.classList.contains('dark');
      lines.push('', `## Theme tokens (${dark ? 'dark' : 'light'} mode)`);
      for (const [n, v] of tokSet) lines.push(`- \`--${n}\`: ${(tokOrig.get(n) || {}).value || 'unset'} → ${v}`);
    }
    return lines.join('\n') + '\n';
  }
  let copiedTimer = 0;
  async function copy() {
    const text = prompt();
    try {
      await navigator.clipboard.writeText(text);
      S.copied = 1;
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => { S.copied = 0; renderChrome(); }, 1400);
      renderChrome();
    } catch {
      showModal(text);
    }
  }
  function showModal(text) {
    const ta = h('textarea', { readonly: true, spellcheck: 'false' });
    ta.value = text;
    modal.replaceChildren(
      h('p', null, 'Clipboard is unavailable here. Copy the prompt below:'),
      ta,
      h('button', { class: 'primary', style: 'justify-content:center', onclick: () => { modal.hidden = true; } }, 'Done'));
    modal.hidden = false;
    ta.focus();
    ta.select();
  }

  // ---- menu ----
  function openMenu(anchor, opts, cur, onPick) {
    if (!menu.hidden && menu._anchor === anchor) return closeMenu();
    closeMenu();
    menu._anchor = anchor;
    anchor.setAttribute('aria-expanded', 'true');
    menu.replaceChildren(...opts.map((o) => h('button', { class: 'mi', role: 'menuitem', onclick: () => { closeMenu(); onPick(o.v); } },
      o.swatch !== undefined ? h('span', { class: 'sw' + (o.swatch ? '' : ' none'), style: o.swatch ? `background:${o.swatch}` : null }) : null,
      o.label,
      o.hint ? h('span', { class: 'hint' }, o.hint) : null,
      o.v === cur ? h('span', { class: 'ck ic', html: ICON.check }) : null)));
    menu.hidden = false;
    const p = panel.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    const mh = menu.offsetHeight;
    let top = a.bottom - p.top + 4;
    if (top + mh > p.height - 8) top = Math.max(8, a.top - p.top - mh - 4);
    menu.style.top = top + 'px';
    menu.style.right = Math.max(8, p.right - a.right) + 'px';
    const curEl = menu.querySelector('.ck');
    (curEl ? curEl.parentElement : menu.firstChild)?.focus({ preventScroll: true });
    curEl?.parentElement.scrollIntoView({ block: 'nearest' });
  }
  function closeMenu() {
    if (menu._anchor) menu._anchor.setAttribute('aria-expanded', 'false');
    menu._anchor = null;
    menu.hidden = true;
  }

  // ---- render ----
  const section = (title, rows, aside) => h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, title, aside ? h('span', null, aside) : null), h('div', { class: 'rows' }, rows));

  function colorRow(name) {
    const raw = readTok(name);
    const hex = toHex(raw);
    const sw = h('span', { class: 'sw' + (hex ? '' : ' none'), style: hex ? `background:${hex}` : null });
    const val = h('span', { class: 'val' }, hex || '—');
    const row = h('div', { class: 'row crow' + (tokSet.has(name) ? ' changed' : ''), title: raw ? `--${name}: ${raw}` : `--${name} is not set` },
      h('button', { class: 'dot', title: 'Reset', 'aria-label': `Reset ${name}`, onclick: () => { setTok(name, undefined); render(); } }),
      h('span', { class: 'lbl' }, name), sw, val,
      h('input', {
        type: 'color', value: hex || '#000000', 'aria-label': name, 'data-f': 'c-' + name,
        oninput: (e) => {
          const v = e.target.value;
          setTok(name, v, true);
          sw.className = 'sw';
          sw.style.background = v;
          val.textContent = v;
          row.classList.add('changed');
          renderChrome();
        },
        onchange: sealLive,
      }));
    return row;
  }
  function numRow([name, label, min, max, step, unit]) {
    const v = tokNum(name, unit);
    const ok = !isNaN(v);
    const range = h('input', { type: 'range', min, max, step, value: ok ? v : min, 'aria-label': label, 'data-f': 'n-' + name });
    const out = h('span', { class: 'val' }, ok ? `${round(v)}${unit}` : '—');
    const fill = (x) => range.style.setProperty('--p', ((x - min) / (max - min)) * 100 + '%');
    fill(ok ? Math.min(max, Math.max(min, v)) : min);
    const row = h('div', { class: 'row nrow' + (tokSet.has(name) ? ' changed' : ''), title: `--${name}` },
      h('button', { class: 'dot', title: 'Reset', 'aria-label': `Reset ${label}`, onclick: () => { setTok(name, undefined); render(); } }),
      h('span', { class: 'lbl' }, label), range, out);
    range.addEventListener('input', () => {
      const x = +range.value;
      setTok(name, `${x}${unit}`, true);
      out.textContent = `${round(x)}${unit}`;
      fill(x);
      row.classList.add('changed');
      renderChrome();
    });
    range.addEventListener('change', sealLive);
    return row;
  }
  function themeTab() {
    const n = (names) => names.filter((t) => tokSet.has(t)).length;
    const out = [section('Color', COLOR_TOKENS.map(colorRow), n(COLOR_TOKENS) ? `${n(COLOR_TOKENS)} edited` : '')];
    for (const [title, defs] of NUM_SECTIONS) {
      const k = n(defs.map((d) => d[0]));
      out.push(section(title, defs.map(numRow), k ? `${k} edited` : ''));
    }
    out.push(h('button', {
      class: 'wide', disabled: !tokSet.size,
      onclick: () => { undo.push({ t: 'toks', prev: new Map(tokSet) }); for (const name of [...tokSet.keys()]) applyTok(name, undefined); render(); },
    }, 'Reset all tokens'));
    return out;
  }

  function designTab() {
    const out = [h('button', { class: 'select' + (S.selecting ? ' on' : ''), 'data-f': 'select', onclick: () => (S.selecting ? stopSelect() : startSelect()) },
      icon('cursor'), S.selecting ? 'Click an element…' : 'Select element', h('kbd', null, S.selecting ? 'Esc' : 'S'))];
    const el = S.selected;
    if (!el) {
      out.push(h('div', { class: 'empty' }, h('b', null, 'Nothing selected'), 'Pick any element in your app to restyle it with theme tokens.'));
      return out;
    }
    const d = detected.get(el) || {};
    const r = recs.get(el);
    const vals = r ? r.vals : new Map();
    const cur = (k) => (vals.has(k) ? vals.get(k) : d[k]);
    const slot = el.getAttribute('data-slot');
    const snip = snippet(el);
    out.push(h('div', { class: 'el' },
      h('div', { class: 'el-top' },
        h('span', { class: 'el-tag' }, `<${el.tagName.toLowerCase()}>`),
        slot ? h('span', { class: 'el-slot' }, slot) : meaningfulClass(el) ? h('span', { class: 'el-slot' }, '.' + meaningfulClass(el)) : null,
        h('button', { class: 'mini', disabled: !vals.size, onclick: () => revertEl(el) }, 'Revert')),
      snip ? h('div', { class: 'el-text' }, `“${snip}”`) : null,
      el.parentElement && el.parentElement !== document.body ? h('div', { class: 'el-path', title: elPath(el) }, 'in ' + elPath(el.parentElement)) : null));

    const row = (label, key, ctl) => h('div', { class: 'row irow' + (vals.has(key) ? ' changed' : '') },
      h('button', { class: 'dot', title: 'Reset', 'aria-label': `Reset ${label}`, onclick: () => { undo.push({ t: 'el', el, key, prev: vals.get(key) }); setVal(el, key, undefined); render(); } }),
      h('span', { class: 'lbl' }, label), h('div', { class: 'ctl' }, ctl));
    const label = (v) => (v == null ? '–' : v === 'none' ? 'None' : v === 'custom' ? 'Custom' : v);
    const colorOpts = (withNone) => [
      ...(withNone ? [{ v: 'none', label: 'None', swatch: '' }] : []),
      ...COLOR_TOKENS.map((t) => ({ v: t, label: t, swatch: toHex(readTok(t)) || '' })),
    ];
    const menuRow = (lbl, key, opts) => {
      const v = cur(key);
      const o = opts.find((x) => x.v === v);
      const btn = h('button', { class: 'pick', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'data-f': 'm-' + key },
        o && o.swatch !== undefined ? h('span', { class: 'sw' + (o.swatch ? '' : ' none'), style: o.swatch ? `background:${o.swatch}` : null }) : null,
        h('span', { class: 't' + (o ? '' : ' muted') }, o ? o.label : label(v)),
        icon('chev'));
      btn.addEventListener('click', () => openMenu(btn, opts, v, (nv) => change(key, nv)));
      return row(lbl, key, btn);
    };
    const segRow = (lbl, key, opts) => row(lbl, key, h('div', { class: 'seg', role: 'radiogroup', 'aria-label': lbl },
      opts.map(([v, text]) => h('button', { role: 'radio', 'aria-checked': String(cur(key) === v), class: cur(key) === v ? 'on' : null, title: KEYS[key].cls(v), 'data-f': `s-${key}-${v}`, onclick: () => change(key, v) }, text))));
    const stepRow = (lbl, key) => {
      const v = cur(key);
      const idx = SCALE.indexOf(v);
      const steps = h('div', { class: 'steps', tabindex: '0', role: 'slider', 'aria-label': lbl, 'aria-valuetext': v == null ? 'unchanged' : String(v), 'data-f': 'st-' + key },
        SCALE.map((n) => (n === v ? h('span', { class: 'on', title: KEYS[key].cls(n) }, h('b', null, String(n))) : h('span', { title: KEYS[key].cls(n), onclick: () => change(key, n) }))),
        idx < 0 ? h('i', null, '–') : null);
      steps.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const i = idx < 0 ? (e.key === 'ArrowRight' ? -1 : SCALE.length) : idx;
        const ni = Math.max(0, Math.min(SCALE.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        if (SCALE[ni] !== v) change(key, SCALE[ni]);
      });
      return row(lbl, key, steps);
    };

    out.push(section('Color', [menuRow('Fill', 'fill', colorOpts(true)), menuRow('Text', 'text', colorOpts(false))]));
    out.push(section('Stroke', [segRow('Width', 'strokeW', [['0', 'None'], ['1', '1×'], ['2', '2×']]), menuRow('Color', 'strokeC', colorOpts(false))]));
    out.push(section('Shape', [segRow('Radius', 'radius', [['none', '0'], ['sm', 'sm'], ['md', 'md'], ['lg', 'lg'], ['xl', 'xl'], ['pill', 'pill']])]));
    out.push(section('Elevation', [segRow('Shadow', 'shadow', [['none', 'None'], ['sm', 'sm'], ['md', 'md'], ['lg', 'lg']])]));
    out.push(section('Spacing', [stepRow('Padding', 'padding'), stepRow('Margin', 'margin'), stepRow('Gap', 'gap')]));
    out.push(section('Type', [
      menuRow('Size', 'size', SIZES.map((s) => { const p = tokPx('size-' + s); return { v: s, label: s, hint: isNaN(p) ? '—' : round(p) + 'px' }; })),
      segRow('Weight', 'weight', [['normal', 'Normal'], ['medium', 'Medium'], ['strong', 'Strong']]),
    ]));
    return out;
  }

  function renderChrome() {
    const n = changeCount();
    count.replaceChildren(...(n ? [h('b', null, String(n)), n === 1 ? ' change' : ' changes'] : ['No changes yet']));
    copyBtn.disabled = !n;
    copyBtn.className = 'primary' + (S.copied ? ' ok' : '');
    copyBtn.replaceChildren(h('span', { class: 'ic', html: S.copied ? ICON.check : ICON.copy }), S.copied ? 'Copied' : 'Copy changes');
    undoBtn.disabled = !undo.length;
    pill.replaceChildren(icon('palette'), 'Tint', ...(n ? [h('span', { class: 'badge' }, String(n))] : []));
  }
  function render() {
    pill.hidden = S.open;
    panel.hidden = !S.open;
    closeMenu();
    if (!S.open) { renderChrome(); place(selBox, null); cancelAnimationFrame(raf); raf = 0; return; }
    const focused = shadow.activeElement && shadow.activeElement.getAttribute('data-f');
    tabs.classList.toggle('d', S.tab === 'design');
    for (const b of tabs.children) b.setAttribute('aria-selected', String(b.textContent.toLowerCase() === S.tab));
    const scroll = body.scrollTop;
    try {
      body.replaceChildren(...(S.tab === 'theme' ? themeTab() : designTab()));
    } catch (err) {
      body.replaceChildren(h('div', { class: 'empty' }, h('b', null, 'Something went wrong'), String(err && err.message || err)));
    }
    body.scrollTop = scroll;
    renderChrome();
    if (focused) shadow.querySelector(`[data-f="${focused}"]`)?.focus({ preventScroll: true });
    place(selBox, S.tab === 'design' ? S.selected : null);
    if (S.selected && S.tab === 'design' && !raf) loop();
  }
  function setOpen(v) {
    S.open = v;
    if (!v) stopSelect();
    render();
    if (v) panel.focus({ preventScroll: true });
  }
  function setTab(t) {
    S.tab = t;
    if (t !== 'design') stopSelect();
    body.scrollTop = 0;
    render();
  }

  // ---- global events ----
  on(window, 'keydown', (e) => {
    const t = e.composedPath()[0];
    const inPanel = e.composedPath().includes(host);
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyT') { e.preventDefault(); setOpen(!S.open); return; }
    if (e.key === 'Escape') {
      if (!modal.hidden) { modal.hidden = true; e.preventDefault(); return; }
      if (!menu.hidden) { closeMenu(); e.preventDefault(); return; }
      if (S.selecting) { e.preventDefault(); e.stopPropagation(); stopSelect(); return; }
      return;
    }
    if (!S.open) return;
    if (inPanel && (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isEditable(t)) {
      e.preventDefault();
      undoLast();
      return;
    }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 's' && !isEditable(t)) {
      e.preventDefault();
      startSelect();
    }
  }, true);
  on(shadow, 'pointerdown', (e) => {
    if (!menu.hidden && !e.composedPath().includes(menu) && !e.composedPath().includes(menu._anchor)) closeMenu();
  });
  on(window, 'resize', () => place(selBox, S.tab === 'design' ? S.selected : null));

  function unmount() {
    stopSelect();
    cancelAnimationFrame(raf);
    clearTimeout(copiedTimer);
    for (const el of order) { const r = recs.get(el); if (r) { r.vals.clear(); applyEl(el); } }
    for (const name of [...tokSet.keys()]) applyTok(name, undefined);
    for (const c of cleanups) c();
    probe.remove();
    host.remove();
    instance = null;
  }

  instance = { unmount, setOpen, select, render };
  render();
  return unmount;
}

/** Testing hook: select an element programmatically on the mounted instance. */
export function selectElement(el) {
  instance?.select(el);
}
