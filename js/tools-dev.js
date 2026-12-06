/* ================= DEVELOPER TOOLS ================= */
const utf8ToB64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
function b64ToUtf8(b) {
  b = b.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  return new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
}
function bigB64(s) { // chunked for large strings
  const bytes = new TextEncoder().encode(s); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/* simple in/out text tool scaffold */
function ioTool(root, { inLabel = 'Input', outLabel = 'Output', placeholder = '', buttons = [], mono = true, live }) {
  root.innerHTML = `<div class="two">
    <div class="field"><label>${inLabel}</label><textarea class="${mono ? 'mono' : ''} in" placeholder="${esc(placeholder)}" spellcheck="false"></textarea></div>
    <div class="field"><label>${outLabel}</label><textarea class="${mono ? 'mono' : ''} out-t" readonly spellcheck="false"></textarea></div></div>
    <div class="actions btns" style="margin-top:14px"></div><div class="msgs" style="margin-top:12px"></div>`;
  const q = s => root.querySelector(s), inp = q('.in'), out = q('.out-t'), msg = q('.msgs');
  const setMsg = (t, cls = 'bad') => msg.innerHTML = t ? `<div class="msg ${cls}">${t}</div>` : '';
  buttons.forEach(([label, fn, primary]) => {
    const b = el('button', 'btn' + (primary ? ' primary' : ''), label);
    b.onclick = () => { try { setMsg(''); out.value = fn(inp.value, setMsg); } catch (e) { out.value = ''; setMsg(esc(e.message)); } };
    q('.btns').append(b);
  });
  q('.btns').append(copyBtn(() => out.value, 'Copy output'));
  const pre = takeText(); if (pre) inp.value = pre;
  if (live) { const run = () => { try { setMsg(''); out.value = live(inp.value, setMsg); } catch (e) { out.value = ''; setMsg(esc(e.message)); } }; inp.oninput = debounce(run, 150); if (inp.value) run(); }
  else if (pre) q('.btns .btn').click();
  return { inp, out, setMsg };
}

T({
  id: 'json-formatter', cat: 'data', popular: 5, textIn: true, accepts: '.json,application/json',
  name: 'JSON Formatter & Validator', desc: 'Pretty-print, minify and validate JSON, with the exact line of any error.',
  kw: 'json format beautify pretty minify validate lint parse viewer',
  render(root) {
    const parse = s => {
      try { return JSON.parse(s); } catch (e) {
        const m = e.message.match(/position (\d+)/), lc = e.message.match(/line (\d+) column (\d+)/);
        let where = '';
        if (lc) where = ` (line ${lc[1]}, column ${lc[2]})`;
        else if (m) { const pos = +m[1], before = s.slice(0, pos).split('\n'); where = ` (line ${before.length}, column ${before.at(-1).length + 1})`; }
        throw new Error('Invalid JSON' + where + ': ' + e.message.replace(/^JSON\.parse: /, ''));
      }
    };
    const sortKeys = v => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])])) : v;
    const ok = (v, setMsg, out) => { setMsg(`✓ Valid JSON · ${Array.isArray(v) ? 'array of ' + v.length : typeof v === 'object' && v ? Object.keys(v).length + ' top-level keys' : typeof v} · ${fmtBytes(new Blob([out]).size)}`, 'good'); return out; };
    ioTool(root, {
      placeholder: '{"paste":"your JSON here"}',
      buttons: [
        ['Format (2 spaces)', (s, m) => { const v = parse(s); return ok(v, m, JSON.stringify(v, null, 2)); }, true],
        ['Format (4 spaces)', (s, m) => { const v = parse(s); return ok(v, m, JSON.stringify(v, null, 4)); }],
        ['Minify', (s, m) => { const v = parse(s); return ok(v, m, JSON.stringify(v)); }],
        ['Sort keys', (s, m) => { const v = sortKeys(parse(s)); return ok(v, m, JSON.stringify(v, null, 2)); }],
      ]
    });
  }
});

