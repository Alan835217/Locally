/* Locally – core helpers & tool registry */
const App = { pending: null, pendingText: null };

const CATS = {
  images:      { name: 'Images',      icon: 'image',          color: '#f97316', desc: 'Compress, convert, resize and clean up photos.' },
  pdf:         { name: 'PDF',         icon: 'file-text',      color: '#e11d48', desc: 'Merge, split, rotate, stamp and convert PDFs.' },
  data:        { name: 'Data',        icon: 'table',          color: '#0891b2', desc: 'Format, view and convert JSON, CSV and more.' },
  developer:   { name: 'Developer',   icon: 'code',           color: '#6366f1', desc: 'Encoders, hashes, JWTs, regex and diffs.' },
  text:        { name: 'Text',        icon: 'type',           color: '#0ea5e9', desc: 'Count, clean, convert and preview text.' },
  design:      { name: 'Design',      icon: 'palette',        color: '#c026d3', desc: 'Colours, gradients, shadows and contrast.' },
  files:       { name: 'Files',       icon: 'folder-archive', color: '#b45309', desc: 'Zip, unzip and inspect any file.' },
  utilities:   { name: 'Utilities',   icon: 'wrench',         color: '#475569', desc: 'QR codes, passwords, units and dates.' },
  students:    { name: 'Students',    icon: 'graduation-cap', color: '#0d9488', desc: 'Exam photos, signatures, attendance and CGPA.' },
  media:       { name: 'Media',       icon: 'clapperboard',   color: '#db2777', desc: 'Trim audio, grab video frames and record.' },
  money:       { name: 'Money',       icon: 'indian-rupee',   color: '#16a34a', desc: 'EMI, SIP, GST and savings maths in ₹.' },
  calculators: { name: 'Calculators', icon: 'calculator',     color: '#ca8a04', desc: 'Everyday sums, health, dates and timers.' },
  social:      { name: 'Social',      icon: 'share-2',        color: '#2563eb', desc: 'Right-sized images and text for every platform.' },
  time:        { name: 'Time',        icon: 'clock',          color: '#4f46e5', desc: 'Clocks, countdowns, time zones and working days.' },
  health:      { name: 'Health',      icon: 'heart-pulse',    color: '#e11d48', desc: 'Water, body fat, pace and everyday health maths.' },
};

const TOOLS = [];
function T(def) { TOOLS.push(def); }
const toolById = id => TOOLS.find(t => t.id === id);

/* ---------- small DOM + format helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }
const inr = (n, d = 0) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
const num = (n, d = 2) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: d });
const baseName = n => n.replace(/\.[^.]+$/, '');
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }

async function copyText(text, label = 'Copied to clipboard') {
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
  toast(label);
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
/* Result card: shown after a task finishes, with a visible Download button.
   anchor = any element inside the tool's action row; files = [{blob,name}] */
function offerDownload(anchor, files, summary = '') {
  files = [].concat(files);
  const row = anchor.closest?.('.actions') || anchor, parent = row.parentNode;
  parent.querySelectorAll(':scope > .dl-card').forEach(c => { c.querySelectorAll('a[href^="blob:"]').forEach(a => URL.revokeObjectURL(a.href)); c.remove(); });
  const card = el('div', 'dl-card');
  const urls = files.map(f => URL.createObjectURL(f.blob));
  const first = files[0], isImg = files.length === 1 && /^image\//.test(first.blob.type);
  card.innerHTML = `<div class="dl-head"><span class="dl-ok"><i data-lucide="check"></i></span><div><b>${files.length > 1 ? files.length + ' files are ready' : 'Your file is ready'}</b>${summary ? `<small>${summary}</small>` : ''}</div></div>
    ${isImg ? `<img class="dl-prev" src="${urls[0]}" alt="Result preview">` : ''}
    <div class="dl-files">${files.map((f, i) => `<div class="dl-file"><i data-lucide="file-down"></i><div class="ln"><b>${esc(f.name)}</b><small>${fmtBytes(f.blob.size)}</small></div><a class="btn primary sm" href="${urls[i]}" download="${esc(f.name)}"><i data-lucide="download"></i> Download</a></div>`).join('')}</div>
    ${files.length > 1 ? '<div class="actions"><button class="btn sm all"><i data-lucide="download"></i> Download all</button></div>' : ''}`;
  const all = card.querySelector('.all');
  if (all) all.onclick = async () => { for (const [i, f] of files.entries()) { const a = document.createElement('a'); a.href = urls[i]; a.download = f.name; document.body.append(a); a.click(); a.remove(); await new Promise(r => setTimeout(r, 400)); } };
  row.after(card);
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  return card;
}
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('This image could not be read by your browser.'));
    img.src = src instanceof Blob ? URL.createObjectURL(src) : src;
  });
}
const canvasBlob = (c, type = 'image/jpeg', q = 0.92) => new Promise(r => c.toBlob(r, type, q));
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const readText = f => f.text();
const readBuf = f => f.arrayBuffer();
const readDataURL = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });

const scriptCache = {};
function loadScript(src) {
  return scriptCache[src] ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => { delete scriptCache[src]; rej(new Error('Could not load a helper library. Check your connection and try again.')); };
    document.head.append(s);
  });
}
const PDFLIB = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
const QRLIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
const ZIPLIB = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const JSQR = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
const BARCODE = 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js';

