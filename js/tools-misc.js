/* ================= DESIGN ================= */
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
function rgbToHsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [Math.round(h), Math.round(s * 100), Math.round(l * 100)]; }
function hslToRgb(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255].map(Math.round); }
const lum = ([r, g, b]) => { const c = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * c(r) + .7152 * c(g) + .0722 * c(b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

T({
  id: 'color-converter', cat: 'design', popular: 17,
  name: 'Colour Picker & Converter', desc: 'HEX, RGB and HSL in one place, with tints, shades and contrast checks.',
  kw: 'color colour picker hex rgb hsl convert palette shades tints contrast wcag accessibility',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="two">
      <div class="stack"><div class="sw" style="height:160px;border-radius:16px;border:1px solid var(--line);display:flex;align-items:end;padding:14px;font:600 14px var(--mono)"></div>
      <div class="inline"><input type="color" class="pk" value="#ff5a1f"><input type="text" class="hx mono" value="#ff5a1f"></div></div>
      <div class="kv vals"></div></div>
      <div class="field"><label>Tints &amp; shades (click to copy)</label><div class="swatches tints"></div></div>
      <div class="field"><label>Contrast (WCAG)</label><div class="stats con"></div></div></div>`;
    const q = s => root.querySelector(s);
    const set = hex => {
      const rgb = hexToRgb(hex), [h, s, l] = rgbToHsl(...rgb), x = rgbToHex(...rgb);
      q('.pk').value = x; q('.sw').style.background = x;
      const tc = contrast(rgb, [255, 255, 255]) > contrast(rgb, [0, 0, 0]) ? '#fff' : '#000'; q('.sw').style.color = tc; q('.sw').textContent = x.toUpperCase();
      const vals = { HEX: x.toUpperCase(), RGB: `rgb(${rgb.join(', ')})`, HSL: `hsl(${h}, ${s}%, ${l}%)`, 'CSS var': `--brand: ${x};`, 'Tailwind': `bg-[${x}]` };
      q('.vals').innerHTML = Object.entries(vals).map(([k, v]) => `<div><span>${k}</span><code>${v}</code><button class="btn sm ghost" data-copy="${v}"><i data-lucide="copy"></i></button></div>`).join('');
      $$('[data-copy]', q('.vals')).forEach(b => b.onclick = () => copyText(b.dataset.copy));
      q('.tints').innerHTML = [95, 85, 72, 60, 50, 40, 30, 20, 10].map(L => { const c = rgbToHex(...hslToRgb(h, s, L)); return `<button style="background:${c};color:${L > 55 ? '#000' : '#fff'}" data-c="${c}" title="${c}">${c}</button>`; }).join('');
      $$('[data-c]', q('.tints')).forEach(b => b.onclick = () => { copyText(b.dataset.c, b.dataset.c + ' copied'); set(b.dataset.c); });
      const card = (lbl, bg, fg) => { const r = contrast(hexToRgb(bg), hexToRgb(fg)); return `<div class="stat" style="background:${bg};color:${fg};border-color:var(--line)"><span style="color:inherit;opacity:.8">${lbl}</span><b>${r.toFixed(2)}:1</b><small>${r >= 7 ? 'AAA ✓' : r >= 4.5 ? 'AA ✓' : r >= 3 ? 'AA large only' : 'Fails ✗'}</small></div>`; };
      q('.con').innerHTML = card('White text on colour', x, '#ffffff') + card('Black text on colour', x, '#000000') + card('Colour text on white', '#ffffff', x);
    };
    q('.pk').oninput = () => { q('.hx').value = q('.pk').value; set(q('.pk').value); };
    q('.hx').oninput = () => { const v = q('.hx').value.trim(), m = v.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i), r = v.match(/(\d+)\D+(\d+)\D+(\d+)/); if (m) set('#' + m[1]); else if (/^rgb/i.test(v) && r) set(rgbToHex(+r[1], +r[2], +r[3])); };
    set('#ff5a1f');
  }
});

T({
  id: 'gradient-generator', cat: 'design', popular: 33,
  name: 'CSS Gradient Generator', desc: 'Build linear or radial gradients visually and copy the CSS.',
  kw: 'gradient css linear radial background generator colors',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="pv" style="height:220px;border-radius:18px;border:1px solid var(--line)"></div>
      <div class="controls"><div class="field"><label>Type</label><div class="seg ty"><button data-v="linear" class="on">Linear</button><button data-v="radial">Radial</button><button data-v="conic">Conic</button></div></div>
      <div class="field ang"><label>Angle <b class="av">135°</b></label><input type="range" class="a" min="0" max="360" value="135"></div>
      <div class="field"><label>Colours</label><div class="inline cols"></div></div></div>
      <div class="actions"><button class="btn add">+ Colour</button><button class="btn rnd"><i data-lucide="shuffle"></i> Random</button></div>
      <div class="out css"></div><div class="actions cp"></div></div>`;
    const q = s => root.querySelector(s); let cols = ['#ff5a1f', '#ffb347', '#7c3aed'];
    const css = () => { const t = type(), a = q('.a').value; return `${t}-gradient(${t === 'linear' ? a + 'deg, ' : t === 'conic' ? `from ${a}deg, ` : 'circle, '}${cols.join(', ')})`; };
    const draw = () => {
      q('.cols').innerHTML = cols.map((c, i) => `<input type="color" value="${c}" data-i="${i}" title="Right-click to remove">`).join('');
      $$('[data-i]', root).forEach(inp => { inp.oninput = () => { cols[inp.dataset.i] = inp.value; upd(); }; inp.oncontextmenu = e => { e.preventDefault(); if (cols.length > 2) { cols.splice(inp.dataset.i, 1); draw(); } }; });
      upd();
    };
    const upd = () => { q('.av').textContent = q('.a').value + '°'; q('.ang').hidden = type() === 'radial'; q('.pv').style.background = css(); q('.css').textContent = `background: ${css()};`; };
    const type = seg(q('.ty'), upd); q('.a').oninput = upd;
    q('.add').onclick = () => { if (cols.length < 6) { cols.push(rgbToHex(...hslToRgb(Math.random() * 360, 80, 60))); draw(); } };
    q('.rnd').onclick = () => { const h = Math.random() * 360; cols = [0, 40, 80].slice(0, cols.length).map(d => rgbToHex(...hslToRgb((h + d) % 360, 75 + Math.random() * 20, 50 + Math.random() * 15))); q('.a').value = Math.floor(Math.random() * 360); draw(); };
    q('.cp').append(copyBtn(() => `background: ${css()};`, 'Copy CSS')); draw();
  }
});

T({
  id: 'box-shadow', cat: 'design', popular: 42,
  name: 'Box Shadow Generator', desc: 'Dial in soft, hard or inset shadows and copy the CSS.',
  kw: 'box shadow css generator drop shadow inset elevation',
  render(root) {
    const R = [['x', 'Offset X', -60, 60, 0], ['y', 'Offset Y', -60, 60, 12], ['b', 'Blur', 0, 120, 32], ['s', 'Spread', -40, 40, -8], ['o', 'Opacity', 0, 100, 22], ['r', 'Radius', 0, 60, 18]];
    root.innerHTML = `<div class="two"><div style="display:grid;place-items:center;min-height:300px;border-radius:18px;background:var(--surface-2)"><div class="bx" style="width:160px;height:160px;background:var(--surface)"></div></div>
      <div class="stack">${R.map(r => `<div class="field"><label>${r[1]} <b data-v="${r[0]}"></b></label><input type="range" data-r="${r[0]}" min="${r[2]}" max="${r[3]}" value="${r[4]}"></div>`).join('')}
      <div class="inline"><input type="color" class="c" value="#17150f"><label class="check"><input type="checkbox" class="in"> Inset</label></div></div></div>
      <div class="out css" style="margin-top:16px"></div><div class="actions cp" style="margin-top:10px"></div>`;
    const q = s => root.querySelector(s), v = k => +q(`[data-r="${k}"]`).value;
    const css = () => { const [r, g, b] = hexToRgb(q('.c').value); return `${q('.in').checked ? 'inset ' : ''}${v('x')}px ${v('y')}px ${v('b')}px ${v('s')}px rgba(${r}, ${g}, ${b}, ${(v('o') / 100).toFixed(2)})`; };
    const upd = () => { R.forEach(r => q(`[data-v="${r[0]}"]`).textContent = v(r[0]) + (r[0] === 'o' ? '%' : 'px')); q('.bx').style.boxShadow = css(); q('.bx').style.borderRadius = v('r') + 'px'; q('.css').textContent = `box-shadow: ${css()};\nborder-radius: ${v('r')}px;`; };
    $$('input', root).forEach(i => i.oninput = upd); q('.cp').append(copyBtn(() => q('.css').textContent, 'Copy CSS')); upd();
  }
});

/* ================= UTILITIES ================= */
T({
  id: 'qr-generator', cat: 'utilities', popular: 2, textIn: true,
  name: 'QR Code Generator', desc: 'Make a QR code for a link, UPI ID, Wi-Fi or any text. Download PNG or SVG.',
  kw: 'qr code generator link url wifi upi text barcode scan',
  render(root) {
    root.innerHTML = `<div class="two"><div class="stack">
      <div class="seg ty"><button data-v="text" class="on">Link / Text</button><button data-v="wifi">Wi-Fi</button><button data-v="upi">UPI</button></div>
      <div class="f-text"><textarea class="tx" style="min-height:110px" placeholder="https://…">https://example.com</textarea></div>
      <div class="f-wifi stack" hidden><div class="field"><label>Network name</label><input type="text" class="ws" value="Home WiFi"></div><div class="field"><label>Password</label><input type="text" class="wp" value=""></div><div class="field"><label>Security</label><select class="we"><option>WPA</option><option>WEP</option><option value="nopass">None</option></select></div></div>
      <div class="f-upi stack" hidden><div class="field"><label>UPI ID</label><input type="text" class="ui" placeholder="name@bank"></div><div class="field"><label>Payee name</label><input type="text" class="un" placeholder="Shop name"></div><div class="field"><label>Amount (optional)</label><input type="number" class="ua" placeholder="₹"></div></div>
      <div class="controls"><div class="field"><label>Colour</label><div class="inline"><input type="color" class="fg" value="#17150f"><input type="color" class="bg" value="#ffffff"></div></div>
      <div class="field"><label>Error correction</label><select class="ec"><option value="L">Low</option><option value="M" selected>Medium</option><option value="Q">High</option><option value="H">Highest</option></select></div></div>
      </div>
      <div class="stack" style="align-items:center"><div class="preview" style="padding:18px;width:100%;align-items:center"><canvas class="cv" width="300" height="300" style="width:280px;height:280px;image-rendering:pixelated"></canvas></div>
      <div class="actions"><button class="btn primary png"><i data-lucide="download"></i> PNG</button><button class="btn svg"><i data-lucide="download"></i> SVG</button></div><div class="msgs"></div></div></div>`;
    const q = s => root.querySelector(s); let qr = null;
    const data = () => {
      const t = type();
      if (t === 'wifi') { const e = s => s.replace(/([\\;,":])/g, '\\$1'); return `WIFI:T:${q('.we').value};S:${e(q('.ws').value)};P:${e(q('.wp').value)};;`; }
      if (t === 'upi') { const p = new URLSearchParams({ pa: q('.ui').value.trim(), pn: q('.un').value.trim() }); if (+q('.ua').value) p.set('am', (+q('.ua').value).toFixed(2)); p.set('cu', 'INR'); return 'upi://pay?' + p.toString(); }
      return q('.tx').value;
    };
    const render = debounce(async () => {
      try { await loadScript(QRLIB); } catch (e) { q('.msgs').innerHTML = `<div class="msg bad">${e.message}</div>`; return; }
      const d = data(); q('.msgs').innerHTML = '';
      if (!d) return;
      try { qr = qrcode(0, q('.ec').value); qr.addData(unescape(encodeURIComponent(d))); qr.make(); }
      catch { qr = null; q('.msgs').innerHTML = '<div class="msg bad">Too much text for one QR code. Shorten it or lower error correction.</div>'; return; }
      paint(q('.cv'), 300);
    }, 120);
    const paint = (c, size) => {
      const n = qr.getModuleCount(), m = 4, cell = size / (n + m * 2), ctx = c.getContext('2d');
      c.width = c.height = size; ctx.fillStyle = q('.bg').value; ctx.fillRect(0, 0, size, size); ctx.fillStyle = q('.fg').value;
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) ctx.fillRect(Math.floor((k + m) * cell), Math.floor((r + m) * cell), Math.ceil(cell), Math.ceil(cell));
    };
    const type = seg(q('.ty'), t => { ['text', 'wifi', 'upi'].forEach(x => q('.f-' + x).hidden = x !== t); render(); });
    $$('input,textarea,select', root).forEach(i => i.oninput = render);
    q('.png').onclick = async () => { if (!qr) return; const c = makeCanvas(1024, 1024); paint(c, 1024); download(await canvasBlob(c, 'image/png'), 'qr-code.png'); };
    q('.svg').onclick = () => {
      if (!qr) return; const n = qr.getModuleCount(), m = 4; let p = '';
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) p += `M${k + m} ${r + m}h1v1h-1z`;
      download(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + m * 2} ${n + m * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${q('.bg').value}"/><path d="${p}" fill="${q('.fg').value}"/></svg>`], { type: 'image/svg+xml' }), 'qr-code.svg');
    };
    const pre = takeText(); if (pre) q('.tx').value = pre.trim();
    render();
  }
});

T({
  id: 'password-generator', cat: 'utilities', popular: 11,
  name: 'Password Generator', desc: 'Strong random passwords and passphrases made with your browser’s secure randomness.',
  kw: 'password generator strong random secure passphrase',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="inline"><input type="text" class="pw mono" readonly style="font-size:20px;height:58px"><button class="btn primary gen" style="height:58px"><i data-lucide="refresh-cw"></i></button></div>
      <div class="meter"><i class="mt"></i></div><div class="result-line st"></div>
      <div class="field"><label>Length <b class="lv">16</b></label><input type="range" class="ln" min="6" max="64" value="16"></div>
      <div class="checks"><label class="check"><input type="checkbox" data-s="upper" checked> A–Z</label><label class="check"><input type="checkbox" data-s="lower" checked> a–z</label><label class="check"><input type="checkbox" data-s="digit" checked> 0–9</label><label class="check"><input type="checkbox" data-s="sym" checked> !@#$</label><label class="check"><input type="checkbox" class="sim"> Avoid look-alikes (O0Il1)</label></div>
      <div class="actions cp"></div></div>`;
    const q = s => root.querySelector(s);
    const SETS = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digit: '0123456789', sym: '!@#$%^&*()-_=+[]{};:,.?/' };
    const rnd = n => { const lim = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
    const gen = () => {
      const L = +q('.ln').value; q('.lv').textContent = L;
      let sets = $$('[data-s]', root).filter(c => c.checked).map(c => SETS[c.dataset.s]);
      if (!sets.length) { q('[data-s="lower"]').checked = true; sets = [SETS.lower]; }
      if (q('.sim').checked) sets = sets.map(s => s.replace(/[O0Il1|]/g, ''));
      const all = sets.join(''); let pw = sets.map(s => s[rnd(s.length)]);
      while (pw.length < L) pw.push(all[rnd(all.length)]);
      for (let i = pw.length - 1; i > 0; i--) { const j = rnd(i + 1); [pw[i], pw[j]] = [pw[j], pw[i]]; }
      q('.pw').value = pw.slice(0, L).join('');
      const bits = Math.round(L * Math.log2(all.length)), lvl = bits < 40 ? ['Weak', 'var(--bad)', 25] : bits < 64 ? ['Okay', 'var(--warn)', 50] : bits < 100 ? ['Strong', 'var(--good)', 78] : ['Very strong', 'var(--good)', 100];
      q('.mt').style.width = lvl[2] + '%'; q('.mt').style.background = lvl[1];
      q('.st').innerHTML = `<b>${lvl[0]}</b> · about ${bits} bits of entropy`;
    };
    q('.gen').onclick = gen; $$('input[type=checkbox],input[type=range]', root).forEach(i => i.oninput = gen);
    q('.cp').append(copyBtn(() => q('.pw').value, 'Copy password')); gen();
  }
});

T({
  id: 'unit-converter', cat: 'utilities', popular: 23,
  name: 'Unit Converter', desc: 'Length, weight, temperature, area, volume, speed and data sizes, including Indian units.',
  kw: 'unit convert length weight temperature area volume km miles kg pounds celsius fahrenheit bigha acre sq ft data mb gb',
  render(root) {
    const U = {
      Length: { m: 1, km: 1000, cm: .01, mm: .001, mile: 1609.344, yard: .9144, foot: .3048, inch: .0254 },
      Weight: { kg: 1, g: .001, mg: 1e-6, tonne: 1000, quintal: 100, pound: .45359237, ounce: .028349523 },
      Area: { 'sq m': 1, 'sq ft': .09290304, 'sq yard (gaj)': .83612736, acre: 4046.8564224, hectare: 10000, 'bigha (Bihar)': 2529.29, 'kattha (Bihar)': 126.46, 'sq km': 1e6 },
      Volume: { litre: 1, ml: .001, 'cubic m': 1000, 'US gallon': 3.785411784, 'cup (US)': .2365882365 },
      Speed: { 'km/h': 1, 'm/s': 3.6, mph: 1.609344, knot: 1.852 },
      Data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
      Temperature: { '°C': 'c', '°F': 'f', K: 'k' },
    };
    root.innerHTML = `<div class="stack"><div class="chips cats">${Object.keys(U).map((k, i) => `<button class="chip${i ? '' : ' on'}" data-k="${k}">${k}</button>`).join('')}</div>
      <div class="controls" style="grid-template-columns:1fr auto 1fr;align-items:end"><div class="field"><label>From</label><input type="number" class="v" value="1"><select class="f"></select></div>
      <button class="btn sw" aria-label="Swap"><i data-lucide="arrow-left-right"></i></button>
      <div class="field"><label>To</label><input type="text" class="r" readonly><select class="t"></select></div></div>
      <div class="kv all"></div><p class="hint bn" hidden>Bigha and kattha vary by district. Values shown use a common Bihar measure (1 bigha = 20 kattha ≈ 27,225 sq ft).</p></div>`;
    const q = s => root.querySelector(s); let cat = 'Length';
    const toC = (v, u) => u === 'c' ? v : u === 'f' ? (v - 32) * 5 / 9 : v - 273.15, fromC = (v, u) => u === 'c' ? v : u === 'f' ? v * 9 / 5 + 32 : v + 273.15;
    const conv = (v, f, t) => cat === 'Temperature' ? fromC(toC(v, U[cat][f]), U[cat][t]) : v * U[cat][f] / U[cat][t];
    const fmt = x => Math.abs(x) >= 1e-4 && Math.abs(x) < 1e12 ? (+x.toPrecision(10)).toLocaleString('en-IN', { maximumFractionDigits: 6 }) : x.toExponential(4);
    const fill = () => { const ks = Object.keys(U[cat]); q('.f').innerHTML = q('.t').innerHTML = ks.map(k => `<option>${k}</option>`).join(''); q('.t').selectedIndex = 1; q('.bn').hidden = cat !== 'Area'; upd(); };
    const upd = () => { const v = +q('.v').value || 0, f = q('.f').value; q('.r').value = fmt(conv(v, f, q('.t').value)); q('.all').innerHTML = Object.keys(U[cat]).filter(k => k !== f).map(k => `<div><span>${k}</span><code>${fmt(conv(v, f, k))}</code></div>`).join(''); };
    $$('[data-k]', root).forEach(b => b.onclick = () => { cat = b.dataset.k; $$('[data-k]', root).forEach(x => x.classList.toggle('on', x === b)); fill(); });
    q('.v').oninput = upd; q('.f').onchange = upd; q('.t').onchange = upd;
    q('.sw').onclick = () => { const a = q('.f').value; q('.f').value = q('.t').value; q('.t').value = a; upd(); };
    fill();
  }
});

/* ================= MONEY ================= */
function sliderField(cls, label, val, min, max, step, unit) {
  return `<div class="field"><label>${label}</label><div class="inline"><input type="number" class="${cls}" value="${val}" min="${min}" max="${max}" step="${step}"><span>${unit}</span></div><input type="range" class="${cls}-r" value="${val}" min="${min}" max="${max}" step="${step}"></div>`;
}
function bindSliders(root, keys, cb) {
  keys.forEach(k => { const n = $('.' + k, root), r = $('.' + k + '-r', root); n.oninput = () => { r.value = n.value; cb(); }; r.oninput = () => { n.value = r.value; cb(); }; });
}
const donut = (a, b, ca = 'var(--ink)', cb = 'var(--accent)') => { const p = a / (a + b) * 100 || 0; return `<div class="donut" style="background:conic-gradient(${ca} 0 ${p}%, ${cb} ${p}% 100%)"></div>`; };

T({
  id: 'emi-calculator', cat: 'money', popular: 13,
  name: 'EMI Calculator', desc: 'Monthly EMI, total interest and a year-by-year schedule for home, car or education loans.',
  kw: 'emi loan calculator home loan car loan personal education interest monthly installment',
  render(root) {
    root.innerHTML = `<div class="two"><div class="stack">${sliderField('p', 'Loan amount', 1000000, 10000, 20000000, 10000, '₹')}${sliderField('r', 'Interest rate (yearly)', 8.5, 1, 30, 0.05, '%')}${sliderField('n', 'Tenure', 10, 1, 30, 1, 'years')}</div>
      <div class="stack"><div class="stat big"><span>Monthly EMI</span><b class="emi"></b></div><div class="chart-row"><div class="dn"></div><div class="legend lg"></div></div></div></div>
      <div class="field" style="margin-top:20px"><label>Year-by-year schedule</label><div class="table-wrap"><table><thead><tr><th>Year</th><th>Principal paid</th><th>Interest paid</th><th>Balance</th></tr></thead><tbody class="tb"></tbody></table></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      const P = +q('.p').value || 0, r = (+q('.r').value || 0) / 1200, n = Math.round((+q('.n').value || 1) * 12);
      const emi = r ? P * r * (1 + r) ** n / ((1 + r) ** n - 1) : P / n, total = emi * n, int = total - P;
      q('.emi').textContent = inr(emi);
      q('.dn').innerHTML = donut(P, int);
      q('.lg').innerHTML = `<div><i style="background:var(--ink)"></i>Principal <b>${inr(P)}</b></div><div><i style="background:var(--accent)"></i>Interest <b>${inr(int)}</b></div><div>Total payable <b>${inr(total)}</b></div>`;
      let bal = P, rows = '';
      for (let y = 1; y <= Math.ceil(n / 12); y++) { let pp = 0, ip = 0; for (let m = 0; m < 12 && bal > 0.01; m++) { const i = bal * r, pr = Math.min(emi - i, bal); ip += i; pp += pr; bal -= pr; } rows += `<tr><td>Year ${y}</td><td>${inr(pp)}</td><td>${inr(ip)}</td><td>${inr(Math.max(0, bal))}</td></tr>`; }
      q('.tb').innerHTML = rows;
    };
    bindSliders(root, ['p', 'r', 'n'], upd); upd();
  }
});

T({
  id: 'sip-calculator', cat: 'money', popular: 21,
  name: 'SIP Calculator', desc: 'See what a monthly SIP could grow to, with an optional yearly step-up.',
  kw: 'sip mutual fund investment calculator returns step up monthly compounding wealth',
  render(root) {
    root.innerHTML = `<div class="two"><div class="stack">${sliderField('p', 'Monthly investment', 5000, 500, 200000, 500, '₹')}${sliderField('r', 'Expected return (yearly)', 12, 1, 30, 0.5, '%')}${sliderField('n', 'Time period', 10, 1, 40, 1, 'years')}${sliderField('s', 'Yearly step-up', 0, 0, 25, 1, '%')}</div>
      <div class="stack"><div class="stat big"><span>Estimated value</span><b class="fv"></b></div><div class="chart-row"><div class="dn"></div><div class="legend lg"></div></div><p class="hint">Returns are assumed, not guaranteed. Mutual fund investments carry market risk.</p></div></div>
      <div class="field" style="margin-top:20px"><label>Growth by year</label><div class="table-wrap"><table><thead><tr><th>Year</th><th>Invested</th><th>Value</th><th>Gain</th></tr></thead><tbody class="tb"></tbody></table></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      let P = +q('.p').value || 0; const i = (+q('.r').value || 0) / 1200, n = (+q('.n').value || 1) * 12, st = (+q('.s').value || 0) / 100;
      let bal = 0, inv = 0, rows = '';
      for (let m = 1; m <= n; m++) { if (m > 1 && (m - 1) % 12 === 0) P *= 1 + st; inv += P; bal = (bal + P) * (1 + i); if (m % 12 === 0) rows += `<tr><td>Year ${m / 12}</td><td>${inr(inv)}</td><td>${inr(bal)}</td><td>${inr(bal - inv)}</td></tr>`; }
      q('.fv').textContent = inr(bal); q('.dn').innerHTML = donut(inv, bal - inv, 'var(--ink)', 'var(--good)');
      q('.lg').innerHTML = `<div><i style="background:var(--ink)"></i>Invested <b>${inr(inv)}</b></div><div><i style="background:var(--good)"></i>Est. returns <b>${inr(bal - inv)}</b></div><div>Wealth gained <b>${inv ? (bal / inv).toFixed(2) : 0}×</b></div>`;
      q('.tb').innerHTML = rows;
    };
    bindSliders(root, ['p', 'r', 'n', 's'], upd); upd();
  }
});

T({
  id: 'gst-calculator', cat: 'money', popular: 31,
  name: 'GST Calculator', desc: 'Add or remove GST from a price and see the CGST/SGST split.',
  kw: 'gst tax calculator india cgst sgst igst inclusive exclusive invoice',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Amount</label><div class="inline"><span>₹</span><input type="number" class="a" value="1000"></div></div>
      <div class="field"><label>GST rate</label><div class="inline"><input type="number" class="r" value="18" step="0.25"><span>%</span></div></div>
      <div class="field"><label>Price is</label><div class="seg m"><button data-v="ex" class="on">Before GST</button><button data-v="in">GST included</button></div></div></div>
      <div class="chips">${[0, 0.25, 3, 5, 18, 40].map(r => `<button class="chip" data-r="${r}">${r}%</button>`).join('')}</div>
      <div class="stats"><div class="stat"><span>Net price</span><b class="net"></b></div><div class="stat"><span>CGST</span><b class="cg"></b></div><div class="stat"><span>SGST</span><b class="sg"></b></div><div class="stat"><span>Total GST (IGST)</span><b class="gs"></b></div><div class="stat big"><span>Final price</span><b class="tot"></b></div></div>
      <p class="hint">Main slabs since the September 2025 GST reform are 5% and 18%, with 40% for luxury and “sin” goods. You can still type any rate.</p></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      const a = +q('.a').value || 0, r = (+q('.r').value || 0) / 100, net = mode() === 'ex' ? a : a / (1 + r), g = net * r;
      q('.net').textContent = inr(net, 2); q('.cg').textContent = q('.sg').textContent = inr(g / 2, 2); q('.gs').textContent = inr(g, 2); q('.tot').textContent = inr(net + g, 2);
      $$('[data-r]', root).forEach(c => c.classList.toggle('on', +c.dataset.r === +q('.r').value));
    };
    const mode = seg(q('.m'), upd); q('.a').oninput = q('.r').oninput = upd;
    $$('[data-r]', root).forEach(c => c.onclick = () => { q('.r').value = c.dataset.r; upd(); }); upd();
  }
});

T({
  id: 'fd-calculator', cat: 'money', popular: 38,
  name: 'FD Calculator', desc: 'Fixed deposit maturity value with quarterly, monthly or yearly compounding.',
  kw: 'fd fixed deposit calculator bank interest maturity compounding rd',
  render(root) {
    root.innerHTML = `<div class="two"><div class="stack">${sliderField('p', 'Deposit', 100000, 1000, 10000000, 1000, '₹')}${sliderField('r', 'Interest rate (yearly)', 7, 1, 15, 0.05, '%')}${sliderField('n', 'Tenure', 5, 1, 20, 1, 'years')}
      <div class="field"><label>Compounding</label><select class="c"><option value="4">Quarterly (most banks)</option><option value="12">Monthly</option><option value="2">Half-yearly</option><option value="1">Yearly</option></select></div></div>
      <div class="stack"><div class="stat big"><span>Maturity value</span><b class="mv"></b></div><div class="stats"><div class="stat"><span>Interest earned</span><b class="ie"></b></div><div class="stat"><span>Effective yearly</span><b class="ey"></b></div></div><p class="hint">Before TDS. Interest is taxable at your income-tax slab.</p></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => { const P = +q('.p').value || 0, r = (+q('.r').value || 0) / 100, t = +q('.n').value || 1, k = +q('.c').value, A = P * (1 + r / k) ** (k * t); q('.mv').textContent = inr(A); q('.ie').textContent = inr(A - P); q('.ey').textContent = (((1 + r / k) ** k - 1) * 100).toFixed(2) + '%'; };
    bindSliders(root, ['p', 'r', 'n'], upd); q('.c').onchange = upd; upd();
  }
});

/* ================= CALCULATORS ================= */
T({
  id: 'percentage-calculator', cat: 'calculators', popular: 35,
  name: 'Percentage Calculator', desc: 'X% of Y, X as a % of Y, and percentage increase or decrease.',
  kw: 'percentage percent calculator increase decrease change marks of',
  render(root) {
    const card = (k, a, mid, b, def) => `<div class="tool-body" style="box-shadow:none;padding:18px"><div class="inline" style="flex-wrap:wrap"><span>${a}</span><input type="number" class="${k}1" value="${def[0]}" style="width:110px"><span>${mid}</span><input type="number" class="${k}2" value="${def[1]}" style="width:110px"><span>${b}</span></div><div class="stat" style="margin-top:12px"><span>Answer</span><b class="${k}o"></b></div></div>`;
    root.innerHTML = `<div class="stack">${card('a', 'What is', '% of', '?', [15, 2400])}${card('b', '', 'is what % of', '?', [432, 500])}${card('c', 'From', 'to', '% change?', [800, 1000])}</div>`;
    const v = c => +root.querySelector('.' + c).value, o = (c, t) => root.querySelector('.' + c).textContent = t;
    const upd = () => {
      o('ao', num(v('a1') * v('a2') / 100, 4));
      o('bo', v('b2') ? num(v('b1') / v('b2') * 100, 4) + '%' : '–');
      const ch = v('c1') ? (v('c2') - v('c1')) / Math.abs(v('c1')) * 100 : NaN; o('co', isNaN(ch) ? '–' : (ch >= 0 ? '▲ +' : '▼ ') + num(ch, 4) + '%');
    };
    $$('input', root).forEach(i => i.oninput = upd); upd();
  }
});

T({
  id: 'age-calculator', cat: 'calculators', popular: 37,
  name: 'Age Calculator', desc: 'Exact age in years, months and days for forms with an age limit “as on” a date.',
  kw: 'age calculator date of birth dob years months days as on cutoff exam eligibility days between dates',
  render(root) {
    const today = new Date().toISOString().slice(0, 10);
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Date of birth</label><input type="date" class="d" value="2004-08-15"></div><div class="field"><label>Age as on</label><input type="date" class="t" value="${today}"></div></div>
      <div class="stat big"><span>Age</span><b class="ag"></b></div><div class="stats more"></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      const a = new Date(q('.d').value), b = new Date(q('.t').value); if (isNaN(a) || isNaN(b)) return;
      if (b < a) { q('.ag').textContent = 'The date is before birth'; q('.more').innerHTML = ''; return; }
      let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
      if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
      const days = Math.round((b - a) / 864e5);
      let nb = new Date(b.getFullYear(), a.getMonth(), a.getDate()); if (nb < b) nb.setFullYear(b.getFullYear() + 1);
      const toNb = Math.round((nb - b) / 864e5);
      q('.ag').textContent = `${y} years, ${m} months, ${d} days`;
      q('.more').innerHTML = [['Total months', y * 12 + m], ['Total weeks', Math.floor(days / 7)], ['Total days', days], ['Next birthday', toNb ? `in ${toNb} days` : 'Today 🎉'], ['Born on a', a.toLocaleDateString('en-IN', { weekday: 'long' })]].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${typeof v === 'number' ? v.toLocaleString('en-IN') : v}</b></div>`).join('');
    };
    q('.d').oninput = q('.t').oninput = upd; upd();
  }
});

T({
  id: 'bmi-calculator', cat: 'calculators', popular: 39,
  name: 'BMI Calculator', desc: 'Body mass index in metric or feet/inches, with the healthy weight range for your height.',
  kw: 'bmi body mass index health weight height calculator',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="seg u"><button data-v="m" class="on">cm / kg</button><button data-v="i">ft·in / kg</button></div>
      <div class="controls"><div class="field fm"><label>Height</label><div class="inline"><input type="number" class="cm" value="170"><span>cm</span></div></div>
      <div class="field fi" hidden><label>Height</label><div class="inline"><input type="number" class="ft" value="5"><span>ft</span><input type="number" class="in" value="7"><span>in</span></div></div>
      <div class="field"><label>Weight</label><div class="inline"><input type="number" class="kg" value="65"><span>kg</span></div></div></div>
      <div class="stats"><div class="stat big"><span>BMI</span><b class="b"></b></div><div class="stat"><span>Category</span><b class="c"></b></div><div class="stat"><span>Healthy weight</span><b class="h"></b></div></div>
      <div class="meter" style="height:12px;background:linear-gradient(90deg,#60a5fa 0 18%,#22c55e 18% 50%,#f59e0b 50% 70%,#ef4444 70%)"><i class="pt" style="width:4px;background:var(--ink);margin-left:0"></i></div>
      <p class="hint">Uses WHO adult categories. For many South Asian adults, health risk rises from a BMI of 23, so treat 23–25 as a nudge.</p></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      const hm = (unit() === 'm' ? +q('.cm').value : (+q('.ft').value * 12 + +q('.in').value) * 2.54) / 100, kg = +q('.kg').value;
      if (!hm || !kg) return; const b = kg / hm / hm;
      const c = b < 18.5 ? ['Underweight', '#3b82f6'] : b < 25 ? ['Healthy', 'var(--good)'] : b < 30 ? ['Overweight', 'var(--warn)'] : ['Obese', 'var(--bad)'];
      q('.b').textContent = b.toFixed(1); q('.c').textContent = c[0]; q('.c').style.color = c[1];
      q('.h').textContent = `${(18.5 * hm * hm).toFixed(1)}–${(24.9 * hm * hm).toFixed(1)} kg`;
      q('.pt').style.marginLeft = clamp((b - 10) / 30 * 100, 0, 99) + '%';
    };
    const unit = seg(q('.u'), v => { q('.fm').hidden = v !== 'm'; q('.fi').hidden = v === 'm'; upd(); });
    $$('input', root).forEach(i => i.oninput = upd); upd();
  }
});

T({
  id: 'discount-calculator', cat: 'calculators', popular: 41,
  name: 'Discount Calculator', desc: 'Final price after a discount, plus an extra discount on top: see what you really save.',
  kw: 'discount sale price off percent shopping offer extra',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Original price</label><div class="inline"><span>₹</span><input type="number" class="p" value="2499"></div></div>
      <div class="field"><label>Discount</label><div class="inline"><input type="number" class="d" value="40"><span>%</span></div></div><div class="field"><label>Extra discount</label><div class="inline"><input type="number" class="e" value="10"><span>%</span></div></div></div>
      <div class="stats"><div class="stat big"><span>You pay</span><b class="f"></b></div><div class="stat"><span>You save</span><b class="s ok"></b></div><div class="stat"><span>Real discount</span><b class="r"></b></div></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => { const p = +q('.p').value || 0, f = p * (1 - (+q('.d').value || 0) / 100) * (1 - (+q('.e').value || 0) / 100); q('.f').textContent = inr(f, 2); q('.s').textContent = inr(p - f, 2); q('.r').textContent = p ? num((1 - f / p) * 100) + '%' : '–'; };
    $$('input', root).forEach(i => i.oninput = upd); upd();
  }
});

/* ================= STUDENTS ================= */
T({
  id: 'cgpa-to-percentage', cat: 'students', popular: 26.5,
  name: 'CGPA ⇄ Percentage', desc: 'Convert CGPA to percentage and back, with the ×9.5 rule or your university’s formula.',
  kw: 'cgpa percentage convert gpa cbse university 9.5 marks',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Formula</label><select class="f"><option value="9.5">CGPA × 9.5 (CBSE, many universities)</option><option value="10">CGPA × 10</option><option value="aktu">(CGPA − 0.75) × 10 (some tech universities)</option><option value="custom">Custom multiplier…</option></select></div>
      <div class="field cu" hidden><label>Multiplier</label><input type="number" class="m" value="9.5" step="0.1"></div></div>
      <div class="two"><div class="field"><label>CGPA (out of 10)</label><input type="number" class="c" value="8.2" step="0.01" min="0" max="10"></div><div class="field"><label>Percentage</label><input type="number" class="p" step="0.01"></div></div>
      <p class="hint">Always check your marksheet or university ordinance. The official formula is the one that counts.</p></div>`;
    const q = s => root.querySelector(s);
    const toP = c => { const f = q('.f').value; return f === 'aktu' ? (c - 0.75) * 10 : c * (f === 'custom' ? +q('.m').value : +f); };
    const toC = p => { const f = q('.f').value; return f === 'aktu' ? p / 10 + 0.75 : p / (f === 'custom' ? +q('.m').value : +f); };
    const a = () => q('.p').value = (+toP(+q('.c').value).toFixed(2));
    q('.c').oninput = a; q('.p').oninput = () => q('.c').value = (+toC(+q('.p').value).toFixed(2));
    q('.f').onchange = () => { q('.cu').hidden = q('.f').value !== 'custom'; a(); }; q('.m').oninput = a; a();
  }
});

T({
  id: 'sgpa-calculator', cat: 'students', popular: 43,
  name: 'SGPA / GPA Calculator', desc: 'Add subjects with credits and grade points to get your semester GPA.',
  kw: 'sgpa gpa cgpa calculator credits grade points semester university',
  render(root) {
    const G = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, P: 4, F: 0 };
    root.innerHTML = `<div class="stack"><div class="list rows"></div><div class="actions"><button class="btn add">+ Add subject</button></div><div class="stats"><div class="stat big"><span>SGPA</span><b class="g"></b></div><div class="stat"><span>Total credits</span><b class="tc"></b></div><div class="stat"><span>≈ Percentage (×9.5)</span><b class="pc"></b></div></div></div>`;
    const q = s => root.querySelector(s);
    const rows = [['Mathematics', 4, 'A+'], ['Physics', 4, 'A'], ['Programming', 3, 'O'], ['English', 2, 'B+'], ['Lab', 1, 'A+']];
    const draw = () => {
      q('.rows').innerHTML = rows.map((r, i) => `<div class="lrow"><input type="text" value="${esc(r[0])}" data-i="${i}" data-k="0" style="flex:2"><input type="number" value="${r[1]}" min="0" data-i="${i}" data-k="1" style="flex:1" title="Credits"><select data-i="${i}" data-k="2" style="flex:1">${Object.keys(G).map(g => `<option ${g === r[2] ? 'selected' : ''}>${g}</option>`).join('')}</select><button class="btn sm ghost" data-x="${i}"><i data-lucide="trash-2"></i></button></div>`).join('');
      $$('[data-k]', root).forEach(e => e.oninput = () => { rows[e.dataset.i][e.dataset.k] = e.dataset.k === '1' ? +e.value : e.value; calc(); });
      $$('[data-x]', root).forEach(b => b.onclick = () => { rows.splice(b.dataset.x, 1); draw(); }); calc();
    };
    const calc = () => { const tc = rows.reduce((s, r) => s + (+r[1] || 0), 0), pts = rows.reduce((s, r) => s + (+r[1] || 0) * G[r[2]], 0), g = tc ? pts / tc : 0; q('.g').textContent = g.toFixed(2); q('.tc').textContent = tc; q('.pc').textContent = (g * 9.5).toFixed(1) + '%'; };
    q('.add').onclick = () => { rows.push(['Subject ' + (rows.length + 1), 3, 'A']); draw(); }; draw();
  }
});

T({
  id: 'attendance-calculator', cat: 'students', popular: 44, isNew: true,
  name: 'Attendance Calculator', desc: 'How many classes you need to attend to reach 75%, or how many you can safely skip.',
  kw: 'attendance 75 percent bunk skip classes college lectures calculator',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Classes attended</label><input type="number" class="a" value="42" min="0"></div><div class="field"><label>Classes held</label><input type="number" class="t" value="60" min="1"></div><div class="field"><label>Required</label><div class="inline"><input type="number" class="r" value="75" min="1" max="100"><span>%</span></div></div></div>
      <div class="stats"><div class="stat big"><span>Current attendance</span><b class="c"></b></div></div><div class="msg vr"></div></div>`;
    const q = s => root.querySelector(s);
    const upd = () => {
      const a = +q('.a').value || 0, t = Math.max(1, +q('.t').value || 1), r = clamp(+q('.r').value || 75, 1, 100) / 100, cur = a / t;
      q('.c').textContent = (cur * 100).toFixed(1) + '%';
      const v = q('.vr');
      if (a > t) { v.className = 'msg vr bad'; v.textContent = 'Attended can’t be more than held.'; return; }
      if (cur >= r) { const skip = Math.floor(a / r - t); v.className = 'msg vr good'; v.innerHTML = skip > 0 ? `You can skip <b>${skip}</b> more class${skip > 1 ? 'es' : ''} and stay at or above ${r * 100}%.` : `You’re right at the limit. Don’t skip the next class.`; }
      else if (r >= 1) { v.className = 'msg vr bad'; v.textContent = 'You can’t reach 100% after missing a class.'; }
      else { const need = Math.ceil((r * t - a) / (1 - r)); v.className = 'msg vr bad'; v.innerHTML = `Attend the next <b>${need}</b> class${need > 1 ? 'es' : ''} in a row to reach ${r * 100}%.`; }
    };
    $$('input', root).forEach(i => i.oninput = upd); upd();
  }
});
