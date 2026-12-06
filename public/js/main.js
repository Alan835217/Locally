/* ================= APP SHELL: routing, home, search, pins ================= */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('locally.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('locally.' + k, JSON.stringify(v)); } catch {} },
};
const pins = () => store.get('pins', []);
const isPinned = id => pins().includes(id);
function togglePin(id) {
  const p = pins(), i = p.indexOf(id);
  if (i >= 0) p.splice(i, 1); else p.unshift(id);
  store.set('pins', p); toast(i >= 0 ? 'Unpinned' : 'Pinned to your home page');
  $$(`[data-pin="${id}"]`).forEach(b => b.classList.toggle('on', i < 0));
  const h = location.hash.slice(1) || '/';
  if (h === '/' || h === '') renderPinned();
  if (h === '/saved') renderSaved();
}
function trackRecent(id) { const r = store.get('recent', []).filter(x => x !== id); r.unshift(id); store.set('recent', r.slice(0, 8)); }

const byPopular = [...TOOLS].sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99));
const catIcon = (c, extra = '') => `<span class="cic" style="background:${CATS[c].color}${extra}"><i data-lucide="${CATS[c].icon}"></i></span>`;
const card = t => `<a class="card" href="#/tool/${t.id}">${catIcon(t.cat)}${t.isNew ? '<span class="new">New</span>' : ''}<div class="card-t">${esc(t.name)}</div><div class="card-d">${esc(t.desc)}</div>
  <button class="star${isPinned(t.id) ? ' on' : ''}" data-pin="${t.id}" aria-label="Pin ${esc(t.name)}" title="Pin to home"><i data-lucide="star"></i></button></a>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-pin]'); if (b) { e.preventDefault(); e.stopPropagation(); togglePin(b.dataset.pin); } });

const main = $('#main');

/* ---------- HOME ---------- */
function renderHome() {
  document.title = 'Locally: free, private tools that run in your browser';
  const cats = Object.keys(CATS);
  main.innerHTML = `
  <section class="hero">
    <div>
      <span class="pill"><span class="dot"></span>${TOOLS.length}+ free tools · no sign-up · no uploads</span>
      <h1>Every tool you need. <em>None of your files</em> leave.</h1>
      <p class="lead">Shrink a photo for an exam form, merge PDFs, tidy up JSON, work out an EMI or make a QR code, right here in your browser.</p>
      <div class="hero-search" id="heroSearch" role="button" tabindex="0"><i data-lucide="search"></i><span>Search tools… try “compress”, “pdf”, “kb”</span><kbd>Ctrl K</kbd></div>
      <div class="trust"><span><i data-lucide="shield-check"></i>Processed on your device</span><span><i data-lucide="lock"></i>No uploads, no account</span><span><i data-lucide="zap"></i>No queues, no watermarks</span></div>
    </div>
    <div class="dropcard" id="dropcard">
      <h3>Got a file?</h3><p>Drop it here and we'll suggest the right tool. It stays on your device.</p>
      <div class="dc-zone" id="dcZone">
        <div class="dc-ic"><i data-lucide="upload"></i></div>
        <div style="font-weight:600">Drop an image, PDF, ZIP, audio or text file</div>
        <div class="dc-btns"><label class="btn primary">Choose file<input type="file" id="dcInput" hidden></label><button class="btn" id="dcPaste"><i data-lucide="clipboard"></i> Paste</button></div>
        <div style="font-size:12px;opacity:.6">or press Ctrl V anywhere on this page</div>
      </div>
      <div class="dc-sugg" id="dcSugg" hidden></div>
    </div>
  </section>

  <section class="sec" id="pinnedSec"></section>

  <section class="sec">
    <div class="sec-h"><div><h2>Main sections</h2><p>Open a category — each is its own page.</p></div><a href="#/browse">All tools →</a></div>
    <div class="section-grid">${cats.map((c, i) => `<a class="section-card" href="#/c/${c}" style="--d:${i * 0.04}s">${catIcon(c)}<b>${CATS[c].name}</b><p>${CATS[c].desc}</p><small>${TOOLS.filter(t => t.cat === c).length} tools →</small></a>`).join('')}</div>
  </section>

  <section class="sec">
    <div class="sec-h"><div><h2>Why “Locally”?</h2><p>Most online tools upload your files to a server. These don't.</p></div></div>
    <div class="how">
      <div><i data-lucide="cpu"></i><b>Your browser does the work</b><p>Compression, PDF editing and conversions run in JavaScript on your own phone or laptop.</p></div>
      <div><i data-lucide="lock"></i><b>Nothing to leak</b><p>No uploads means no copies of your Aadhaar scan, marksheet or signature sitting on someone's server.</p></div>
      <div><i data-lucide="gauge"></i><b>Fast, even on slow internet</b><p>No upload or download wait. A 5 MB photo compresses in about a second, even on 2G.</p></div>
    </div>
  </section>`;

  renderPinned();
  $('#heroSearch').onclick = () => openPalette();
  $('#heroSearch').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPalette(); } };
  setupDropcard();
}

function renderPinned() {
  const sec = $('#pinnedSec'); if (!sec) return;
  const p = pins().map(toolById).filter(Boolean), recent = store.get('recent', []).map(toolById).filter(Boolean).filter(t => !pins().includes(t.id)).slice(0, 6);
  const list = p.length ? p : byPopular.slice(0, 8);
  sec.innerHTML = `<div class="sec-h"><div><h2>${p.length ? 'Your pinned tools' : 'Most used'}</h2></div><a href="#" data-jump-browse>Browse all ${TOOLS.length} →</a></div>
    <div class="grid">${list.map(card).join('')}</div>
    ${recent.length ? `<div class="links"><span class="hint" style="margin:0 6px 0 0">Recently used:</span>${recent.map(t => `<a href="#/tool/${t.id}">${esc(t.name)}</a>`).join('')}</div>` : ''}
    ${p.length ? '' : '<div class="hint"><i data-lucide="star"></i> Tap the star on any tool to pin it here.</div>'}`;
  const jb = sec.querySelector('[data-jump-browse]');
  if (jb) jb.onclick = e => { e.preventDefault(); location.hash = '/browse'; };
}

/* ---------- drop / paste → suggestions ---------- */
function suggestForFile(f) {
  const textLike = /^text\//.test(f.type) || /\.(json|csv|txt|md|tsv)$/i.test(f.name);
  let list = TOOLS.filter(t => t.accepts && t.accepts !== '*/*' && matchAccept(f, t.accepts));
  if (f.type.startsWith('image/')) list = ['image-compressor', 'exam-photo-resizer', 'image-resizer', 'image-converter', 'images-to-pdf', 'remove-metadata', 'photo-adjust', 'circle-crop', 'social-fit'].map(toolById).filter(Boolean).filter(t => matchAccept(f, t.accepts));
  if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) list = ['zip-extractor', 'zip-inspector', 'file-inspector'].map(toolById).filter(Boolean);
  if (f.type.startsWith('audio/')) list = ['audio-trimmer', 'file-inspector'].map(toolById).filter(Boolean);
  if (f.type.startsWith('video/')) list = ['video-frame-grabber', 'file-inspector'].map(toolById).filter(Boolean);
  return [...new Set([...list, toolById('hash-generator')])].slice(0, 6).map(t => ({ t, textLike }));
}
function suggestForText(s) {
  const t = s.trim(), ids = [];
  try { JSON.parse(t); if (/^[[{]/.test(t)) ids.push('json-formatter', 'csv-json'); } catch {}
  if (/^(Bearer\s+)?eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(t)) ids.push('jwt-decoder');
  if (/^https?:\/\/\S+$/i.test(t)) ids.push('qr-generator', 'url-encoder');
  if (/^\d{10}(\d{3})?$/.test(t)) ids.push('timestamp-converter');
  if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(t) && t.length >= 12 && t.length % 4 === 0) ids.push('base64');
  if (t.includes('\n') && t.split('\n')[0].includes(',')) ids.push('csv-json');
  ids.push('word-counter', 'case-converter', 'line-tools', 'qr-generator', 'hash-generator');
  return [...new Set(ids)].slice(0, 5).map(toolById);
}
function showSuggestions(head, items, onPick) {
  const box = $('#dcSugg'); if (!box) return;
  box.hidden = false;
  box.innerHTML = `<div class="dc-file"><i data-lucide="file"></i>${head}</div>` + items.map(t => `<a href="#/tool/${t.id}" data-s="${t.id}"><span>${esc(t.name)}</span><small>Open →</small></a>`).join('');
  $$('[data-s]', box).forEach(a => a.onclick = () => onPick(a.dataset.s));
}
function handleHomeFile(f) {
  const s = suggestForFile(f), textLike = /^text\//.test(f.type) || /\.(json|csv|txt|md|tsv)$/i.test(f.name);
  let items = s.map(x => x.t);
  if (textLike) items = [...new Set([...(/\.json$/i.test(f.name) ? ['json-formatter'] : []), ...(/\.(csv|tsv)$/i.test(f.name) ? ['csv-json'] : []), 'word-counter', ...items.map(t => t.id)])].map(toolById).filter(Boolean).slice(0, 5);
  showSuggestions(`${esc(f.name)} · ${fmtBytes(f.size)}`, items, async id => {
    const t = toolById(id);
    if (t.textIn && textLike) App.pendingText = await f.text(); else App.pending = [f];
  });
}
function handleHomeText(text) {
  const items = suggestForText(text);
  showSuggestions(`Pasted text · ${text.length.toLocaleString()} characters`, items, () => { App.pendingText = text; });
}
function setupDropcard() {
  const z = $('#dcZone'), card = $('#dropcard');
  ['dragenter', 'dragover'].forEach(e => card.addEventListener(e, ev => { ev.preventDefault(); z.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(e => card.addEventListener(e, ev => { ev.preventDefault(); z.classList.remove('over'); }));
  card.addEventListener('drop', ev => { const f = ev.dataTransfer.files[0]; if (f) handleHomeFile(f); else { const t = ev.dataTransfer.getData('text'); if (t) handleHomeText(t); } });
  $('#dcInput').onchange = e => { const f = e.target.files[0]; if (f) handleHomeFile(f); e.target.value = ''; };
  $('#dcPaste').onclick = async () => {
    try {
      if (navigator.clipboard.read) {
        for (const item of await navigator.clipboard.read()) {
          const img = item.types.find(t => t.startsWith('image/'));
          if (img) { const b = await item.getType(img); handleHomeFile(new File([b], 'pasted-image.' + (EXT[img] || 'png'), { type: img })); return; }
        }
      }
      const t = await navigator.clipboard.readText(); if (t) handleHomeText(t); else toast('Clipboard is empty');
    } catch { toast('Press Ctrl V (⌘ V) to paste instead'); }
  };
}
document.addEventListener('paste', e => {
  if (!$('#dropcard') || e.target.closest('input,textarea')) return;
  const f = [...(e.clipboardData?.files || [])][0];
  if (f) { e.preventDefault(); handleHomeFile(f); return; }
  const t = e.clipboardData?.getData('text'); if (t) { e.preventDefault(); handleHomeText(t); }
});

/* ---------- CATEGORY ---------- */
function renderCat(id) {
  const c = CATS[id]; if (!c) return renderHome();
  document.title = `${c.name} tools · Locally`;
  const list = byPopular.filter(t => t.cat === id);
  main.innerHTML = `<div class="crumbs"><a href="#/">Home</a><span>/</span><span>${c.name}</span></div>
    <div class="tool-head">${catIcon(id)}<div><h1>${c.name} tools</h1><p>${c.desc} ${list.length} tools, all running locally.</p></div></div>
    <div class="grid">${list.map(card).join('')}</div>
    <section class="sec"><div class="sec-h"><div><h2>Other categories</h2></div></div><div class="cat-chips">${Object.keys(CATS).filter(k => k !== id).map(k => `<a class="cat-chip" href="#/c/${k}">${catIcon(k)}<b>${CATS[k].name}</b><small>${TOOLS.filter(t => t.cat === k).length}</small></a>`).join('')}</div></section>`;
}

/* ---------- TOOL ---------- */
function renderTool(id) {
  const t = toolById(id); if (!t) return renderHome();
  document.title = `${t.name}: free, private, in your browser · Locally`;
  trackRecent(id);
  const related = byPopular.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 4);
  main.innerHTML = `<div class="crumbs"><a href="#/">Home</a><span>/</span><a href="#/c/${t.cat}">${CATS[t.cat].name}</a><span>/</span><span>${esc(t.name)}</span></div>
    <div class="tool-head">${catIcon(t.cat)}<div style="flex:1;min-width:0"><h1>${esc(t.name)}</h1><p>${esc(t.desc)}</p><span class="badge"><i data-lucide="shield-check"></i>Runs 100% in your browser</span></div>
      <button class="star${isPinned(t.id) ? ' on' : ''}" data-pin="${t.id}" title="Pin to home" aria-label="Pin"><i data-lucide="star"></i></button></div>
    <div class="tool-body" id="toolRoot"></div>
    <div class="privacy"><i data-lucide="lock"></i><div><b style="color:var(--ink)">Private by design.</b> ${t.accepts ? 'Your files are opened and processed by your browser and are never uploaded.' : 'Everything you type stays on this page and is never sent anywhere.'}</div></div>
    ${related.length ? `<section class="sec"><div class="sec-h"><div><h2>More ${CATS[t.cat].name.toLowerCase()} tools</h2></div><a href="#/c/${t.cat}">See all →</a></div><div class="grid">${related.map(card).join('')}</div></section>` : ''}`;
  try { t.render($('#toolRoot')); } catch (e) { console.error(e); $('#toolRoot').innerHTML = `<div class="msg bad">Something went wrong loading this tool: ${esc(e.message)}</div>`; }
}

/* ---------- BROWSE / SAVED / SETTINGS ---------- */
function renderBrowse() {
  document.title = 'Browse tools · Locally';
  const cats = Object.keys(CATS);
  main.innerHTML = `<div class="tool-head"><div><h1>Browse</h1><p>${TOOLS.length} tools in ${cats.length} categories.</p></div></div>
    <div class="cat-chips" style="margin-bottom:22px">${cats.map(c => `<a class="cat-chip" href="#/c/${c}">${catIcon(c)}<b>${CATS[c].name}</b><small>${TOOLS.filter(t => t.cat === c).length}</small></a>`).join('')}</div>
    ${cats.map(c => { const list = byPopular.filter(t => t.cat === c); return `<section class="cat-block" id="cat-${c}">
      <div class="sec-h"><div><h2>${CATS[c].name}</h2><p>${CATS[c].desc}</p></div><a href="#/c/${c}">All ${list.length} →</a></div>
      <div class="grid">${list.slice(0, 4).map(card).join('')}</div></section>`; }).join('')}`;
}
function renderSaved() {
  document.title = 'Saved tools · Locally';
  const p = pins().map(toolById).filter(Boolean);
  const recent = store.get('recent', []).map(toolById).filter(Boolean);
  main.innerHTML = `<div class="tool-head"><div><h1>Saved</h1><p>Pinned tools live only in this browser.</p></div></div>
    ${p.length ? `<div class="grid">${p.map(card).join('')}</div>` : `<div class="msg info">Nothing pinned yet. Open any tool and tap the star.</div>`}
    ${recent.length ? `<section class="sec"><div class="sec-h"><div><h2>Recently used</h2></div></div><div class="grid">${recent.map(card).join('')}</div></section>` : ''}`;
}
function setTheme(mode) {
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  localStorage.setItem('locally.theme', mode === 'system' ? 'system' : (dark ? 'dark' : 'light'));
}
function lang() { return store.get('lang', 'en'); }
function setLang(v) { store.set('lang', v); applyLang(); }
function applyLang() {
  const hi = lang() === 'hi';
  document.documentElement.lang = hi ? 'hi' : 'en';
  const map = {
    categories: hi ? 'श्रेणियाँ' : 'Categories',
    credits: hi ? 'क्रेडिट' : 'Credits',
    settings: hi ? 'सेटिंग्स' : 'Settings',
    terms: hi ? 'नियम' : 'Terms',
    privacy: hi ? 'गोपनीयता' : 'Privacy',
    contact: hi ? 'संपर्क' : 'Contact',
  };
  $$('[data-i18n]').forEach(el => { if (map[el.dataset.i18n]) el.textContent = map[el.dataset.i18n]; });
  const dock = { home: hi ? 'होम' : 'Home', browse: hi ? 'ब्राउज़' : 'Browse', search: hi ? 'खोज' : 'Search', saved: hi ? 'सेव्ड' : 'Saved', settings: hi ? 'सेटिंग्स' : 'Settings' };
  $$('#dock [data-tab] span').forEach(s => { const tab = s.parentElement.dataset.tab; if (dock[tab]) s.textContent = dock[tab]; });
  $$('#hdrLang button').forEach(b => b.classList.toggle('on', b.dataset.v === lang()));
}
function renderSettings() {
  document.title = 'Settings · Locally';
  const cur = localStorage.getItem('locally.theme') || 'system';
  const L = lang();
  main.innerHTML = `<div class="tool-head"><div><h1>Settings</h1><p>Theme, language and data on this device only.</p></div></div>
    <div class="tool-body">
      <div class="settings-row"><div><b>Appearance</b><small>Light, dark, or follow the device</small></div>
        <div class="seg th"><button data-v="light" class="${cur === 'light' ? 'on' : ''}">Light</button>
          <button data-v="dark" class="${cur === 'dark' ? 'on' : ''}">Dark</button>
          <button data-v="system" class="${cur !== 'light' && cur !== 'dark' ? 'on' : ''}">System</button></div></div>
      <div class="settings-row"><div><b>Language</b><small>App chrome (English / हिन्दी)</small></div>
        <div class="seg lg"><button data-v="en" class="${L === 'en' ? 'on' : ''}">English</button>
          <button data-v="hi" class="${L === 'hi' ? 'on' : ''}">हिन्दी</button></div></div>
      <div class="settings-row"><div><b>Saved tools</b><small>${pins().length} pinned</small></div>
        <button class="btn sm" id="clrPins">Clear pins</button></div>
      <div class="settings-row"><div><b>Recent</b><small>${store.get('recent', []).length} tools</small></div>
        <button class="btn sm" id="clrRecent">Clear recent</button></div>
      <div class="settings-row"><div><b>Legal</b><small>Terms and privacy</small></div>
        <span class="links" style="margin:0"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="mailto:mahtoparmeshwar321@gmail.com">Contact</a></span></div>
      <div class="settings-row"><div><b>Parmeshwar Kumar Mahto</b><small>Credits · other projects</small></div>
        <a class="btn sm" href="https://github.com/Alan835217" target="_blank" rel="noopener"><i data-lucide="github"></i> GitHub</a></div>
      <p class="hint" style="margin-top:16px">${TOOLS.length} tools · files never leave this device</p>
    </div>`;
  $$('.th button', main).forEach(b => b.onclick = () => { setTheme(b.dataset.v); $$('.th button', main).forEach(x => x.classList.toggle('on', x === b)); });
  $$('.lg button', main).forEach(b => b.onclick = () => { store.set('lang', b.dataset.v); applyLang(); renderSettings(); });
  $('#clrPins').onclick = () => { store.set('pins', []); toast('Pins cleared'); renderSettings(); };
  $('#clrRecent').onclick = () => { store.set('recent', []); toast('Recent cleared'); renderSettings(); };
}
function renderTerms() {
  document.title = 'Terms of use · Locally';
  main.innerHTML = `<article class="legal">
    <p class="crumbs"><a href="#/">Home</a><span>/</span><span>Terms</span></p>
    <h1>Terms of use</h1>
    <p>Last updated 6 December 2026. Locally is provided by Parmeshwar Kumar Mahto.</p>
    <h2>The service</h2>
    <p>Locally is a free set of tools that run in your web browser on this device. There is no account, no paid plan, and no Locally server that receives your files.</p>
    <h2>Your responsibility</h2>
    <p>You are responsible for the files and text you process. Do not use the tools for illegal activity. Results (resumes, invoices, hashes, QR codes, health or money estimates) are helpers only — not professional, medical, tax or legal advice.</p>
    <h2>Accuracy</h2>
    <p>Browser limits, device memory and third-party helper libraries can affect output. Check important documents yourself before you submit them.</p>
    <h2>No warranty</h2>
    <p>The software is provided “as is”, without warranty of any kind, to the extent allowed by law.</p>
    <h2>Contact</h2>
    <p><a href="mailto:mahtoparmeshwar321@gmail.com">Contact</a> opens your mail app. Also see <a href="#/privacy">Privacy</a>.</p>
  </article>`;
}
function renderPrivacy() {
  document.title = 'Privacy · Locally';
  main.innerHTML = `<article class="legal">
    <p class="crumbs"><a href="#/">Home</a><span>/</span><span>Privacy</span></p>
    <h1>Privacy</h1>
    <p>Last updated 6 December 2026. Your files are read in this tab and are not uploaded to a Locally server. There is no Locally account.</p>
    <h2>What stays on your device</h2>
    <p>Pins, recent tools, theme and language are stored in this browser’s local storage only. File bytes are held in memory while a tool runs, then discarded when you leave the page or refresh.</p>
    <h2>What is not collected</h2>
    <p>Locally does not run an analytics pixel, does not sell data, and does not require sign-in. We cannot see the PDFs, photos or text you process.</p>
    <h2>Network</h2>
    <p>Loading this site fetches HTML, CSS, scripts, fonts and icons. Some tools also load a helper library from a public CDN (for example pdf-lib, JSZip, pdf.js, JsBarcode). Those library requests do not include your documents.</p>
    <h2>Children</h2>
    <p>The site is a general-purpose toolbox. Do not submit personal data of children if you do not have the right to do so.</p>
    <h2>Contact</h2>
    <p>Questions: <a href="mailto:mahtoparmeshwar321@gmail.com">Contact</a>. Also see <a href="#/terms">Terms</a>.</p>
  </article>`;
}

/* ---------- ROUTER ---------- */
function route() {
  const h = location.hash.slice(1) || '/';
  const parts = h.split('/').filter(Boolean);
  const kind = parts[0], id = parts[1];
  closePalette();
  closeDrawer();
  if (kind === 'tool') renderTool(id);
  else if (kind === 'c') renderCat(id);
  else if (kind === 'browse') renderBrowse();
  else if (kind === 'saved') renderSaved();
  else if (kind === 'settings') renderSettings();
  else if (kind === 'terms') renderTerms();
  else if (kind === 'privacy') renderPrivacy();
  else renderHome();
  main.classList.remove('page-enter');
  void main.offsetWidth;
  main.classList.add('page-enter');
  $$('.card, .cat-chip, .bento-box, .section-card, .how > div, .settings-row').forEach((el, i) => {
    el.classList.add('rise');
    el.style.setProperty('--d', Math.min(i * 0.045, 0.55) + 's');
  });
  syncDock();
  window.scrollTo({ top: 0, behavior: 'instant' });
  document.getElementById('topbar')?.classList.remove('hide');
}
window.addEventListener('hashchange', route);

/* ---------- COMMAND PALETTE ---------- */
let palSel = 0, palResults = [];
function search(qs) {
  const q = qs.toLowerCase().trim();
  if (!q) { const r = store.get('recent', []).map(toolById).filter(Boolean); return [...new Set([...r, ...byPopular])].slice(0, 12); }
  const toks = q.split(/\s+/);
  return TOOLS.map(t => {
    const name = t.name.toLowerCase(), hay = `${name} ${t.kw} ${t.desc} ${CATS[t.cat].name}`.toLowerCase();
    if (!toks.every(k => hay.includes(k))) return null;
    let s = 0;
    if (name.startsWith(q)) s += 100; else if (name.includes(q)) s += 60;
    toks.forEach(k => { if (name.includes(k)) s += 20; if (t.kw.includes(k)) s += 8; });
    s -= (t.popular ?? 50) * 0.2;
    return { t, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s).map(x => x.t);
}
function drawPalette() {
  const list = $('#palList');
  if (!palResults.length) { list.innerHTML = `<div class="pal-empty">No tools match. Try “image”, “pdf” or “calculator”.</div>`; return; }
  list.innerHTML = palResults.map((t, i) => `<a class="pal-item${i === palSel ? ' active' : ''}" href="#/tool/${t.id}" data-i="${i}">${catIcon(t.cat)}<div><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></div><em>${CATS[t.cat].name}</em></a>`).join('');
  $$('.pal-item', list).forEach(a => a.onmousemove = () => { if (palSel !== +a.dataset.i) { palSel = +a.dataset.i; $$('.pal-item', list).forEach((x, j) => x.classList.toggle('active', j === palSel)); } });
  list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
}
function openPalette(text = '') {
  $('#palette').hidden = false; const i = $('#palInput'); i.value = text; palSel = 0; palResults = search(text); drawPalette();
  setTimeout(() => i.focus(), 10);
  syncDock();
}
function closePalette() { $('#palette').hidden = true; syncDock(); }
$('#palInput').oninput = e => { palSel = 0; palResults = search(e.target.value); drawPalette(); };
$('#palInput').onkeydown = e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(palSel + 1, palResults.length - 1); drawPalette(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(palSel - 1, 0); drawPalette(); }
  else if (e.key === 'Enter' && palResults[palSel]) { location.hash = '/tool/' + palResults[palSel].id; closePalette(); }
};
$('#palette').onclick = e => { if (e.target.id === 'palette') closePalette(); };
$('#openPalette').onclick = () => openPalette();
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#palette').hidden ? openPalette() : closePalette(); }
  else if (e.key === 'Escape') closePalette();
  else if (e.key === '/' && !e.target.closest('input,textarea,select') && $('#palette').hidden) { e.preventDefault(); openPalette(); }
});

/* ---------- theme + footer ---------- */
if ($('#themeBtn')) $('#themeBtn').onclick = () => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
$$('#hdrLang button').forEach(b => b.onclick = () => setLang(b.dataset.v));
$('#footCats').innerHTML = Object.keys(CATS).map(c => `<a href="#/c/${c}">${CATS[c].name} tools</a>`).join('') + '<a href="#/tool/qr-generator">QR Code Generator</a><a href="#/tool/image-compressor">Compress to 100 KB</a><a href="#/tool/merge-pdf">Merge PDF</a>';
$('#yr').textContent = new Date().getFullYear();

/* ---------- drawer ---------- */
$('#drawerNav').innerHTML = Object.keys(CATS).map(c => `<a href="#/c/${c}" data-close-drawer>${catIcon(c)}<span>${CATS[c].name}</span><small>${TOOLS.filter(t => t.cat === c).length}</small></a>`).join('');
function openDrawer() {
  $('#drawer').hidden = false; $('#drawerBg').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeDrawer() {
  $('#drawer').hidden = true; $('#drawerBg').hidden = true;
  document.body.style.overflow = '';
}
$('#menuBtn').onclick = openDrawer;
$('#drawerClose').onclick = closeDrawer;
$('#drawerBg').onclick = closeDrawer;
document.addEventListener('click', e => { if (e.target.closest('[data-close-drawer]')) closeDrawer(); });

/* ---------- bottom dock ---------- */
function syncDock() {
  const h = location.hash.slice(1) || '/';
  let tab = 'home';
  if (h.startsWith('/browse') || h.startsWith('/c/')) tab = 'browse';
  else if (h.startsWith('/saved')) tab = 'saved';
  else if (h.startsWith('/settings')) tab = 'settings';
  else if (h.startsWith('/tool/')) tab = '';
  else if (!$('#palette').hidden) tab = 'search';
  const items = $$('#dock [data-tab]');
  items.forEach(el => el.classList.toggle('on', el.dataset.tab === tab));
  const pill = $('#dockPill');
  const on = items.find(el => el.classList.contains('on'));
  if (pill && on) {
    const r = on.getBoundingClientRect(), pr = $('#dock').getBoundingClientRect();
    pill.style.width = r.width * 0.72 + 'px';
    pill.style.left = (r.left - pr.left + r.width * 0.14) + 'px';
    pill.style.opacity = '1';
  } else if (pill) pill.style.opacity = '0';
}
$('#dockSearch').onclick = () => { if ($('#palette').hidden) openPalette(); else closePalette(); syncDock(); };
window.addEventListener('resize', syncDock);

applyLang();
route();
syncDock();