async function jszip() { await loadScript(ZIPLIB); return window.JSZip; }
async function pdfjs() {
  await loadScript(PDFJS);
  const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
  if (lib?.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  return lib;
}

function matchAccept(file, accept) {
  if (!accept || accept === '*/*') return true;
  const name = file.name.toLowerCase();
  return accept.split(',').some(a => {
    a = a.trim();
    if (a.endsWith('/*')) return file.type.startsWith(a.slice(0, -1));
    if (a.startsWith('.')) return name.endsWith(a);
    return file.type === a;
  });
}

/* ---------- reusable UI ---------- */
function dropzone({ accept = '*/*', multiple = false, onFiles, label, hint = '', small = false }) {
  const z = el('label', 'dz' + (small ? ' small' : ''));
  z.innerHTML = `<input type="file" ${multiple ? 'multiple' : ''} accept="${accept}" hidden>
    <div class="dz-ic"><i data-lucide="${small ? 'plus' : 'upload'}"></i></div>
    <div><div class="dz-t">${label || (multiple ? 'Drop files here or <u>browse</u>' : 'Drop a file here or <u>browse</u>')}</div>
    <div class="dz-h">${hint ? hint + ' · ' : ''}Stays on your device</div></div>`;
  const input = z.querySelector('input');
  const handle = list => {
    let files = [...list].filter(f => matchAccept(f, accept));
    if (!files.length) { toast('That file type isn’t supported here'); return; }
    if (!multiple) files = files.slice(0, 1);
    onFiles(files);
  };
  input.onchange = () => { handle(input.files); input.value = ''; };
  ['dragenter', 'dragover'].forEach(e => z.addEventListener(e, ev => { ev.preventDefault(); z.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(e => z.addEventListener(e, ev => { ev.preventDefault(); z.classList.remove('over'); }));
  z.addEventListener('drop', ev => handle(ev.dataTransfer.files));
  if (App.pending) { const p = App.pending; App.pending = null; setTimeout(() => handle(p), 0); }
  return z;
}

/* Single-file tool scaffold: dropzone -> filebar + work area */
function singleFile(root, { accept, hint, label, onFile }) {
  root.innerHTML = '';
  const slot = el('div'), work = el('div');
  work.hidden = true;
  root.append(slot, work);
  const reset = () => { slot.hidden = false; work.hidden = true; work.innerHTML = ''; };
  slot.append(dropzone({
    accept, hint, label,
    onFiles: async fs => {
      const f = fs[0];
      slot.hidden = true; work.hidden = false; work.innerHTML = '';
      const bar = el('div', 'filebar', `<i data-lucide="file"></i><div class="fb-n">${esc(f.name)}</div><div class="fb-s">${fmtBytes(f.size)}</div><button class="btn sm">Change file</button>`);
      bar.querySelector('button').onclick = reset;
      const body = el('div', 'stack');
      work.append(bar, body);
      try { await onFile(f, body); } catch (e) { body.innerHTML = `<div class="msg bad">${esc(e.message || e)}</div>`; }
    }
  }));
}

/* Segmented control: <div class="seg" data-seg="name"><button data-v> */
function seg(container, onChange) {
  const btns = $$('button', container);
  btns.forEach(b => b.onclick = () => { btns.forEach(x => x.classList.toggle('on', x === b)); onChange(b.dataset.v); });
  return () => (btns.find(b => b.classList.contains('on')) || btns[0]).dataset.v;
}
function takeText() { const t = App.pendingText; App.pendingText = null; return t; }
function copyBtn(getText, label = 'Copy') {
  const b = el('button', 'btn sm', `<i data-lucide="copy"></i> ${label}`);
  b.onclick = () => copyText(typeof getText === 'function' ? getText() : getText);
  return b;
}

/* parse "1-3, 5, 8-" into zero-based page indexes */
function parseRanges(str, max) {
  const out = [];
  for (const part of str.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : max;
      for (let i = Math.max(1, a); i <= Math.min(max, b); i++) out.push(i - 1);
    } else if (/^\d+$/.test(part)) { const n = +part; if (n >= 1 && n <= max) out.push(n - 1); }
    else throw new Error(`“${part}” isn’t a valid page or range.`);
  }
  return out;
}

/* Icons: render any new <i data-lucide> automatically */
const renderIcons = debounce(() => { if (window.lucide && document.querySelector('i[data-lucide]')) lucide.createIcons(); }, 10);
new MutationObserver(renderIcons).observe(document.documentElement, { childList: true, subtree: true });

window.CATS = CATS;
window.TOOLS = TOOLS;
window.toolById = toolById;
window.App = App;
window.esc = esc;
window.fmtBytes = fmtBytes;
window.toast = toast;
window.EXT = EXT;
window.matchAccept = matchAccept;

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Array.isArray(r) ? r : [r, r, r, r];
    this.moveTo(x + rad[0], y);
    this.arcTo(x + w, y, x + w, y + h, rad[1]);
    this.arcTo(x + w, y + h, x, y + h, rad[2]);
    this.arcTo(x, y + h, x, y, rad[3]);
    this.arcTo(x, y, x + w, y, rad[0]);
    this.closePath();
  };
}