T({
  id: 'base64', cat: 'developer', popular: 12, textIn: true,
  name: 'Base64 Encode / Decode', desc: 'Encode text to Base64 or decode it back. Full Unicode and URL-safe support.',
  kw: 'base64 encode decode atob btoa url safe',
  render(root) {
    ioTool(root, {
      placeholder: 'Text or Base64…',
      buttons: [
        ['Encode', s => bigB64(s), true],
        ['Encode (URL-safe)', s => bigB64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')],
        ['Decode', s => { try { return b64ToUtf8(s); } catch { throw new Error('That doesn’t look like valid Base64.'); } }],
      ]
    });
  }
});

T({
  id: 'url-encoder', cat: 'developer', popular: 28, textIn: true,
  name: 'URL Encode / Decode', desc: 'Percent-encode text for URLs, decode it back, or break a URL into its parts.',
  kw: 'url encode decode percent uri component query string parse',
  render(root) {
    ioTool(root, {
      placeholder: 'https://example.com/search?q=hello world&lang=hi',
      buttons: [
        ['Encode component', s => encodeURIComponent(s), true],
        ['Encode full URL', s => encodeURI(s)],
        ['Decode', s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { throw new Error('Malformed percent-encoding.'); } }],
        ['Parse URL', s => { const u = new URL(s.trim()); const p = [...u.searchParams].map(([k, v]) => `  ${k} = ${v}`).join('\n'); return `protocol: ${u.protocol}\nhost:     ${u.host}\npath:     ${u.pathname}\nhash:     ${u.hash || '–'}\nparams:\n${p || '  (none)'}`; }],
      ]
    });
  }
});

T({
  id: 'jwt-decoder', cat: 'developer', popular: 26, textIn: true,
  name: 'JWT Decoder', desc: 'Read the header and payload of a JSON Web Token and check when it expires.',
  kw: 'jwt json web token decode bearer auth claims exp',
  render(root) {
    ioTool(root, {
      placeholder: 'eyJhbGciOiJIUzI1NiIs…', outLabel: 'Decoded',
      buttons: [], live(s, setMsg) {
        s = s.trim().replace(/^Bearer\s+/i, ''); if (!s) return '';
        const parts = s.split('.'); if (parts.length < 2) throw new Error('A JWT has three parts separated by dots.');
        let h, p; try { h = JSON.parse(b64ToUtf8(parts[0])); p = JSON.parse(b64ToUtf8(parts[1])); } catch { throw new Error('Couldn’t decode this token.'); }
        const t = k => p[k] ? `${new Date(p[k] * 1000).toLocaleString()}` : null;
        const notes = [];
        if (p.iat) notes.push('Issued ' + t('iat'));
        if (p.exp) notes.push((p.exp * 1000 < Date.now() ? '<b>Expired</b> ' : 'Expires ') + t('exp'));
        setMsg(notes.join(' · ') || 'Decoded. No expiry claim.', p.exp && p.exp * 1000 < Date.now() ? 'bad' : 'good');
        return `// HEADER\n${JSON.stringify(h, null, 2)}\n\n// PAYLOAD\n${JSON.stringify(p, null, 2)}\n\n// SIGNATURE (not verified)\n${parts[2] || ''}`;
      }
    });
  }
});

T({
  id: 'hash-generator', cat: 'developer', popular: 19, textIn: true, accepts: '*/*',
  name: 'Hash Generator', desc: 'SHA-1, SHA-256, SHA-384 and SHA-512 for text or any file, plus a checksum match check.',
  kw: 'hash sha256 sha1 sha512 checksum verify file integrity digest',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="seg m"><button data-v="text" class="on">Text</button><button data-v="file">File</button></div>
      <textarea class="in mono" placeholder="Type or paste text…" style="min-height:120px"></textarea><div class="fz" hidden></div>
      <div class="kv out"></div>
      <div class="field"><label>Compare with an expected hash (optional)</label><input type="text" class="cmp mono" placeholder="Paste a checksum to verify"></div><div class="vr"></div></div>`;
    const q = s => root.querySelector(s), algs = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
    let hashes = {};
    const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    const show = async data => {
      for (const a of algs) hashes[a] = hex(await crypto.subtle.digest(a, data));
      q('.out').innerHTML = algs.map(a => `<div><span>${a}</span><code>${hashes[a]}</code><button class="btn sm ghost" data-c="${a}"><i data-lucide="copy"></i></button></div>`).join('');
      $$('[data-c]', root).forEach(b => b.onclick = () => copyText(hashes[b.dataset.c]));
      verify();
    };
    const verify = () => {
      const v = q('.cmp').value.trim().toLowerCase(); if (!v) { q('.vr').innerHTML = ''; return; }
      const hit = algs.find(a => hashes[a] === v);
      q('.vr').innerHTML = hit ? `<div class="msg good">✓ Match: ${hit}</div>` : '<div class="msg bad">✗ No match with any hash above</div>';
    };
    q('.cmp').oninput = verify;
    q('.in').oninput = debounce(() => show(new TextEncoder().encode(q('.in').value)), 120);
    const hadFile = !!App.pending;
    q('.fz').append(dropzone({ accept: '*/*', hint: 'Any file type', onFiles: async ([f]) => { q('.fz').querySelector('.dz-t').innerHTML = `<b>${esc(f.name)}</b> · ${fmtBytes(f.size)}`; q('.out').innerHTML = '<div><span class="spin"></span> Hashing…</div>'; show(await readBuf(f)); } }));
    seg(q('.m'), v => { q('.in').hidden = v !== 'text'; q('.fz').hidden = v !== 'file'; });
    const pre = takeText(); if (pre) q('.in').value = pre;
    if (hadFile) $$('.m button', root)[1].click(); else show(new TextEncoder().encode(q('.in').value));
  }
});

T({
  id: 'uuid-generator', cat: 'developer', popular: 32,
  name: 'UUID Generator', desc: 'Generate random v4 UUIDs in bulk, in the format you need.',
  kw: 'uuid guid generate random v4 unique id',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>How many</label><input type="number" class="n" value="10" min="1" max="1000"></div>
      <label class="check"><input type="checkbox" class="up"> UPPERCASE</label><label class="check"><input type="checkbox" class="nd"> No dashes</label><label class="check"><input type="checkbox" class="br"> {Braces}</label></div>
      <div class="actions"><button class="btn primary gen"><i data-lucide="refresh-cw"></i> Generate</button></div><textarea class="mono out-t" readonly style="min-height:260px"></textarea></div>`;
    const q = s => root.querySelector(s);
    const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
    const gen = () => { q('.out-t').value = Array.from({ length: clamp(+q('.n').value || 1, 1, 1000) }, () => { let u = uuid(); if (q('.nd').checked) u = u.replace(/-/g, ''); if (q('.up').checked) u = u.toUpperCase(); if (q('.br').checked) u = `{${u}}`; return u; }).join('\n'); };
    q('.gen').onclick = gen; $$('input', root).forEach(i => i.onchange = gen);
    q('.actions').append(copyBtn(() => q('.out-t').value, 'Copy all'));
    gen();
  }
});

