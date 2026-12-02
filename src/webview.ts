import { ParsedLdf } from './parser';

export function getLdfWebviewContent(parsed: ParsedLdf, fileName: string, editable = true, baselineDiff?: unknown): string {
  const payload = JSON.stringify({ fileName, ...parsed, baselineDiff }).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
<style>
  :root { color-scheme: dark light; }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    font-family: var(--vscode-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
    font-size: 12px;
    background: var(--vscode-editor-background, #1e1e1e);
    color: var(--vscode-editor-foreground, #d4d4d4);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .mono { font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, monospace); }
  #toolbar {
    display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
    padding: 8px 12px;
    background: var(--vscode-editorWidget-background, #252526);
    border-bottom: 1px solid var(--vscode-panel-border, #3c3c3c);
    flex: 0 0 auto;
  }
  #title { font-weight: 600; font-size: 13px; margin-right: 4px; }
  input[type="text"], input[type="number"], select, button {
    background: var(--vscode-input-background, #3c3c3c);
    color: var(--vscode-input-foreground, #d4d4d4);
    border: 1px solid var(--vscode-input-border, #555);
    padding: 3px 6px; border-radius: 3px; font: inherit;
  }
  input[type="text"]:focus, input[type="number"]:focus, select:focus {
    outline: 1px solid var(--vscode-focusBorder, #007fd4);
    outline-offset: -1px;
  }
  #search { width: 220px; }
  button { cursor: pointer; }
  button:hover { filter: brightness(1.15); }
  button.primary {
    background: var(--vscode-button-background, #0e639c);
    color: var(--vscode-button-foreground, #fff);
    border-color: var(--vscode-button-background, #0e639c);
  }
  button.danger { color: #f48771; border-color: rgba(244, 135, 113, 0.4); }
  .right { margin-left: auto; display: inline-flex; gap: 8px; align-items: center; }
  #tabs {
    display: flex; gap: 2px; padding: 6px 12px 0;
    background: var(--vscode-editorWidget-background, #252526);
    border-bottom: 1px solid var(--vscode-panel-border, #3c3c3c);
    flex: 0 0 auto;
  }
  .tab {
    padding: 6px 12px; border: 1px solid transparent; border-bottom: none;
    border-radius: 4px 4px 0 0; background: transparent;
    color: var(--vscode-descriptionForeground, #999); cursor: pointer;
  }
  .tab:hover { color: var(--vscode-editor-foreground, #d4d4d4); }
  .tab.active {
    background: var(--vscode-editor-background, #1e1e1e);
    color: var(--vscode-editor-foreground, #fff);
    border-color: var(--vscode-panel-border, #3c3c3c);
    font-weight: 600;
  }
  .badge {
    display: inline-block; margin-left: 5px; padding: 0 5px;
    border-radius: 8px; font-size: 10px;
    background: rgba(128,128,128,0.22);
  }
  #content { flex: 1 1 auto; overflow: auto; padding: 12px; }
  .cards {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 10px; margin-bottom: 14px;
  }
  .card {
    background: var(--vscode-editorWidget-background, #252526);
    border: 1px solid var(--vscode-panel-border, #3c3c3c);
    border-radius: 5px; padding: 10px 12px;
  }
  .card-title { font-weight: 600; font-size: 11px; color: var(--vscode-descriptionForeground, #999); margin-bottom: 6px; text-transform: uppercase; }
  .kv { display: grid; grid-template-columns: 110px 1fr; gap: 6px; align-items: center; margin-bottom: 4px; }
  .kv input { width: 100%; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th, td {
    text-align: left; padding: 5px 6px;
    border-bottom: 1px solid var(--vscode-panel-border, #2d2d2d);
    vertical-align: middle;
  }
  th {
    position: sticky; top: 0; z-index: 1;
    background: var(--vscode-editorWidget-background, #252526);
    color: var(--vscode-descriptionForeground, #aaa);
    font-weight: 600; font-size: 11px;
  }
  td input, td select { width: 100%; min-width: 60px; }
  .num { text-align: center; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .sec-name { color: var(--vscode-symbolIcon-structForeground, #c586c0); font-weight: 600; }
  .val-hex { color: var(--vscode-textLink-foreground, #569cd6); }
  .val-node { color: var(--vscode-symbolIcon-structForeground, #c586c0); font-weight: 600; }
  .val-warn { color: var(--vscode-editorWarning-foreground, #cca700); }
  .val-good { color: var(--vscode-charts-green, #6a9955); font-weight: 600; }
  .val-num { color: var(--vscode-debugTokenExpression-number, #b5cea8); }
  .pill {
    display: inline-block; padding: 1px 6px; border-radius: 3px; font-size: 10px;
    background: rgba(86, 156, 214, 0.16); color: var(--vscode-textLink-foreground, #9cdcfe);
  }
  .bit-grid {
    display: grid; grid-template-columns: repeat(8, 1fr); gap: 2px;
    margin-top: 6px; max-width: 680px;
  }
  .bit-cell {
    padding: 3px 4px; border-radius: 3px; font-size: 10px; text-align: center;
    background: rgba(86, 156, 214, 0.15); border: 1px solid rgba(86, 156, 214, 0.35);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .bit-empty {
    background: rgba(128,128,128,0.08); border: 1px dashed rgba(128,128,128,0.25); color: #777;
  }
  .muted { color: var(--vscode-descriptionForeground, #888); }
  .section-bar { display: flex; justify-content: space-between; align-items: center; margin: 10px 0 8px; }
  h3 { margin: 0; font-size: 13px; }
  .copyable { cursor: pointer; }
  .copyable:hover { text-decoration: underline; }
  #toast {
    position: fixed; bottom: 18px; right: 18px; padding: 4px 10px;
    background: var(--vscode-notifications-background, #333);
    color: var(--vscode-notifications-foreground, #fff);
    border: 1px solid var(--vscode-focusBorder, #007fd4);
    border-radius: 3px; font-size: 11px; opacity: 0; pointer-events: none; transition: opacity 0.15s;
  }
  #toast.show { opacity: 1; }
  .ldf-codec { margin-top:8px; display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .ldf-codec input.ldf-pay { width:260px; }
  .ldf-out { width:100%; display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; }
  .ldf-sv { display:inline-flex; gap:4px; align-items:center; }
  .ldf-sv input { width:70px; }
  .sch-timeline { display:flex; height:22px; border-radius:4px; overflow:hidden; margin-top:8px; border:1px solid var(--vscode-panel-border,#3c3c3c); }
  .sch-slot { display:flex; align-items:center; justify-content:center; font-size:9px; color:#fff; overflow:hidden; white-space:nowrap; min-width:2px; }
  .bit-matrix { display:grid; grid-template-columns:repeat(16,1fr); gap:1px; margin-top:6px; max-width:680px; }
  .bit-mx { height:14px; border-radius:2px; font-size:8px; display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .bit-mx-empty { background:rgba(128,128,128,0.08); }
</style>
</head>
<body>
<div id="toolbar">
  <span id="title" class="mono"></span>
  <input id="search" type="text" placeholder="Filter frames, signals, nodes, schedules...">
  <span class="right">
    <span class="muted" id="syncStatus"></span>
    <button id="expHeaderBtn" type="button">Export C Header</button>
    <button id="expCsvBtn" type="button">Export CSV</button>
    ${editable ? '<button id="toggleEditBtn" type="button">Enable Editing</button>' : '<span class="muted">Read-only analyzer</span>'}
    <button id="openRawBtn" type="button">Edit Raw Text</button>
  </span>
</div>
<div id="tabs"></div>
<div id="content"></div>
<div id="toast"></div>

<script>
const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
let DATA = ${payload};
let activeTab = 'overview';
let editMode = false;
const frameSigs = {};
let collapsedFrames = new Set();
let collapsedSchedules = new Set();

const titleEl = document.getElementById('title');
const searchEl = document.getElementById('search');
const tabsEl = document.getElementById('tabs');
const contentEl = document.getElementById('content');
const syncStatusEl = document.getElementById('syncStatus');
const toggleEditBtn = document.getElementById('toggleEditBtn');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

function generateCHeader() {
  const sigMap = new Map(DATA.signals.map(s => [s.name, s]));
  const lines = [
    '/* Auto-generated by LinMap from ' + DATA.fileName + ' */',
    '#pragma once',
    '#include <stdint.h>',
    '',
  ];
  for (const f of DATA.frames) {
    const up = f.name.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const idHex = '0x' + (f.id >>> 0).toString(16).toUpperCase().padStart(2, '0');
    lines.push('#define LIN_FRAME_ID_' + up + ' ' + idHex + 'u');
    lines.push('#define LIN_FRAME_DLC_' + up + ' ' + f.sizeBytes + 'u');
    for (const fs of f.signals) {
      const sup = fs.name.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      const bits = sigMap.get(fs.name)?.sizeBits ?? fs.sizeBits ?? 8;
      const p = 'LIN_' + up + '_' + sup;
      lines.push('#define ' + p + '_OFFSET ' + fs.offsetBits + 'u');
      lines.push('#define ' + p + '_BITS ' + bits + 'u');
      lines.push('#define ' + p + '_MASK ' + (bits >= 32 ? '0xFFFFFFFFu' : ((2 ** bits) - 1).toString(16).toUpperCase().replace(/^/, '0x') + 'u'));
    }
    lines.push('');
  }
  return lines.join('\\n');
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function syncToDoc() {
  if (!vscode) return;
  syncStatusEl.textContent = 'Modified (Ctrl+S to save)';
  vscode.postMessage({ type: 'applyData', data: DATA });
}

function renderTabs() {
  const tabs = [
    { id: 'overview', label: 'Network & Nodes', count: DATA.nodeAttrs.length || DATA.slaves.length },
    { id: 'frames', label: 'Frames', count: DATA.frames.length },
    { id: 'signals', label: 'Signals', count: DATA.signals.length },
    { id: 'schedules', label: 'Schedule Tables', count: DATA.schedules.length },
    { id: 'encodings', label: 'Encodings', count: DATA.encodings.length },
  ];
  tabsEl.innerHTML = tabs.map(t =>
    '<button class="tab' + (activeTab === t.id ? ' active' : '') + '" data-tab="' + t.id + '">' +
      esc(t.label) + '<span class="badge">' + t.count + '</span>' +
    '</button>'
  ).join('');
}

function renderOverview(q) {
  const m = DATA.master || { name: 'Master', timeBaseMs: 5, jitterMs: 0.1 };
  let html = '';
  if (!editMode) {
    html += '<div class="cards">' +
      '<div class="card"><div class="card-title">Protocol &amp; Speed</div>' +
        '<div class="mono val-hex" style="font-size:15px;font-weight:600;">LIN ' + esc(DATA.protocolVersion || '?') + ' &bull; ' + (DATA.speedKbps ?? '?') + ' kbps</div>' +
        '<div class="muted mono" style="margin-top:4px;">Language ' + esc(DATA.languageVersion || '?') + (DATA.channelName ? ' &bull; ' + esc(DATA.channelName) : '') + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-title">Master Node</div>' +
        '<div class="mono val-good" style="font-size:15px;">' + esc(m.name) + '</div>' +
        '<div class="muted mono" style="margin-top:4px;">Timebase <span class="val-num">' + (m.timeBaseMs ?? '-') + '</span> ms &bull; Jitter <span class="val-num">' + (m.jitterMs ?? '-') + '</span> ms</div>' +
      '</div>' +
      '<div class="card"><div class="card-title">Slaves &amp; Frames</div>' +
        '<div class="mono val-num" style="font-size:15px;font-weight:600;">' + DATA.slaves.length + ' slaves &bull; ' + DATA.frames.length + ' frames</div>' +
        '<div class="muted mono" style="margin-top:4px;">' + DATA.signals.length + ' signals &bull; ' + DATA.schedules.length + ' schedule tables</div>' +
      '</div>' +
    '</div>';
  } else {
    html += '<div class="cards">' +
      '<div class="card"><div class="card-title">LIN Bus Settings</div>' +
        '<div class="kv"><span class="muted">Protocol</span><input class="mono" data-net="protocolVersion" type="text" value="' + esc(DATA.protocolVersion || '2.1') + '"></div>' +
        '<div class="kv"><span class="muted">Language</span><input class="mono" data-net="languageVersion" type="text" value="' + esc(DATA.languageVersion || '2.1') + '"></div>' +
        '<div class="kv"><span class="muted">Speed (kbps)</span><input class="mono" data-net="speedKbps" type="number" step="0.1" value="' + (DATA.speedKbps ?? 19.2) + '"></div>' +
        '<div class="kv"><span class="muted">Channel</span><input class="mono" data-net="channelName" type="text" value="' + esc(DATA.channelName || '') + '"></div>' +
      '</div>' +
      '<div class="card"><div class="card-title">Master &amp; Slaves</div>' +
        '<div class="kv"><span class="muted">Master Name</span><input class="mono" data-master="name" type="text" value="' + esc(m.name) + '"></div>' +
        '<div class="kv"><span class="muted">Timebase (ms)</span><input class="mono" data-master="timeBaseMs" type="number" step="0.1" value="' + (m.timeBaseMs ?? 5) + '"></div>' +
        '<div class="kv"><span class="muted">Jitter (ms)</span><input class="mono" data-master="jitterMs" type="number" step="0.05" value="' + (m.jitterMs ?? 0.1) + '"></div>' +
        '<div class="kv"><span class="muted">Slaves</span><input class="mono" id="slavesInput" type="text" value="' + esc(DATA.slaves.join(', ')) + '"></div>' +
      '</div>' +
    '</div>';
  }

  const attrs = DATA.nodeAttrs
    .map((a, idx) => ({ a, idx }))
    .filter(({ a }) => !q || a.name.toLowerCase().includes(q));

  html += '<div class="section-bar"><h3>Slave Node Attributes</h3></div>';
  if (attrs.length) {
    html += '<table><thead><tr><th>Node</th><th>Protocol</th><th>Configured NAD</th><th>Initial NAD</th><th>Product ID</th><th>Response Error</th><th>P2 min (ms)</th><th>ST min (ms)</th></tr></thead><tbody>';
    for (const { a, idx } of attrs) {
      if (!editMode) {
        html += '<tr>' +
          '<td class="mono val-node">' + esc(a.name) + '</td>' +
          '<td class="mono val-num">' + esc(a.protocol || '-') + '</td>' +
          '<td class="mono val-hex copyable" data-copy="' + esc(a.configuredNad || '') + '">' + esc(a.configuredNad || '-') + '</td>' +
          '<td class="mono val-hex" style="opacity:0.75;">' + esc(a.initialNad || '-') + '</td>' +
          '<td class="mono val-hex">' + esc(a.productId || '-') + '</td>' +
          '<td class="mono val-warn">' + esc(a.responseError || '-') + '</td>' +
          '<td class="mono val-num">' + (a.p2MinMs ?? '-') + '</td>' +
          '<td class="mono val-num">' + (a.stMinMs ?? '-') + '</td>' +
        '</tr>';
      } else {
        html += '<tr>' +
          '<td class="mono sec-name">' + esc(a.name) + '</td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="protocol" type="text" value="' + esc(a.protocol || '2.1') + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="configuredNad" type="text" value="' + esc(a.configuredNad || '') + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="initialNad" type="text" value="' + esc(a.initialNad || '') + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="productId" type="text" value="' + esc(a.productId || '') + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="responseError" type="text" value="' + esc(a.responseError || '') + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="p2MinMs" type="number" value="' + (a.p2MinMs ?? 50) + '"></td>' +
          '<td><input class="mono" data-na="' + idx + '" data-k="stMinMs" type="number" value="' + (a.stMinMs ?? 0) + '"></td>' +
        '</tr>';
      }
    }
    html += '</tbody></table>';
  }

  const extras = (DATA.extraBlocks || []).filter(b => !q || b.keyword.toLowerCase().includes(q) || b.body.toLowerCase().includes(q));
  if (extras.length) {
    html += '<div class="section-bar"><h3>Additional LIN Blocks (' + extras.length + ')</h3></div>';
    for (const b of extras) {
      html += '<div class="card" style="margin-bottom:8px;"><div class="sec-name mono" style="font-size:13px;margin-bottom:4px;">' + esc(b.keyword) + '</div><pre class="mono" style="margin:0;white-space:pre-wrap;font-size:11px;color:var(--vscode-descriptionForeground,#aaa);">' + esc(b.body) + '</pre></div>';
    }
  }
  return html;
}

function renderSignals(q) {
  const encOpts = [''].concat(DATA.encodings.map(e => e.name));
  const rows = DATA.signals
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) =>
      !q || s.name.toLowerCase().includes(q) || s.publisher.toLowerCase().includes(q) ||
      s.subscribers.some(x => x.toLowerCase().includes(q)) || (s.encoding || '').toLowerCase().includes(q)
    );

  let html = '<div class="section-bar"><h3>Signals (' + rows.length + ')</h3>' +
    (editMode ? '<button class="primary" id="addSigBtn" type="button">+ Add Signal</button>' : '') + '</div>';
  if (rows.length > 500) {
    html += '<div class="muted" style="margin-bottom:6px;">Showing 500 of ' + rows.length.toLocaleString() + ' signals (use filter to narrow)</div>';
  }
  html += '<table><thead><tr><th>Name</th><th class="num" style="width:90px;">Size (bits)</th><th style="width:80px;">Init</th><th>Publisher</th><th>Subscribers</th><th>Encoding</th>' + (editMode ? '<th style="width:40px;"></th>' : '') + '</tr></thead><tbody>';
  for (const { s, idx } of rows.slice(0, 500)) {
    if (!editMode) {
      html += '<tr>' +
        '<td class="mono"><strong>' + esc(s.name) + '</strong></td>' +
        '<td class="num mono val-num">' + s.sizeBits + '</td>' +
        '<td class="mono val-num">' + esc(s.initValue) + '</td>' +
        '<td class="mono val-node">' + esc(s.publisher) + '</td>' +
        '<td class="mono muted">' + esc(s.subscribers.join(', ') || '-') + '</td>' +
        '<td class="mono">' + (s.encoding ? '<span class="pill">' + esc(s.encoding) + '</span>' : '<span class="muted">-</span>') + '</td>' +
      '</tr>';
    } else {
      const optsHtml = encOpts.map(e => '<option value="' + esc(e) + '"' + (s.encoding === e ? ' selected' : '') + '>' + esc(e || '(none)') + '</option>').join('');
      html += '<tr>' +
        '<td><input class="mono" data-sig="' + idx + '" data-k="name" type="text" value="' + esc(s.name) + '"></td>' +
        '<td><input class="mono" data-sig="' + idx + '" data-k="sizeBits" type="number" min="1" max="64" value="' + s.sizeBits + '"></td>' +
        '<td><input class="mono" data-sig="' + idx + '" data-k="initValue" type="text" value="' + esc(s.initValue) + '"></td>' +
        '<td><input class="mono" data-sig="' + idx + '" data-k="publisher" type="text" value="' + esc(s.publisher) + '"></td>' +
        '<td><input class="mono" data-sig="' + idx + '" data-k="subscribers" type="text" value="' + esc(s.subscribers.join(', ')) + '"></td>' +
        '<td><select class="mono" data-sig="' + idx + '" data-k="encoding">' + optsHtml + '</select></td>' +
        '<td><button class="danger" data-delsig="' + idx + '" type="button" title="Delete signal">&times;</button></td>' +
      '</tr>';
    }
  }
  html += '</tbody></table>';
  return html;
}

function renderFrames(q) {
  const rows = DATA.frames
    .map((f, idx) => ({ f, idx }))
    .filter(({ f }) =>
      !q || f.name.toLowerCase().includes(q) || f.publisher.toLowerCase().includes(q) ||
      f.signals.some(s => s.name.toLowerCase().includes(q))
    );

  let html = '<div class="section-bar"><h3>Frames (' + rows.length + ')</h3>' +
    '<span style="display:inline-flex;gap:6px;">' +
      '<button id="expandFramesBtn" type="button">Expand All</button>' +
      '<button id="collapseFramesBtn" type="button">Collapse All</button>' +
      (editMode ? '<button class="primary" id="addFrameBtn" type="button">+ Add Frame</button>' : '') +
    '</span></div>';
  if (rows.length > 250) {
    html += '<div class="muted" style="margin-bottom:6px;">Showing 250 of ' + rows.length.toLocaleString() + ' frames (use filter to narrow)</div>';
  }
  const sigMap = new Map(DATA.signals.map(s => [s.name, s]));
  DATA.frames.forEach((f, i) => {
    frameSigs[i] = f.signals.map(s => ({ n: s.name, o: s.offsetBits, z: sigMap.get(s.name)?.sizeBits ?? s.sizeBits ?? 8 }));
  });

  for (const { f, idx } of rows.slice(0, 250)) {
    const idHex = '0x' + (f.id >>> 0).toString(16).toUpperCase().padStart(2, '0');
    const byteSlots = Array.from({ length: Math.min(8, f.sizeBytes) }, () => []);
    for (const s of f.signals) {
      const sz = sigMap.get(s.name)?.sizeBits ?? s.sizeBits ?? 8;
      const startB = Math.floor(s.offsetBits / 8);
      const endB = Math.min(7, Math.floor((s.offsetBits + sz - 1) / 8));
      for (let b = startB; b <= endB && b < byteSlots.length; b++) {
        byteSlots[b].push(s.name);
      }
    }
    const isCol = collapsedFrames.has(idx);
    html += '<div class="card" style="margin-bottom:10px;">';
    if (!editMode) {
      html += '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;' + (isCol ? '' : 'margin-bottom:6px;') + '">' +
        '<button data-togglefrm="' + idx + '" type="button" style="padding:1px 6px;">' + (isCol ? '&#9656;' : '&#9662;') + '</button>' +
        '<span class="mono sec-name" style="font-size:13px;">' + esc(f.name) + '</span>' +
        '<span class="pill mono copyable" data-copy="' + idHex + '">ID ' + idHex + ' (' + f.id + ')</span>' +
        '<span class="mono">Publisher: <strong>' + esc(f.publisher) + '</strong></span>' +
        '<span class="mono muted">DLC: ' + f.sizeBytes + ' B &bull; ' + f.signals.length + ' signals</span>' +
      '</div>';
    } else {
      html += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;' + (isCol ? '' : 'margin-bottom:6px;') + '">' +
        '<button data-togglefrm="' + idx + '" type="button" style="padding:1px 6px;">' + (isCol ? '&#9656;' : '&#9662;') + '</button>' +
        '<input class="mono sec-name" style="width:160px;" data-frm="' + idx + '" data-k="name" type="text" value="' + esc(f.name) + '">' +
        '<label class="muted">ID <input class="mono" style="width:68px;" data-frm="' + idx + '" data-k="id" type="text" value="' + idHex + '"></label>' +
        '<label class="muted">Pub <input class="mono" style="width:120px;" data-frm="' + idx + '" data-k="publisher" type="text" value="' + esc(f.publisher) + '"></label>' +
        '<label class="muted">DLC <input class="mono" style="width:54px;" data-frm="' + idx + '" data-k="sizeBytes" type="number" min="1" max="8" value="' + f.sizeBytes + '"></label>' +
        '<span class="right">' +
          '<button data-addfsig="' + idx + '" type="button">+ Map Signal</button>' +
          '<button class="danger" data-delfrm="' + idx + '" type="button">&times;</button>' +
        '</span>' +
      '</div>';
    }
    const palette = [
      'background:rgba(86,156,214,0.18);border-color:rgba(86,156,214,0.45);',
      'background:rgba(106,153,85,0.20);border-color:rgba(106,153,85,0.48);',
      'background:rgba(197,134,192,0.18);border-color:rgba(197,134,192,0.45);',
      'background:rgba(210,153,34,0.18);border-color:rgba(210,153,34,0.45);',
      'background:rgba(78,201,176,0.18);border-color:rgba(78,201,176,0.45);',
    ];
    const sigColor = new Map(f.signals.map((s, i) => [s.name, palette[i % palette.length]]));
    if (!isCol) {
    html += '<div class="bit-grid">' +
        byteSlots.map((names, bIdx) => {
          const st = names.length ? (sigColor.get(names[0]) || '') : '';
          const label = names.length ? names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) : '') : '';
          return '<div class="bit-cell mono' + (names.length ? '' : ' bit-empty') + '" style="' + st + '" title="' + esc(names.join(', ') || 'unused') + '">' +
            'B' + bIdx + (names.length ? ': ' + esc(label) : '') +
          '</div>';
        }).join('') +
      '</div>' +
      frameBitMatrixHtml(idx) +
      '<table style="margin-top:8px;margin-bottom:0;"><thead><tr><th>Mapped Signal</th><th class="num" style="width:110px;">Offset (bits)</th><th class="num" style="width:90px;">Size (bits)</th>' + (editMode ? '<th style="width:40px;"></th>' : '') + '</tr></thead><tbody>';
    f.signals.forEach((s, sIdx) => {
      const sz = sigMap.get(s.name)?.sizeBits ?? s.sizeBits ?? '-';
      if (!editMode) {
        html += '<tr><td class="mono">' + esc(s.name) + '</td><td class="num mono val-num">' + s.offsetBits + '</td><td class="num mono val-num">' + sz + '</td></tr>';
      } else {
        html += '<tr>' +
          '<td><input class="mono" data-fsig="' + idx + ':' + sIdx + '" data-k="name" type="text" value="' + esc(s.name) + '"></td>' +
          '<td><input class="mono" data-fsig="' + idx + ':' + sIdx + '" data-k="offsetBits" type="number" min="0" max="63" value="' + s.offsetBits + '"></td>' +
          '<td class="mono muted">' + sz + '</td>' +
          '<td><button class="danger" data-delfsig="' + idx + ':' + sIdx + '" type="button">&times;</button></td>' +
        '</tr>';
      }
    });
    html += '</tbody></table>';
    html += frameCodecHtml(idx);
    }
    html += '</div>';
  }
  return html;
}

function renderSchedules(q) {
  const rows = DATA.schedules
    .map((sc, idx) => ({ sc, idx }))
    .filter(({ sc }) => !q || sc.name.toLowerCase().includes(q) || sc.entries.some(e => e.command.toLowerCase().includes(q)));

  let html = '<div class="section-bar"><h3>Schedule Tables (' + rows.length + ')</h3>' +
    '<span style="display:inline-flex;gap:6px;">' +
      '<button id="expandSchBtn" type="button">Expand All</button>' +
      '<button id="collapseSchBtn" type="button">Collapse All</button>' +
      (editMode ? '<button class="primary" id="addSchBtn" type="button">+ Add Schedule Table</button>' : '') +
    '</span></div>';

  for (const { sc, idx } of rows) {
    const total = sc.entries.reduce((a, e) => a + (Number(e.delayMs) || 0), 0);
    const isCol = collapsedSchedules.has(idx);
    html += '<div class="card" style="margin-bottom:10px;">';
    if (!editMode) {
      html += '<div style="display:flex;justify-content:space-between;align-items:center;' + (isCol ? '' : 'margin-bottom:6px;') + '">' +
        '<span style="display:inline-flex;gap:8px;align-items:center;">' +
          '<button data-togglesch="' + idx + '" type="button" style="padding:1px 6px;">' + (isCol ? '&#9656;' : '&#9662;') + '</button>' +
          '<span class="mono sec-name" style="font-size:13px;">' + esc(sc.name) + '</span>' +
        '</span>' +
        '<span class="pill mono">Total cycle: ' + total + ' ms (' + sc.entries.length + ' slots)</span>' +
      '</div>';
    } else {
      html += '<div style="display:flex;gap:8px;align-items:center;' + (isCol ? '' : 'margin-bottom:6px;') + '">' +
        '<button data-togglesch="' + idx + '" type="button" style="padding:1px 6px;">' + (isCol ? '&#9656;' : '&#9662;') + '</button>' +
        '<input class="mono sec-name" style="width:200px;" data-sch="' + idx + '" type="text" value="' + esc(sc.name) + '">' +
        '<span class="pill mono">Total cycle: ' + total + ' ms (' + sc.entries.length + ' slots)</span>' +
        '<span class="right">' +
          '<button data-addslot="' + idx + '" type="button">+ Add Slot</button>' +
          '<button class="danger" data-delsch="' + idx + '" type="button">&times;</button>' +
        '</span>' +
      '</div>';
    }
    if (!isCol) {
    html += '<table style="margin:0;"><thead><tr><th class="num" style="width:40px;">#</th><th>Frame / Command</th><th class="num" style="width:120px;">Delay (ms)</th>' + (editMode ? '<th style="width:40px;"></th>' : '') + '</tr></thead><tbody>';
    sc.entries.forEach((e, eIdx) => {
      if (!editMode) {
        html += '<tr><td class="num muted">' + eIdx + '</td><td class="mono val-node">' + esc(e.command) + '</td><td class="num mono val-num">' + e.delayMs + ' ms</td></tr>';
      } else {
        html += '<tr>' +
          '<td class="muted">' + eIdx + '</td>' +
          '<td><input class="mono" data-slot="' + idx + ':' + eIdx + '" data-k="command" type="text" value="' + esc(e.command) + '"></td>' +
          '<td><input class="mono" data-slot="' + idx + ':' + eIdx + '" data-k="delayMs" type="number" step="0.5" min="0" value="' + e.delayMs + '"></td>' +
          '<td><button class="danger" data-delslot="' + idx + ':' + eIdx + '" type="button">&times;</button></td>' +
        '</tr>';
      }
    });
    html += '</tbody></table>';
    if (!editMode) html += scheduleTimelineHtml(sc);
    }
    html += '</div>';
  }
  return html;
}

function frameBitMatrixHtml(idx) {
  const sigs = frameSigs[idx] || [];
  if (!sigs.length) return '';
  const palette = ['#4ec9b0','#ce9178','#569cd6','#dcdcaa','#c586c0','#f48771','#6a9955','#d16969'];
  const owner = new Array(64).fill(null);
  sigs.forEach((s, i) => {
    for (let p = s.o; p < s.o + s.z && p < 64; p++) if (p >= 0) owner[p] = i;
  });
  const cells = owner.map((si, p) => {
    if (si === null) return '<div class="bit-mx bit-mx-empty" title="bit ' + p + '"></div>';
    const s = sigs[si];
    return '<div class="bit-mx" style="background:' + palette[si % palette.length] + ';color:#0b0b0b;" title="bit ' + p + ' — ' + esc(s.n) + '">' + p + '</div>';
  }).join('');
  return '<div class="bit-matrix">' + cells + '</div>';
}
function scheduleTimelineHtml(sc) {
  const total = sc.entries.reduce((a, e) => a + (Number(e.delayMs) || 0), 0);
  if (!total) return '';
  const palette = ['#4ec9b0','#ce9178','#569cd6','#dcdcaa','#c586c0','#f48771','#6a9955','#d16969'];
  const slots = sc.entries.map((e, i) => {
    const w = Math.max(0.5, (Number(e.delayMs) || 0) / total * 100);
    return '<div class="sch-slot" style="width:' + w.toFixed(2) + '%;background:' + palette[i % palette.length] + ';" title="' + esc(e.command) + ' — ' + e.delayMs + ' ms">' +
      (w > 6 ? esc(e.command) : '') + '</div>';
  }).join('');
  return '<div class="sch-timeline">' + slots + '</div>';
}

function renderEncodings(q) {
  const rows = DATA.encodings
    .map((e, idx) => ({ e, idx }))
    .filter(({ e }) =>
      !q || e.name.toLowerCase().includes(q) || e.items.some(i => i.detail.toLowerCase().includes(q) || (i.unit || '').toLowerCase().includes(q))
    );

  if (!editMode) {
    let html = '<table><thead><tr><th style="width:180px;">Encoding</th><th style="width:110px;">Type</th><th>Definition / Enum Values</th><th style="width:90px;">Unit</th><th style="width:170px;">Used in frames</th></tr></thead><tbody>';
    const sigEnc = new Map(DATA.signals.map(s => [s.name, s.encoding || '']));
    for (const { e } of rows) {
      const usedFrames = [];
      for (const f of DATA.frames) {
        if (f.signals.some(fs => sigEnc.get(fs.name) === e.name)) usedFrames.push(f.name);
      }
      const usedHtml = usedFrames.length
        ? usedFrames.slice(0, 4).map(n => '<span class="goto-frame mono" data-fname="' + esc(n) + '" style="cursor:pointer;text-decoration:underline dotted;">' + esc(n) + '</span>').join(', ') + (usedFrames.length > 4 ? ' <span class="muted">+' + (usedFrames.length - 4) + '</span>' : '')
        : '<span class="muted">-</span>';
      const kinds = Array.from(new Set(e.items.map(i => i.kind)));
      const typeHtml = kinds.map(k => '<span class="pill mono" style="margin-right:4px;">' + esc(k) + '</span>').join('') || '<span class="muted">-</span>';
      const units = Array.from(new Set(e.items.map(i => i.unit).filter(Boolean)));
      const physItems = e.items.filter(i => i.kind !== 'logical');
      const logItems = e.items.filter(i => i.kind === 'logical');
      const makeChip = (it) => {
        const eq = it.detail.indexOf('=');
        if (eq >= 0) {
          const val = it.detail.slice(0, eq).trim();
          const lbl = it.detail.slice(eq + 1).trim();
          return '<span class="mono" style="display:inline-block;margin:2px 6px 2px 0;padding:2px 7px;border-radius:3px;background:rgba(128,128,128,0.14);border:1px solid var(--vscode-panel-border,#3c3c3c);"><span class="val-hex">' + esc(val) + '</span> = ' + esc(lbl) + '</span>';
        }
        return '<span class="mono">' + esc(it.detail) + '</span>';
      };
      const defParts = physItems.map(it => '<div class="mono val-num" style="margin:2px 0;">' + esc(it.detail) + '</div>');
      if (logItems.length > 0 && logItems.length <= 6) {
        defParts.push('<div style="display:flex;flex-wrap:wrap;">' + logItems.map(makeChip).join('') + '</div>');
      } else if (logItems.length > 6) {
        const preview = logItems.slice(0, 3).map(i => esc(i.detail)).join(', ') + ', ...';
        defParts.push('<details' + (q ? ' open' : '') + ' style="margin:2px 0;"><summary class="mono muted" style="cursor:pointer;">' + logItems.length + ' enum values (' + preview + ')</summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px;margin-top:6px;">' + logItems.map(makeChip).join('') + '</div></details>');
      }
      html += '<tr>' +
        '<td class="mono sec-name">' + esc(e.name) + '</td>' +
        '<td>' + typeHtml + '</td>' +
        '<td>' + (defParts.join('') || '<span class="muted">-</span>') + '</td>' +
        '<td class="mono val-hex">' + esc(units.join(', ') || '-') + '</td>' +
        '<td class="mono">' + usedHtml + '</td>' +
      '</tr>';
    }
    html += '</tbody></table>';
    return html;
  }

  let html = '<div class="section-bar"><h3>Signal Encodings (' + rows.length + ')</h3>' +
    '<button class="primary" id="addEncBtn" type="button">+ Add Encoding</button></div>';
  for (const { e, idx } of rows) {
    html += '<div class="card" style="margin-bottom:10px;">' +
      '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">' +
        '<input class="mono sec-name" style="width:200px;" data-enc="' + idx + '" type="text" value="' + esc(e.name) + '">' +
        '<span class="right">' +
          '<button data-addencitem="' + idx + ':physical" type="button">+ Physical</button>' +
          '<button data-addencitem="' + idx + ':logical" type="button">+ Logical</button>' +
          '<button class="danger" data-delenc="' + idx + '" type="button">&times;</button>' +
        '</span>' +
      '</div>' +
      '<table style="margin:0;"><thead><tr><th style="width:110px;">Kind</th><th>Definition</th><th style="width:100px;">Unit</th><th style="width:40px;"></th></tr></thead><tbody>';
    e.items.forEach((it, iIdx) => {
      html += '<tr>' +
        '<td><select class="mono" data-encitem="' + idx + ':' + iIdx + '" data-k="kind">' +
          '<option value="physical"' + (it.kind === 'physical' ? ' selected' : '') + '>physical</option>' +
          '<option value="logical"' + (it.kind === 'logical' ? ' selected' : '') + '>logical</option>' +
        '</select></td>' +
        '<td><input class="mono" data-encitem="' + idx + ':' + iIdx + '" data-k="detail" type="text" value="' + esc(it.detail) + '"></td>' +
        '<td><input class="mono" data-encitem="' + idx + ':' + iIdx + '" data-k="unit" type="text" value="' + esc(it.unit || '') + '" placeholder="unit"></td>' +
        '<td><button class="danger" data-delencitem="' + idx + ':' + iIdx + '" type="button">&times;</button></td>' +
      '</tr>';
    });
    html += '</tbody></table></div>';
  }
  return html;
}

function diffBannerHtml() {
  const d = DATA.baselineDiff;
  if (!d) return '';
  const parts = [];
  const list = (label, items, color) => items && items.length ? '<span style="color:' + color + ';">' + label + ' ' + items.length + '</span> ' + esc(items.slice(0, 6).join(', ')) + (items.length > 6 ? '…' : '') : '';
  parts.push(list('+' , d.addedFrames, '#6a9955'));
  parts.push(list('-', d.removedFrames, '#f48771'));
  parts.push(list('~frames', (d.changedFrames || []).map(c => c.name), '#dcdcaa'));
  parts.push(list('+sig', d.addedSignals, '#6a9955'));
  parts.push(list('-sig', d.removedSignals, '#f48771'));
  parts.push(list('+sched', d.addedSchedules, '#6a9955'));
  parts.push(list('-sched', d.removedSchedules, '#f48771'));
  const txt = parts.filter(Boolean).join(' &nbsp;|&nbsp; ');
  return '<div class="warn-banner" style="margin-bottom:8px;"><strong>LDF baseline diff:</strong> ' + (txt || 'No differences vs baseline.') + '</div>';
}

function render() {
  titleEl.textContent = DATA.fileName;
  renderTabs();
  const q = searchEl.value.trim().toLowerCase();
  let html;
  if (activeTab === 'overview') html = renderOverview(q);
  else if (activeTab === 'frames') html = renderFrames(q);
  else if (activeTab === 'signals') html = renderSignals(q);
  else if (activeTab === 'schedules') html = renderSchedules(q);
  else html = renderEncodings(q);
  contentEl.innerHTML = diffBannerHtml() + html;
}

tabsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (!btn) return;
  activeTab = btn.dataset.tab;
  render();
});

contentEl.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.net) {
    DATA[t.dataset.net] = t.type === 'number' ? parseFloat(t.value) : t.value;
    syncToDoc();
  } else if (t.dataset.master) {
    if (!DATA.master) DATA.master = { name: 'Master', timeBaseMs: 5, jitterMs: 0.1 };
    DATA.master[t.dataset.master] = t.type === 'number' ? parseFloat(t.value) : t.value;
    syncToDoc();
  } else if (t.id === 'slavesInput') {
    DATA.slaves = t.value.split(',').map(x => x.trim()).filter(Boolean);
    syncToDoc();
  } else if (t.dataset.na !== undefined) {
    const a = DATA.nodeAttrs[parseInt(t.dataset.na, 10)];
    if (a) { a[t.dataset.k] = t.type === 'number' ? parseFloat(t.value) : t.value; syncToDoc(); }
  } else if (t.dataset.sig !== undefined) {
    const s = DATA.signals[parseInt(t.dataset.sig, 10)];
    if (s) {
      const k = t.dataset.k;
      if (k === 'subscribers') s.subscribers = t.value.split(',').map(x => x.trim()).filter(Boolean);
      else if (k === 'sizeBits') s.sizeBits = parseInt(t.value, 10) || 1;
      else s[k] = t.value;
      syncToDoc();
    }
  } else if (t.dataset.frm !== undefined) {
    const f = DATA.frames[parseInt(t.dataset.frm, 10)];
    if (f) {
      const k = t.dataset.k;
      if (k === 'id') f.id = parseInt(t.value, t.value.trim().toLowerCase().startsWith('0x') ? 16 : 10) || 0;
      else if (k === 'sizeBytes') f.sizeBytes = parseInt(t.value, 10) || 1;
      else f[k] = t.value;
      syncToDoc();
      render();
    }
  } else if (t.dataset.fsig !== undefined) {
    const [fi, si] = t.dataset.fsig.split(':').map(Number);
    const fs = DATA.frames[fi]?.signals[si];
    if (fs) {
      if (t.dataset.k === 'offsetBits') fs.offsetBits = parseInt(t.value, 10) || 0;
      else fs.name = t.value;
      syncToDoc();
      render();
    }
  } else if (t.dataset.sch !== undefined) {
    const sc = DATA.schedules[parseInt(t.dataset.sch, 10)];
    if (sc) { sc.name = t.value; syncToDoc(); }
  } else if (t.dataset.slot !== undefined) {
    const [si, ei] = t.dataset.slot.split(':').map(Number);
    const sl = DATA.schedules[si]?.entries[ei];
    if (sl) {
      if (t.dataset.k === 'delayMs') sl.delayMs = parseFloat(t.value) || 0;
      else sl.command = t.value;
      syncToDoc();
      render();
    }
  } else if (t.dataset.enc !== undefined) {
    const enc = DATA.encodings[parseInt(t.dataset.enc, 10)];
    if (enc) { enc.name = t.value.trim(); syncToDoc(); }
  } else if (t.dataset.encitem !== undefined) {
    const [ei, ii] = t.dataset.encitem.split(':').map(Number);
    const it = DATA.encodings[ei]?.items[ii];
    if (it) {
      const k = t.dataset.k;
      if (k === 'unit') it.unit = t.value.trim() || undefined;
      else it[k] = t.value;
      syncToDoc();
    }
  }
});

contentEl.addEventListener('click', (e) => {
  const tf = e.target.closest('[data-togglefrm]');
  if (tf) {
    const idx = parseInt(tf.dataset.togglefrm, 10);
    if (collapsedFrames.has(idx)) collapsedFrames.delete(idx); else collapsedFrames.add(idx);
    render(); return;
  }
  const ts = e.target.closest('[data-togglesch]');
  if (ts) {
    const idx = parseInt(ts.dataset.togglesch, 10);
    if (collapsedSchedules.has(idx)) collapsedSchedules.delete(idx); else collapsedSchedules.add(idx);
    render(); return;
  }
  if (e.target.id === 'expandFramesBtn') { collapsedFrames.clear(); render(); return; }
  if (e.target.id === 'collapseFramesBtn') { DATA.frames.forEach((_, i) => collapsedFrames.add(i)); render(); return; }
  if (e.target.id === 'expandSchBtn') { collapsedSchedules.clear(); render(); return; }
  if (e.target.id === 'collapseSchBtn') { DATA.schedules.forEach((_, i) => collapsedSchedules.add(i)); render(); return; }
  const t = e.target;
  if (t.id === 'addSigBtn') {
    DATA.signals.push({ name: 'NewSignal_' + (DATA.signals.length + 1), sizeBits: 8, initValue: '0', publisher: DATA.master?.name || 'Master', subscribers: DATA.slaves.slice(0, 1) });
    syncToDoc(); render();
  } else if (t.dataset.delsig !== undefined) {
    DATA.signals.splice(parseInt(t.dataset.delsig, 10), 1);
    syncToDoc(); render();
  } else if (t.id === 'addFrameBtn') {
    DATA.frames.push({ kind: 'unconditional', name: 'NewFrame_' + (DATA.frames.length + 1), id: 0x20 + DATA.frames.length, publisher: DATA.master?.name || 'Master', sizeBytes: 4, signals: [] });
    syncToDoc(); render();
  } else if (t.dataset.delfrm !== undefined) {
    DATA.frames.splice(parseInt(t.dataset.delfrm, 10), 1);
    syncToDoc(); render();
  } else if (t.dataset.addfsig !== undefined) {
    const f = DATA.frames[parseInt(t.dataset.addfsig, 10)];
    if (f) {
      f.signals.push({ name: DATA.signals[0]?.name || 'Signal1', offsetBits: 0 });
      syncToDoc(); render();
    }
  } else if (t.dataset.delfsig !== undefined) {
    const [fi, si] = t.dataset.delfsig.split(':').map(Number);
    DATA.frames[fi]?.signals.splice(si, 1);
    syncToDoc(); render();
  } else if (t.id === 'addSchBtn') {
    DATA.schedules.push({ name: 'Schedule_' + (DATA.schedules.length + 1), totalMs: 10, entries: [{ command: DATA.frames[0]?.name || 'Frame1', delayMs: 10 }] });
    syncToDoc(); render();
  } else if (t.dataset.delsch !== undefined) {
    DATA.schedules.splice(parseInt(t.dataset.delsch, 10), 1);
    syncToDoc(); render();
  } else if (t.dataset.addslot !== undefined) {
    const sc = DATA.schedules[parseInt(t.dataset.addslot, 10)];
    if (sc) {
      sc.entries.push({ command: DATA.frames[0]?.name || 'Frame1', delayMs: 10 });
      syncToDoc(); render();
    }
  } else if (t.dataset.delslot !== undefined) {
    const [si, ei] = t.dataset.delslot.split(':').map(Number);
    DATA.schedules[si]?.entries.splice(ei, 1);
    syncToDoc(); render();
  } else if (t.id === 'addEncBtn') {
    DATA.encodings.push({ name: 'New_Enc_' + (DATA.encodings.length + 1), items: [{ kind: 'logical', detail: '0 = OK' }] });
    syncToDoc(); render();
  } else if (t.dataset.delenc !== undefined) {
    DATA.encodings.splice(parseInt(t.dataset.delenc, 10), 1);
    syncToDoc(); render();
  } else if (t.dataset.addencitem !== undefined) {
    const [eiStr, kind] = t.dataset.addencitem.split(':');
    const enc = DATA.encodings[parseInt(eiStr, 10)];
    if (enc) {
      enc.items.push(kind === 'physical'
        ? { kind: 'physical', detail: '[0 .. 255] scale=1 offset=0', unit: '' }
        : { kind: 'logical', detail: enc.items.length + ' = Value' });
      syncToDoc(); render();
    }
  } else if (t.dataset.delencitem !== undefined) {
    const [ei, ii] = t.dataset.delencitem.split(':').map(Number);
    DATA.encodings[ei]?.items.splice(ii, 1);
    syncToDoc(); render();
  }
});

document.addEventListener('click', (e) => {
  const cp = e.target.closest('[data-copy]');
  if (cp && cp.dataset.copy) {
    if (vscode) vscode.postMessage({ type: 'copy', text: cp.dataset.copy });
    showToast('Copied ' + cp.dataset.copy);
  }
});
document.getElementById('expHeaderBtn').addEventListener('click', () => {
  if (vscode) vscode.postMessage({ type: 'exportFile', ext: 'h', content: generateCHeader() });
});
document.getElementById('expCsvBtn').addEventListener('click', () => {
  const lines = ['Name,SizeBits,InitValue,Publisher,Subscribers,Encoding'];
  for (const s of DATA.signals) lines.push([JSON.stringify(s.name), s.sizeBits, JSON.stringify(s.initValue), JSON.stringify(s.publisher), JSON.stringify(s.subscribers.join(';')), JSON.stringify(s.encoding || '')].join(','));
  if (vscode) vscode.postMessage({ type: 'exportFile', ext: 'csv', content: lines.join('\\n') });
});

let searchTimer = null;
searchEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(render, 120);
});
if (toggleEditBtn) {
  toggleEditBtn.addEventListener('click', () => {
    editMode = !editMode;
    toggleEditBtn.textContent = editMode ? 'Lock (Read-Only)' : 'Enable Editing';
    toggleEditBtn.classList.toggle('primary', editMode);
    render();
  });
}
document.getElementById('openRawBtn').addEventListener('click', () => {
  if (vscode) vscode.postMessage({ type: 'openRaw' });
});
window.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'update' && e.data.payload) {
    DATA = e.data.payload;
    syncStatusEl.textContent = '';
    render();
  }
});
function frameCodecHtml(idx) {
  const sigs = frameSigs[idx] || [];
  if (!sigs.length) return '';
  return '<div class="ldf-codec" data-fidx="' + idx + '">' +
    '<input class="ldf-pay" type="text" placeholder="payload hex">' +
    '<button class="ldf-dec" type="button">Decode</button>' +
    '<button class="ldf-enc" type="button">Encode</button>' +
    '<div class="ldf-out"></div></div>';
}
function ldfBitsGet(bytes, bit, nbits) {
  let v = 0;
  for (let k = 0; k < nbits; k++) {
    const p = bit + k;
    const byte = bytes[p >> 3] || 0;
    v |= ((byte >> (p & 7)) & 1) << k;
  }
  return v >>> 0;
}
function ldfParseHex(s) {
  let h = String(s || '').replace(/[^0-9a-fA-F]/g, '');
  if (h.length % 2) h += '0';
  const out = [];
  for (let i = 0; i < h.length; i += 2) out.push(parseInt(h.substr(i, 2), 16));
  return out;
}
function ldfDecode(panel) {
  const sigs = frameSigs[parseInt(panel.dataset.fidx, 10)] || [];
  const bytes = ldfParseHex(panel.querySelector('.ldf-pay').value);
  panel.querySelector('.ldf-out').innerHTML = sigs.map(s =>
    '<span class="ldf-sv"><span class="muted">' + esc(s.n) + '</span><input class="ldf-svin" data-o="' + s.o + '" data-z="' + s.z + '" value="' + ldfBitsGet(bytes, s.o, s.z) + '"></span>'
  ).join('');
}
function ldfEncode(panel) {
  const sigs = frameSigs[parseInt(panel.dataset.fidx, 10)] || [];
  const nbytes = Math.max(1, ...sigs.map(s => Math.ceil((s.o + s.z) / 8)));
  const bytes = new Array(nbytes).fill(0);
  for (const inp of panel.querySelectorAll('.ldf-svin')) {
    const o = parseInt(inp.dataset.o, 10), z = parseInt(inp.dataset.z, 10);
    const v = (parseInt(inp.value, 10) || 0) >>> 0;
    for (let k = 0; k < z; k++) {
      const p = o + k;
      if (p >= nbytes * 8) break;
      if ((v >>> k) & 1) bytes[p >> 3] |= (1 << (p & 7)); else bytes[p >> 3] &= ~(1 << (p & 7));
    }
  }
  panel.querySelector('.ldf-pay').value = bytes.map(b => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
}
contentEl.addEventListener('click', (e) => {
  const g = e.target.closest('.goto-frame');
  if (g) { activeTab = 'frames'; searchEl.value = g.dataset.fname || ''; render(); return; }
  const d = e.target.closest('.ldf-dec');
  const n = e.target.closest('.ldf-enc');
  if (d) { const p = d.closest('.ldf-codec'); if (p) ldfDecode(p); }
  if (n) { const p = n.closest('.ldf-codec'); if (p) ldfEncode(p); }
});
render();
</script>
</body>
</html>`;
}