T({
  id: 'timestamp-converter', cat: 'developer', popular: 34, textIn: true,
  name: 'Unix Timestamp Converter', desc: 'Convert Unix time to a readable date and back, in your timezone and UTC.',
  kw: 'unix epoch timestamp time date convert seconds milliseconds utc iso',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="stat big"><span>Current Unix time</span><b class="now">–</b></div>
      <div class="two"><div class="stack"><div class="field"><label>Timestamp → date</label><input type="text" class="ts mono" placeholder="e.g. 1764835200"></div><div class="kv o1"></div></div>
      <div class="stack"><div class="field"><label>Date → timestamp</label><input type="datetime-local" class="dt" step="1"></div><div class="kv o2"></div></div></div></div>`;
    const q = s => root.querySelector(s);
    const rel = ms => { const d = (ms - Date.now()) / 1000, a = Math.abs(d), u = [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']].find(x => a >= x[0]) || [1, 'second']; return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(Math.round(d / u[0]), u[1]); };
    const row = (k, v) => `<div><span>${k}</span><code>${esc(v)}</code><button class="btn sm ghost" data-copy="${esc(v)}"><i data-lucide="copy"></i></button></div>`;
    const bind = c => $$('[data-copy]', c).forEach(b => b.onclick = () => copyText(b.dataset.copy));
    const f1 = () => {
      const v = q('.ts').value.trim(); if (!v) { q('.o1').innerHTML = ''; return; }
      if (!/^-?\d+(\.\d+)?$/.test(v)) { q('.o1').innerHTML = '<div class="err">Enter digits only</div>'; return; }
      const ms = v.replace('-', '').split('.')[0].length > 11 ? +v : +v * 1000, d = new Date(ms);
      if (isNaN(d)) { q('.o1').innerHTML = '<div class="err">Out of range</div>'; return; }
      q('.o1').innerHTML = row('Your time', d.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' })) + row('UTC', d.toUTCString()) + row('ISO 8601', d.toISOString()) + row('Relative', rel(ms)) + row('Unit read', v.length > 11 ? 'milliseconds' : 'seconds');
      bind(q('.o1'));
    };
    const f2 = () => { const d = new Date(q('.dt').value); if (isNaN(d)) return; q('.o2').innerHTML = row('Seconds', String(Math.floor(d / 1000))) + row('Milliseconds', String(+d)) + row('ISO 8601', d.toISOString()); bind(q('.o2')); };
    q('.ts').oninput = f1; q('.dt').oninput = f2;
    const now = new Date(); q('.ts').value = takeText()?.trim() || Math.floor(now / 1000);
    q('.dt').value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    const tick = () => { if (!root.isConnected) return clearInterval(iv); q('.now').textContent = Math.floor(Date.now() / 1000); };
    const iv = setInterval(tick, 1000); tick(); f1(); f2();
  }
});

T({
  id: 'regex-tester', cat: 'developer', popular: 36,
  name: 'Regex Tester', desc: 'Test regular expressions live with highlighted matches, groups and replace.',
  kw: 'regex regexp regular expression test match replace pattern',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls" style="grid-template-columns:1fr auto">
      <div class="field"><label>Pattern</label><input type="text" class="p mono" value="(\\w+)@(\\w+)\\.com"></div>
      <div class="field"><label>Flags</label><div class="checks" style="height:42px;align-items:center">${['g', 'i', 'm', 's', 'u'].map(f => `<label class="check"><input type="checkbox" data-f="${f}" ${'gi'.includes(f) ? 'checked' : ''}> ${f}</label>`).join('')}</div></div></div>
      <div class="field"><label>Test string</label><textarea class="t mono" style="min-height:130px">Write to priya@example.com or rahul@school.com.
Support: help@locally.com</textarea></div>
      <div class="field"><label>Matches <b class="cnt"></b></label><div class="out hl"></div></div>
      <div class="two"><div class="field"><label>Replace with</label><input type="text" class="r mono" value="[$1 at $2]"></div><div class="field"><label>Result</label><div class="out rr" style="min-height:42px"></div></div></div>
      <div class="kv groups"></div></div>`;
    const q = s => root.querySelector(s);
    const run = () => {
      const flags = $$('[data-f]', root).filter(c => c.checked).map(c => c.dataset.f).join(''), t = q('.t').value;
      let re; try { re = new RegExp(q('.p').value, flags); } catch (e) { q('.hl').innerHTML = `<span class="err">${esc(e.message)}</span>`; q('.cnt').textContent = ''; q('.groups').innerHTML = ''; q('.rr').textContent = ''; return; }
      const gre = new RegExp(re.source, flags.includes('g') ? flags : flags + 'g');
      const ms = []; let html = '', last = 0;
      for (const m of t.matchAll(gre)) { if (ms.length >= 500) break; ms.push(m); if (!flags.includes('g') && ms.length > 1) break; }
      const show = flags.includes('g') ? ms : ms.slice(0, 1);
      show.forEach(m => { if (!m[0].length) return; html += esc(t.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`; last = m.index + m[0].length; });
      html += esc(t.slice(last));
      q('.hl').innerHTML = html || '<span style="color:var(--muted)">(empty)</span>';
      q('.cnt').textContent = `· ${show.length}`;
      q('.groups').innerHTML = show.slice(0, 20).map((m, i) => `<div><span>Match ${i + 1}</span><code>${esc(m[0])}${m.length > 1 ? ' → ' + m.slice(1).map((g, j) => `$${j + 1}=“${esc(g ?? '')}”`).join(', ') : ''}</code></div>`).join('');
      try { q('.rr').textContent = t.replace(re, q('.r').value); } catch {}
    };
    $$('input,textarea', root).forEach(i => i.oninput = run); $$('[data-f]', root).forEach(i => i.onchange = run);
    run();
  }
});

function parseCSV(text, d) {
  if (!d) { const first = text.split('\n')[0]; d = [',', ';', '\t', '|'].sort((a, b) => first.split(b).length - first.split(a).length)[0]; }
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.length > 1 || r[0] !== '');
}
T({
  id: 'csv-json', cat: 'data', popular: 29, textIn: true, accepts: '.csv,text/csv,.json,application/json',
  name: 'CSV ⇄ JSON Converter', desc: 'Turn spreadsheets into JSON and JSON arrays back into CSV.',
  kw: 'csv json convert excel spreadsheet table data tsv',
  render(root) {
    const cell = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    ioTool(root, {
      placeholder: 'name,city,marks\nAsha,Patna,91\nRavi,Gaya,84',
      buttons: [
        ['CSV → JSON', (s, m) => {
          const rows = parseCSV(s.trim()); if (!rows.length) throw new Error('No rows found.');
          const [h, ...rest] = rows, conv = v => v !== '' && !isNaN(v) && !/^0\d/.test(v) ? +v : v === 'true' ? true : v === 'false' ? false : v;
          const data = rest.map(r => Object.fromEntries(h.map((k, i) => [k.trim() || `col${i + 1}`, conv(r[i] ?? '')])));
          m(`✓ ${data.length} rows × ${h.length} columns`, 'good'); return JSON.stringify(data, null, 2);
        }, true],
        ['JSON → CSV', (s, m) => {
          let d = JSON.parse(s); if (!Array.isArray(d)) d = [d];
          const keys = [...new Set(d.flatMap(o => Object.keys(o || {})))];
          m(`✓ ${d.length} rows × ${keys.length} columns`, 'good');
          return [keys.map(cell).join(','), ...d.map(o => keys.map(k => cell(o?.[k])).join(','))].join('\n');
        }],
      ]
    });
  }
});
