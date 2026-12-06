/* ================= extra tools: data, developer, images, pdf, text, design, social, money, calc ================= */

/* ---- tiny helpers ---- */
function ioSimple(id, cat, popular, name, desc, kw, placeholder, buttons, live) {
  T({ id, cat, popular, textIn: true, name, desc, kw, render(root) { ioTool(root, { placeholder, buttons: buttons || [], live }); } });
}
function bytesToHex(s) { return [...new TextEncoder().encode(s)].map(b => b.toString(16).padStart(2, '0')).join(' '); }
function hexToBytes(h) {
  h = h.replace(/[^0-9a-f]/gi, ''); if (h.length % 2) throw new Error('Hex length must be even.');
  return new TextDecoder().decode(Uint8Array.from({ length: h.length / 2 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16)));
}

/* ================= DATA ================= */
T({
  id: 'csv-viewer', cat: 'data', popular: 16, textIn: true, accepts: '.csv,text/csv,.tsv,text/tab-separated-values',
  name: 'CSV Viewer', desc: 'Open a CSV as a sortable, searchable table with column stats.',
  kw: 'csv tsv table spreadsheet excel view sort filter',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="fz"></div>
      <textarea class="in mono" placeholder="name,city,marks&#10;Asha,Patna,91" style="min-height:100px"></textarea>
      <div class="controls"><div class="field"><label>Delimiter</label><select class="d"><option value="">Auto</option><option value=",">Comma</option><option value=";">Semicolon</option><option value="\t">Tab</option><option value="|">Pipe</option></select></div>
      <div class="field"><label>Search</label><input type="search" class="q" placeholder="Filter rows…"></div></div>
      <div class="stats st"></div><div class="table-wrap tb"></div></div>`;
    const q = s => root.querySelector(s);
    q('.fz').append(dropzone({ accept: '.csv,.tsv,text/csv,text/plain', small: true, label: 'Drop a CSV', onFiles: async ([f]) => { q('.in').value = await f.text(); draw(); } }));
    const pre = takeText(); if (pre) q('.in').value = pre;
    let rows = [], sortK = 0, sortDir = 1;
    const draw = () => {
      rows = parseCSV(q('.in').value, q('.d').value || undefined);
      if (!rows.length) { q('.tb').innerHTML = ''; q('.st').innerHTML = ''; return; }
      const [h, ...rest] = rows;
      const f = q('.q').value.toLowerCase();
      let data = rest.filter(r => !f || r.some(c => String(c).toLowerCase().includes(f)));
      data.sort((a, b) => { const x = a[sortK] ?? '', y = b[sortK] ?? ''; const n = (+x - +y); if (!isNaN(n) && x !== '' && y !== '') return n * sortDir; return String(x).localeCompare(String(y)) * sortDir; });
      q('.st').innerHTML = `<div class="stat"><span>Rows</span><b>${data.length}</b></div><div class="stat"><span>Columns</span><b>${h.length}</b></div>`;
      q('.tb').innerHTML = `<table><thead><tr>${h.map((c, i) => `<th data-k="${i}" style="cursor:pointer">${esc(c)} ${sortK === i ? (sortDir > 0 ? '↑' : '↓') : ''}</th>`).join('')}</tr></thead>
        <tbody>${data.slice(0, 500).map(r => `<tr>${h.map((_, i) => `<td>${esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      $$('th', root).forEach(th => th.onclick = () => { const k = +th.dataset.k; if (sortK === k) sortDir *= -1; else { sortK = k; sortDir = 1; } draw(); });
    };
    q('.in').oninput = q('.d').onchange = q('.q').oninput = debounce(draw, 80); draw();
  }
});
ioSimple('json-minifier', 'data', 45, 'JSON Minifier', 'Strip whitespace from JSON.', 'json minify compress', '{"a": 1}', [['Minify', s => JSON.stringify(JSON.parse(s)), true]]);
T({
  id: 'json-flatten', cat: 'data', popular: 46, textIn: true,
  name: 'Flatten / Unflatten JSON', desc: 'Turn nested JSON into dotted keys, or rebuild the tree.',
  kw: 'json flatten unflatten nested dot keys',
  render(root) {
    const flat = (o, p = '', out = {}) => {
      if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach(k => flat(o[k], p ? p + '.' + k : k, out));
      else if (Array.isArray(o)) o.forEach((v, i) => flat(v, p + '[' + i + ']', out));
      else out[p] = o; return out;
    };
    const unflat = obj => {
      const out = {};
      for (const [k, v] of Object.entries(obj)) {
        const parts = k.replace(/\[(\d+)\]/g, '.$1').split('.');
        let cur = out;
        parts.forEach((p, i) => {
          const last = i === parts.length - 1, nextNum = /^\d+$/.test(parts[i + 1]);
          if (last) cur[p] = v;
          else { if (cur[p] == null) cur[p] = nextNum ? [] : {}; cur = cur[p]; }
        });
      }
      return out;
    };
    ioTool(root, {
      placeholder: '{"user":{"name":"Asha","city":"Patna"}}',
      buttons: [
        ['Flatten', s => JSON.stringify(flat(JSON.parse(s)), null, 2), true],
        ['Unflatten', s => JSON.stringify(unflat(JSON.parse(s)), null, 2)],
      ]
    });
  }
});
ioSimple('csv-tsv', 'data', 47, 'CSV ⇄ TSV', 'Switch commas and tabs.', 'csv tsv tab comma convert', 'a,b,c\n1,2,3', [
  ['CSV → TSV', s => parseCSV(s).map(r => r.join('\t')).join('\n'), true],
  ['TSV → CSV', s => parseCSV(s, '\t').map(r => r.map(v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\n')],
]);
T({
  id: 'json-to-ts', cat: 'data', popular: 48, textIn: true,
  name: 'JSON to TypeScript', desc: 'Infer a TypeScript interface from a JSON sample.',
  kw: 'json typescript interface type infer',
  render(root) {
    const typ = (v, d = 0) => {
      if (v === null) return 'null';
      if (Array.isArray(v)) return v.length ? typ(v[0], d) + '[]' : 'unknown[]';
      if (typeof v === 'object') {
        const body = Object.entries(v).map(([k, x]) => `${'  '.repeat(d + 1)}${/^[A-Za-z_]\w*$/.test(k) ? k : JSON.stringify(k)}: ${typ(x, d + 1)};`).join('\n');
        return `{\n${body}\n${'  '.repeat(d)}}`;
      }
      return typeof v;
    };
    ioTool(root, { placeholder: '{"id":1,"name":"Asha","tags":["math"]}', buttons: [['Generate interface', s => 'export interface Root ' + typ(JSON.parse(s)), true]] });
  }
});
T({
  id: 'csv-to-sql', cat: 'data', popular: 49, textIn: true,
  name: 'CSV to SQL', desc: 'Turn a CSV into INSERT statements.',
  kw: 'csv sql insert table database',
  render(root) {
    ioTool(root, {
      placeholder: 'id,name\n1,Asha',
      buttons: [['Make INSERTs', s => {
        const rows = parseCSV(s.trim()); if (rows.length < 2) throw new Error('Need a header row and data.');
        const [h, ...rest] = rows;
        const lit = v => v === '' ? 'NULL' : isNaN(v) || v === '' ? `'${String(v).replace(/'/g, "''")}'` : v;
        return rest.map(r => `INSERT INTO table_name (${h.join(', ')}) VALUES (${r.map(lit).join(', ')});`).join('\n');
      }, true]]
    });
  }
});

/* ================= DEVELOPER extras ================= */
function xmlPretty(s) {
  s = s.trim();
  const p = new DOMParser().parseFromString(s, 'application/xml');
  if (p.querySelector('parsererror')) throw new Error(p.querySelector('parsererror').textContent.replace(/\s+/g, ' ').slice(0, 180));
  let pad = 0, out = '';
  s.replace(/>\s*</g, '><').replace(/<(\/?)\s*([^>]+)>/g, (m, close, body) => {
    if (close) pad--;
    out += '  '.repeat(Math.max(0, pad)) + m.replace(/\s+/g, ' ') + '\n';
    if (!close && !body.endsWith('/') && !/^!|\?/.test(body)) pad++;
    return m;
  });
  return out.trim();
}
ioSimple('xml-formatter', 'developer', 38, 'XML Formatter', 'Pretty-print or minify XML and catch parse errors.', 'xml format beautify minify', '<note><to>Asha</to></note>', [
  ['Format', s => xmlPretty(s), true],
  ['Minify', s => { xmlPretty(s); return s.replace(/>\s+</g, '><').trim(); }],
]);
const MORSE = { A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.', H:'....', I:'..', J:'.---', K:'-.-', L:'.-..', M:'--', N:'-.', O:'---', P:'.--.', Q:'--.-', R:'.-.', S:'...', T:'-', U:'..-', V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..', '0':'-----', '1':'.----', '2':'..---', '3':'...--', '4':'....-', '5':'.....', '6':'-....', '7':'--...', '8':'---..', '9':'----.', '.':'.-.-.-', ',':'--..--', '?':'..--..', ' ':'/' };
const UNMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
ioSimple('rot13', 'developer', 50, 'ROT13', 'Rotate letters by 13 places. Run it twice to undo.', 'rot13 cipher caesar', 'Hello, Patna', [['ROT13', s => s.replace(/[A-Za-z]/g, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26)), true]]);
ioSimple('morse-code', 'developer', 51, 'Morse Code Translator', 'Text ⇄ Morse, with / for spaces.', 'morse code translator dots dashes', 'SOS', [
  ['To Morse', s => s.toUpperCase().split('').map(c => MORSE[c] || c).join(' '), true],
  ['From Morse', s => s.trim().split(/\s+/).map(c => UNMORSE[c] || c).join('').replace(/\/+/g, ' ')],
]);
ioSimple('text-to-hex', 'developer', 52, 'Text ⇄ Hex', 'UTF-8 bytes as hex, and back.', 'hex encode decode bytes utf8', 'Hello', [
  ['Text → Hex', s => bytesToHex(s), true],
  ['Hex → Text', s => hexToBytes(s)],
]);
ioSimple('text-to-binary', 'developer', 53, 'Text ⇄ Binary', 'UTF-8 bits, grouped by byte.', 'binary bits encode decode', 'Hi', [
  ['To binary', s => [...new TextEncoder().encode(s)].map(b => b.toString(2).padStart(8, '0')).join(' '), true],
  ['From binary', s => { const bits = s.replace(/[^01]/g, ''); if (bits.length % 8) throw new Error('Bit length must be a multiple of 8.'); return new TextDecoder().decode(Uint8Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8), 2))); }],
]);
ioSimple('html-entities', 'developer', 54, 'HTML Escape / Unescape', 'Turn <script> into entities, or the other way.', 'html entities escape unescape encode', '<b>Hello & welcome</b>', [
  ['Escape', s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), true],
  ['Unescape', s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; }],
]);
ioSimple('json-escape', 'developer', 55, 'JSON String Escape', 'Escape or unescape a JSON string value.', 'json string escape unescape quotes', 'line 1\nline 2', [
  ['Escape', s => JSON.stringify(s).slice(1, -1), true],
  ['Unescape', s => JSON.parse('"' + s.replace(/^"|"$/g, '') + '"')],
]);
ioSimple('regex-escape', 'developer', 56, 'Regex Escape', 'Escape a string so it matches literally in a regular expression.', 'regex escape literal special characters', 'a+b (c)?', [['Escape', s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), true]]);
T({
  id: 'number-base', cat: 'developer', popular: 40, textIn: true,
  name: 'Number Base Converter', desc: 'Convert between binary, octal, decimal and hex.',
  kw: 'base convert binary octal decimal hex radix',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Value</label><input type="text" class="v mono" value="255"></div>
      <div class="field"><label>From base</label><input type="number" class="f" value="10" min="2" max="36"></div>
    </div><div class="kv o"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      try {
        const n = parseInt(q('.v').value.trim(), +q('.f').value);
        if (isNaN(n)) throw new Error('Not a valid number for that base.');
        q('.o').innerHTML = [2, 8, 10, 16, 36].map(b => `<div><span>Base ${b}</span><code>${n.toString(b).toUpperCase()}</code><button class="btn sm ghost" data-copy="${n.toString(b)}"><i data-lucide="copy"></i></button></div>`).join('');
        $$('[data-copy]', root).forEach(b => b.onclick = () => copyText(b.dataset.copy));
      } catch (e) { q('.o').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    };
    q('.v').oninput = q('.f').oninput = go; const pre = takeText(); if (pre) q('.v').value = pre.trim(); go();
  }
});
T({
  id: 'url-parser', cat: 'developer', popular: 41, textIn: true,
  name: 'URL Parser', desc: 'Split a URL into protocol, host, path, query and hash.',
  kw: 'url parse query string host path',
  render(root) {
    ioTool(root, {
      placeholder: 'https://example.com/path?q=hello&lang=hi#top',
      live(s) {
        if (!s.trim()) return '';
        const u = new URL(s.trim());
        const p = [...u.searchParams].map(([k, v]) => `${k} = ${v}`).join('\n');
        return `href:\t${u.href}\nprotocol:\t${u.protocol}\nhost:\t${u.host}\npathname:\t${u.pathname}\nsearch:\t${u.search}\nhash:\t${u.hash}\norigin:\t${u.origin}\n\nquery:\n${p || '(none)'}`;
      }
    });
  }
});
ioSimple('query-json', 'developer', 57, 'Query String ⇄ JSON', 'Turn ?a=1&b=2 into JSON and back.', 'query string json params search', 'name=Asha&city=Patna', [
  ['Query → JSON', s => { const q = new URLSearchParams(s.replace(/^\?/, '')); return JSON.stringify(Object.fromEntries(q), null, 2); }, true],
  ['JSON → Query', s => new URLSearchParams(JSON.parse(s)).toString()],
]);
ioSimple('url-cleaner', 'developer', 58, 'Remove Tracking from Links', 'Strip utm_, fbclid, gclid and similar junk from a URL.', 'url clean tracking utm fbclid gclid', 'https://example.com/?id=3&utm_source=x&fbclid=abc', [['Clean', s => {
  const u = new URL(s.trim());
  [...u.searchParams.keys()].forEach(k => { if (/^(utm_|fbclid|gclid|mc_|igshid|ref$|ref_)/i.test(k)) u.searchParams.delete(k); });
  return u.toString();
}, true]]);
ioSimple('sql-in', 'developer', 59, 'SQL IN Clause Builder', 'Turn a list of values into an IN (...) clause.', 'sql in clause list values', 'Patna\nGaya\nMuzaffarpur', [['Build', s => {
  const vals = s.split(/[\n,]+/).map(x => x.trim()).filter(Boolean).map(v => isNaN(v) ? `'${v.replace(/'/g, "''")}'` : v);
  return `IN (${vals.join(', ')})`;
}, true]]);
T({
  id: 'random-string', cat: 'developer', popular: 42,
  name: 'Random String / PIN / Hex / Nano ID', desc: 'Cryptographically random IDs in the alphabet you pick.',
  kw: 'random string pin hex nanoid secret key token generator',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Length</label><input type="number" class="n" value="21" min="1" max="256"></div>
      <div class="field"><label>Alphabet</label><select class="a"><option value="nano">Nano ID (A–Za–z0–9_-)</option><option value="hex">Hex</option><option value="alnum">A–Z a–z 0–9</option><option value="pin">Digits (PIN)</option><option value="base64">Base64</option></select></div>
      <div class="field"><label>How many</label><input type="number" class="c" value="5" min="1" max="100"></div>
    </div><div class="actions"><button class="btn primary gen">Generate</button></div><textarea class="mono out-t" readonly></textarea></div>`;
    const q = s => root.querySelector(s);
    const sets = { nano: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-', hex: '0123456789abcdef', alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', pin: '0123456789', base64: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/' };
    const gen = () => {
      const abc = sets[q('.a').value], n = clamp(+q('.n').value || 8, 1, 256), c = clamp(+q('.c').value || 1, 1, 100);
      const one = () => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => abc[x % abc.length]).join(''); };
      q('.out-t').value = Array.from({ length: c }, one).join('\n');
    };
    q('.gen').onclick = gen; $$('input,select', root).forEach(i => i.onchange = gen);
    root.querySelector('.actions').append(copyBtn(() => q('.out-t').value)); gen();
  }
});
T({
  id: 'http-status', cat: 'developer', popular: 60,
  name: 'HTTP Status Codes', desc: 'Look up what 404, 418 or 503 actually mean.',
  kw: 'http status code 404 500 301 403 rest api',
  render(root) {
    const C = { 100: 'Continue', 101: 'Switching Protocols', 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 418: "I'm a teapot", 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
    root.innerHTML = `<div class="stack"><input type="search" class="q" placeholder="Search 404, teapot, unauthorized…">
      <div class="list outl"></div></div>`;
    const draw = () => {
      const qv = root.querySelector('.q').value.toLowerCase();
      root.querySelector('.outl').innerHTML = Object.entries(C).filter(([k, v]) => !qv || k.includes(qv) || v.toLowerCase().includes(qv))
        .map(([k, v]) => `<div class="lrow"><b style="width:52px">${k}</b><div class="ln"><b>${v}</b><small>${k[0] === '1' ? 'Informational' : k[0] === '2' ? 'Success' : k[0] === '3' ? 'Redirect' : k[0] === '4' ? 'Client error' : 'Server error'}</small></div></div>`).join('');
    };
    root.querySelector('.q').oninput = draw; draw();
  }
});
T({
  id: 'cron-helper', cat: 'developer', popular: 61,
  name: 'Cron Expression Helper', desc: 'Read a 5-field cron in plain English, with the next few runs.',
  kw: 'cron schedule expression crontab minutes hours',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="field"><label>Cron (min hour day-of-month month day-of-week)</label>
      <input type="text" class="c mono" value="*/15 9-17 * * 1-5"></div>
      <div class="chips">${[['Every minute', '* * * * *'], ['Weekdays 9:00', '0 9 * * 1-5'], ['Midnight', '0 0 * * *'], ['1st of month', '0 0 1 * *']].map(([l, v]) => `<button class="chip" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="msg info en"></div><div class="out nx"></div></div>`;
    const q = s => root.querySelector(s);
    const field = (str, min, max) => {
      const ok = new Set();
      for (const part of str.split(',')) {
        const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/); if (!m) throw new Error('Bad field: ' + part);
        let a = m[1] === '*' ? min : +m[1], b = m[2] ? +m[2] : m[1] === '*' ? max : a, step = +(m[3] || 1);
        for (let i = a; i <= b; i += step) if (i >= min && i <= max) ok.add(i);
      }
      return ok;
    };
    const go = () => {
      try {
        const p = q('.c').value.trim().split(/\s+/); if (p.length < 5) throw new Error('Need 5 fields.');
        const [mi, h, d, mo, w] = p, F = [field(mi, 0, 59), field(h, 0, 23), field(d, 1, 31), field(mo, 1, 12), field(w, 0, 6)];
        q('.en').textContent = `Minutes ${mi}, hours ${h}, day-of-month ${d}, month ${mo}, weekday ${w} (0=Sun).`;
        const next = []; let t = new Date(); t.setSeconds(0, 0); t.setMinutes(t.getMinutes() + 1);
        for (let i = 0; i < 24 * 60 * 14 && next.length < 8; i++, t = new Date(t.getTime() + 60000)) {
          if (F[0].has(t.getMinutes()) && F[1].has(t.getHours()) && F[2].has(t.getDate()) && F[3].has(t.getMonth() + 1) && F[4].has(t.getDay())) next.push(t.toLocaleString());
        }
        q('.nx').textContent = 'Next runs:\n' + (next.join('\n') || '(none in the next 2 weeks — check the expression)');
      } catch (e) { q('.en').textContent = e.message; q('.nx').textContent = ''; }
    };
    q('.c').oninput = go; $$('[data-v]', root).forEach(b => b.onclick = () => { q('.c').value = b.dataset.v; go(); }); go();
  }
});
T({
  id: 'unicode-inspector', cat: 'developer', popular: 62, textIn: true,
  name: 'Character Inspector', desc: 'Code points, names-ish, UTF-8 bytes for every character.',
  kw: 'unicode codepoint utf8 character inspector emoji',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" placeholder="Type नमस्ते or 🙂" style="min-height:80px"></textarea><div class="table-wrap"><table><thead><tr><th>Char</th><th>Code point</th><th>UTF-8</th><th>JS escape</th></tr></thead><tbody class="tb"></tbody></table></div></div>`;
    const t = root.querySelector('.in'), tb = root.querySelector('.tb');
    const go = () => {
      tb.innerHTML = [...t.value].slice(0, 200).map(ch => {
        const cp = ch.codePointAt(0), bytes = [...new TextEncoder().encode(ch)].map(b => b.toString(16).padStart(2, '0')).join(' ');
        return `<tr><td style="font-size:22px">${esc(ch)}</td><td>U+${cp.toString(16).toUpperCase().padStart(4, '0')}</td><td>${bytes}</td><td>\\u{${cp.toString(16)}}</td></tr>`;
      }).join('');
    };
    t.oninput = go; const pre = takeText(); if (pre) t.value = pre; go();
  }
});

/* ================= IMAGE extras ================= */
T({
  id: 'image-cropper', cat: 'images', popular: 12, accepts: 'image/*',
  name: 'Image Cropper', desc: 'Crop with a free rectangle or a locked aspect ratio.',
  kw: 'crop image cut rectangle aspect photo',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="field"><label>Aspect</label><div class="seg as"><button data-v="free" class="on">Free</button><button data-v="1">1:1</button><button data-v="1.333">4:3</button><button data-v="1.777">16:9</button><button data-v="0.8">4:5</button></div></div>
          <div class="preview" style="position:relative;user-select:none"><div style="position:relative;display:inline-block"><img class="src" alt="" style="max-height:420px;display:block"><div class="crop-box"></div></div></div>
          <div class="actions"><button class="btn primary dl">Download crop</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s), box = q('.crop-box'), src = q('.src');
        src.src = img.src;
        await new Promise(r => { if (src.complete) r(); else src.onload = r; });
        let x = 0.1, y = 0.1, w = 0.8, h = 0.8, drag = null;
        const aspect = seg(q('.as'), v => {
          if (v === 'free') return;
          const a = +v, cx = x + w / 2, cy = y + h / 2; w = Math.min(1, w); h = w / a;
          if (h > 1) { h = 1; w = a; } x = clamp(cx - w / 2, 0, 1 - w); y = clamp(cy - h / 2, 0, 1 - h); layout();
        });
        const layout = () => { const r = src.getBoundingClientRect(), pr = src.parentElement.getBoundingClientRect(); box.style.left = (r.left - pr.left + x * r.width) + 'px'; box.style.top = (r.top - pr.top + y * r.height) + 'px'; box.style.width = (w * r.width) + 'px'; box.style.height = (h * r.height) + 'px'; };
        box.onpointerdown = e => { drag = { px: e.clientX, py: e.clientY, x, y }; box.setPointerCapture(e.pointerId); };
        box.onpointermove = e => {
          if (!drag) return;
          const r = src.getBoundingClientRect();
          x = clamp(drag.x + (e.clientX - drag.px) / r.width, 0, 1 - w);
          y = clamp(drag.y + (e.clientY - drag.py) / r.height, 0, 1 - h);
          layout();
        };
        box.onpointerup = () => drag = null;
        new ResizeObserver(layout).observe(src.parentElement); layout();
        q('.dl').onclick = async () => {
          const c = makeCanvas(img.naturalWidth * w, img.naturalHeight * h);
          c.getContext('2d').drawImage(img, img.naturalWidth * x, img.naturalHeight * y, img.naturalWidth * w, img.naturalHeight * h, 0, 0, c.width, c.height);
          const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          download(await canvasBlob(c, type, 0.93), `${baseName(file.name)}-crop.${EXT[type] || 'jpg'}`);
        };
      }
    });
  }
});
T({
  id: 'image-watermark', cat: 'images', popular: 17, accepts: 'image/*',
  name: 'Watermark Image', desc: 'Stamp text or another image onto a photo.',
  kw: 'watermark stamp logo text copyright overlay',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="two"><figure class="preview"><div><canvas class="pv"></canvas></div></figure>
          <div class="stack">
            <div class="field"><label>Text</label><input type="text" class="tx" value="© Locally"></div>
            <div class="field"><label>Position</label><select class="pos"><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tr">Top right</option><option value="tl">Top left</option><option value="c">Centre</option></select></div>
            <div class="field"><label>Size <b class="sv">6%</b></label><input type="range" class="sz" min="2" max="20" value="6"></div>
            <div class="field"><label>Opacity <b class="ov">55%</b></label><input type="range" class="op" min="10" max="100" value="55"></div>
            <div class="field"><label>Colour</label><input type="color" class="col" value="#ffffff"></div>
            <div class="actions"><button class="btn primary dl">Download</button></div>
          </div></div>`;
        const q = s => body.querySelector(s);
        const paint = (c, W, H) => {
          c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
          const size = W * (+q('.sz').value / 100); ctx.font = `700 ${size}px Inter,system-ui,sans-serif`;
          ctx.fillStyle = q('.col').value; ctx.globalAlpha = +q('.op').value / 100;
          const t = q('.tx').value, tw = ctx.measureText(t).width, m = size * 0.6, pos = q('.pos').value;
          const x = pos.endsWith('l') ? m : pos.endsWith('r') || pos === 'br' || pos === 'tr' ? W - tw - m : (W - tw) / 2;
          const y = pos.startsWith('t') ? m + size : pos === 'c' ? H / 2 : H - m;
          ctx.fillText(t, x, y); ctx.globalAlpha = 1;
        };
        const prev = () => { const scale = 480 / Math.max(img.naturalWidth, img.naturalHeight); paint(q('.pv'), img.naturalWidth * scale, img.naturalHeight * scale); q('.sv').textContent = q('.sz').value + '%'; q('.ov').textContent = q('.op').value + '%'; };
        $$('input,select', body).forEach(i => i.oninput = prev);
        q('.dl').onclick = async () => { const c = makeCanvas(img.naturalWidth, img.naturalHeight); paint(c, c.width, c.height); download(await canvasBlob(c, 'image/jpeg', 0.93), `${baseName(file.name)}-wm.jpg`); };
        prev();
      }
    });
  }
});
T({
  id: 'add-border', cat: 'images', popular: 63, accepts: 'image/*',
  name: 'Add Border / Rounded Corners', desc: 'Frame a photo with a colour border and optional rounded corners.',
  kw: 'border frame rounded corners image padding',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Border <b class="bv">24</b>px</label><input type="range" class="bw" min="0" max="120" value="24"></div>
          <div class="field"><label>Radius <b class="rv">24</b>px</label><input type="range" class="rd" min="0" max="200" value="0"></div>
          <div class="field"><label>Colour</label><input type="color" class="c" value="#ffffff"></div>
        </div><figure class="preview"><div><canvas class="pv"></canvas></div></figure>
        <div class="actions"><button class="btn primary dl">Download PNG</button></div>`;
        const q = s => body.querySelector(s);
        const paint = (c, scale) => {
          const bw = +q('.bw').value * scale, rd = +q('.rd').value * scale;
          c.width = img.naturalWidth * scale + bw * 2; c.height = img.naturalHeight * scale + bw * 2;
          const ctx = c.getContext('2d');
          ctx.fillStyle = q('.c').value; ctx.beginPath();
          ctx.roundRect(0, 0, c.width, c.height, rd + bw); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(bw, bw, img.naturalWidth * scale, img.naturalHeight * scale, rd); ctx.clip();
          ctx.drawImage(img, bw, bw, img.naturalWidth * scale, img.naturalHeight * scale); ctx.restore();
        };
        const prev = () => { q('.bv').textContent = q('.bw').value; q('.rv').textContent = q('.rd').value; const s = 500 / Math.max(img.naturalWidth, img.naturalHeight); paint(q('.pv'), s); };
        $$('input', body).forEach(i => i.oninput = prev);
        q('.dl').onclick = async () => { const c = document.createElement('canvas'); paint(c, 1); download(await canvasBlob(c, 'image/png'), `${baseName(file.name)}-border.png`); };
        prev();
      }
    });
  }
});
T({
  id: 'pixelate-image', cat: 'images', popular: 64, accepts: 'image/*',
  name: 'Pixelate Image', desc: 'Blocky pixels — handy for hiding faces or making an 8-bit look.',
  kw: 'pixelate mosaic blur face hide 8bit',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="field"><label>Block size <b class="sv">12</b>px</label><input type="range" class="s" min="2" max="80" value="12"></div>
          <figure class="preview"><div><canvas class="pv"></canvas></div></figure>
          <div class="actions"><button class="btn primary dl">Download</button></div>`;
        const q = s => body.querySelector(s);
        const paint = (c, W, H) => {
          const b = +q('.s').value, sw = Math.max(1, Math.round(W / b)), sh = Math.max(1, Math.round(H / b));
          const small = makeCanvas(sw, sh); small.getContext('2d').drawImage(img, 0, 0, sw, sh);
          c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, W, H);
        };
        const prev = () => { q('.sv').textContent = q('.s').value; const s = 480 / Math.max(img.naturalWidth, img.naturalHeight); paint(q('.pv'), img.naturalWidth * s, img.naturalHeight * s); };
        q('.s').oninput = prev;
        q('.dl').onclick = async () => { const c = document.createElement('canvas'); paint(c, img.naturalWidth, img.naturalHeight); download(await canvasBlob(c, 'image/png'), `${baseName(file.name)}-pixel.png`); };
        prev();
      }
    });
  }
});
function fmtConv(id, name, accept, mime, ext, popular) {
  T({
    id, cat: 'images', popular, accepts: accept, name, desc: `Convert to ${ext.toUpperCase()} entirely in your browser.`,
    kw: `${name} convert image ${ext}`,
    render(root) {
      singleFile(root, {
        accept, async onFile(file, body) {
          const img = await loadImage(file);
          const c = drawToCanvas(img, img.naturalWidth, img.naturalHeight, { type: mime });
          const blob = await canvasBlob(c, mime, 0.92);
          body.innerHTML = `<div class="stats"><div class="stat"><span>From</span><b>${fmtBytes(file.size)}</b></div><div class="stat"><span>To ${ext.toUpperCase()}</span><b>${fmtBytes(blob.size)}</b></div></div>
            <figure class="preview"><div><img src="${URL.createObjectURL(blob)}" alt=""></div></figure>
            <div class="actions"><button class="btn primary">Download .${ext}</button></div>`;
          body.querySelector('button').onclick = () => download(blob, `${baseName(file.name)}.${ext}`);
        }
      });
    }
  });
}
fmtConv('jpg-to-png', 'JPG to PNG', 'image/jpeg,.jpg,.jpeg', 'image/png', 'png', 65);
fmtConv('png-to-jpg', 'PNG to JPG', 'image/png,.png', 'image/jpeg', 'jpg', 66);
fmtConv('to-webp', 'Image to WebP', 'image/*', 'image/webp', 'webp', 67);

T({
  id: 'combine-images', cat: 'images', popular: 25.5, accepts: 'image/*',
  name: 'Combine Images', desc: 'Join photos side by side or stacked, downloaded as one file.',
  kw: 'combine merge collage side by side stack photos',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div><div class="list"></div>
      <div class="opts" hidden><div class="seg dir"><button data-v="h" class="on">Side by side</button><button data-v="v">Stacked</button></div>
      <div class="actions" style="margin-top:12px"><button class="btn primary run">Combine</button><span class="result-line res"></span></div></div></div>`;
    const q = s => root.querySelector(s), items = [];
    const draw = fileList(q('.list'), items, () => q('.opts').hidden = items.length < 2);
    q('.slot').append(dropzone({ accept: 'image/*', multiple: true, label: 'Drop images', onFiles(fs) { fs.forEach(f => items.push({ file: f, thumb: URL.createObjectURL(f) })); draw(); } }));
    const dir = seg(q('.dir'), () => {});
    q('.run').onclick = async () => {
      const imgs = []; for (const it of items) imgs.push(await loadImage(it.file));
      const d = dir();
      const w = d === 'h' ? imgs.reduce((s, i) => s + i.naturalWidth, 0) : Math.max(...imgs.map(i => i.naturalWidth));
      const h = d === 'h' ? Math.max(...imgs.map(i => i.naturalHeight)) : imgs.reduce((s, i) => s + i.naturalHeight, 0);
      const c = makeCanvas(w, h), ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      let x = 0, y = 0; for (const i of imgs) { ctx.drawImage(i, x, y); if (d === 'h') x += i.naturalWidth; else y += i.naturalHeight; }
      const blob = await canvasBlob(c, 'image/jpeg', 0.92);
      q('.res').innerHTML = `<b class="ok">✓</b> ${w}×${h}`; offerDownload(q('.res'), { blob, name: 'combined.jpg' });
    };
  }
});

/* ================= PDF extras ================= */
T({
  id: 'pdf-watermark', cat: 'pdf', popular: 20, accepts: 'application/pdf,.pdf',
  name: 'Watermark PDF', desc: 'Stamp DRAFT, CONFIDENTIAL or your own text across every page.',
  kw: 'pdf watermark stamp draft confidential',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, async onFile(file, body) {
        const doc = await openPdf(file), n = doc.getPageCount();
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Text</label><input type="text" class="tx" value="DRAFT"></div>
          <div class="field"><label>Opacity</label><input type="range" class="op" min="5" max="60" value="18"></div>
          <div class="field"><label>Size</label><input type="number" class="fs" value="48"></div>
        </div><div class="actions"><button class="btn primary run">Stamp ${n} pages</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        q('.run').onclick = async () => {
          const { rgb, degrees } = await pdfLib();
          const d = await openPdf(file), text = q('.tx').value || 'DRAFT', size = +q('.fs').value || 48, op = +q('.op').value / 100;
          d.getPages().forEach(p => {
            const { width, height } = p.getSize();
            p.drawText(text, { x: width * 0.2, y: height * 0.4, size, rotate: degrees(35), opacity: op, color: rgb(0.6, 0.1, 0.1) });
          });
          const wb = pdfBlob(await d.save());
          q('.res').innerHTML = '<b class="ok">✓ Watermarked</b>';
          offerDownload(q('.res'), { blob: wb, name: `${baseName(file.name)}-wm.pdf` });
        };
      }
    });
  }
});
T({
  id: 'pdf-to-images', cat: 'pdf', popular: 9, accepts: 'application/pdf,.pdf',
  name: 'PDF to Images', desc: 'Save every page as a PNG or JPG.',
  kw: 'pdf to png jpg images pages render',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, async onFile(file, body) {
        body.innerHTML = `<div class="msg info"><span class="spin"></span> Reading PDF…</div>`;
        const lib = await pdfjs();
        const pdf = await lib.getDocument({ data: await readBuf(file) }).promise;
        body.innerHTML = `<div class="msg info">${pdf.numPages} pages</div>
          <div class="controls"><div class="field"><label>Format</label><select class="fmt"><option value="png">PNG</option><option value="jpeg">JPG</option></select></div>
          <div class="field"><label>Scale</label><select class="sc"><option value="1">1×</option><option value="1.5" selected>1.5×</option><option value="2">2×</option></select></div></div>
          <div class="actions"><button class="btn primary run">Convert pages to images</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        q('.run').onclick = async () => {
          const JSZip = await jszip(), zip = new JSZip(), scale = +q('.sc').value, type = q('.fmt').value === 'png' ? 'image/png' : 'image/jpeg', ext = q('.fmt').value === 'png' ? 'png' : 'jpg';
          for (let i = 1; i <= pdf.numPages; i++) {
            q('.res').innerHTML = `<span class="spin"></span> Page ${i}/${pdf.numPages}`;
            const page = await pdf.getPage(i), vp = page.getViewport({ scale });
            const c = makeCanvas(vp.width, vp.height);
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            zip.file(`page-${String(i).padStart(3, '0')}.${ext}`, await canvasBlob(c, type, 0.92));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          q('.res').innerHTML = `<b class="ok">✓ ${pdf.numPages} pages</b> · ${fmtBytes(blob.size)}`;
          offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-pages.zip` });
        };
      }
    });
  }
});
T({
  id: 'pdf-to-text', cat: 'pdf', popular: 23, accepts: 'application/pdf,.pdf',
  name: 'PDF to Text', desc: 'Copy the selectable text out of a PDF.',
  kw: 'pdf text extract copy ocr selectable',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, async onFile(file, body) {
        body.innerHTML = `<div class="msg info"><span class="spin"></span> Extracting…</div>`;
        const lib = await pdfjs();
        const pdf = await lib.getDocument({ data: await readBuf(file) }).promise;
        let text = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i), c = await page.getTextContent();
          text += c.items.map(it => it.str).join(' ') + '\n\n';
        }
        body.innerHTML = `<textarea class="out-t" style="min-height:320px">${esc(text.trim())}</textarea><div class="actions cp"></div>
          <p class="hint">Scanned PDFs have no text layer — try Image to Text (OCR) after PDF to Images.</p>`;
        body.querySelector('.cp').append(copyBtn(() => body.querySelector('.out-t').value));
      }
    });
  }
});
T({
  id: 'compress-pdf', cat: 'pdf', popular: 8.5, accepts: 'application/pdf,.pdf',
  name: 'Compress PDF', desc: 'Re-render pages as JPEG to shrink scanned PDFs for upload limits.',
  kw: 'compress pdf shrink kb size reduce',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, async onFile(file, body) {
        body.innerHTML = `<div class="msg info">${fmtBytes(file.size)} · ${esc(file.name)}</div>
          <div class="field"><label>Quality</label><div class="seg q"><button data-v="0.5">Small</button><button data-v="0.7" class="on">Balanced</button><button data-v="0.85">Sharp</button></div></div>
          <div class="actions"><button class="btn primary run">Compress</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s), qual = seg(q('.q'), () => {});
        q('.run').onclick = async () => {
          q('.res').innerHTML = '<span class="spin"></span> Rendering…';
          const lib = await pdfjs(), pdf = await lib.getDocument({ data: await readBuf(file) }).promise;
          const { PDFDocument } = await pdfLib(), out = await PDFDocument.create();
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i), vp = page.getViewport({ scale: 1.3 });
            const c = makeCanvas(vp.width, vp.height);
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            const jpg = await (await canvasBlob(c, 'image/jpeg', +qual())).arrayBuffer();
            const img = await out.embedJpg(jpg), p = out.addPage([img.width, img.height]);
            p.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          }
          const blob = pdfBlob(await out.save());
          q('.res').innerHTML = `<b class="ok">${fmtBytes(file.size)} → ${fmtBytes(blob.size)}</b>`;
          offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-small.pdf` });
        };
      }
    });
  }
});

/* ================= TEXT extras ================= */
T({
  id: 'find-replace', cat: 'text', popular: 24, textIn: true,
  name: 'Find and Replace', desc: 'Replace text, with optional regex and a live count.',
  kw: 'find replace search regex substitute',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" style="min-height:160px"></textarea>
      <div class="controls"><div class="field"><label>Find</label><input type="text" class="f" placeholder="text to find"></div>
      <div class="field"><label>Replace</label><input type="text" class="r" placeholder="replacement"></div></div>
      <label class="check"><input type="checkbox" class="re"> Regex</label>
      <label class="check"><input type="checkbox" class="ic"> Ignore case</label>
      <div class="actions">
        <button class="btn find"><i data-lucide="search"></i> Find</button>
        <button class="btn primary go">Replace all</button>
        <span class="result-line n"></span>
      </div>
      <div class="out hl" hidden></div></div>`;
    const q = s => root.querySelector(s); const pre = takeText(); if (pre) q('.in').value = pre;
    const makeRe = () => {
      const raw = q('.f').value; if (!raw) throw new Error('Type something to find.');
      const flags = 'g' + (q('.ic').checked ? 'i' : '');
      return q('.re').checked ? new RegExp(raw, flags) : new RegExp(raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    };
    q('.find').onclick = () => {
      try {
        const re = makeRe(), text = q('.in').value, m = text.match(re) || [];
        q('.n').innerHTML = m.length ? `<b class="ok">${m.length}</b> match${m.length === 1 ? '' : 'es'}` : '<span class="err">No matches</span>';
        const hl = q('.hl'); hl.hidden = false;
        hl.innerHTML = m.length ? text.replace(re, x => `<mark>${esc(x)}</mark>`) : esc(text);
      } catch (e) { q('.n').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
    q('.go').onclick = () => {
      try {
        const re = makeRe(), m = q('.in').value.match(re) || [];
        q('.in').value = q('.in').value.replace(re, q('.r').value);
        q('.hl').hidden = true;
        q('.n').innerHTML = `<b class="ok">${m.length}</b> replacement${m.length === 1 ? '' : 's'}`;
      } catch (e) { q('.n').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});
T({
  id: 'markdown-editor', cat: 'text', popular: 18, textIn: true,
  name: 'Markdown Editor', desc: 'Write Markdown with a live preview. Export HTML.',
  kw: 'markdown md preview html editor',
  render(root) {
    const md = s => {
      s = esc(s);
      s = s.replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
      s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\[(.+?)\]\((https?:[^)]+)\)/g, '<a href="$2" rel="noopener">$1</a>');
      s = s.replace(/^\s*[-*] (.*)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
      return s.split(/\n{2,}/).map(p => /^<h|^<ul/.test(p) ? p : `<p>${p.replace(/\n/g, '<br>')}</p>`).join('\n');
    };
    root.innerHTML = `<div class="two"><textarea class="in mono" style="min-height:320px"># Hello\n\nWrite **Markdown** here.</textarea>
      <div class="out pv" style="white-space:normal"></div></div><div class="actions cp" style="margin-top:12px"></div>`;
    const t = root.querySelector('.in'), pv = root.querySelector('.pv');
    const go = () => pv.innerHTML = md(t.value); t.oninput = go;
    const pre = takeText(); if (pre) t.value = pre; go();
    root.querySelector('.cp').append(copyBtn(() => md(t.value), 'Copy HTML'));
  }
});
ioSimple('slug-generator', 'text', 44, 'URL Slug Generator', 'Turn a title into a lowercase-hyphen slug.', 'slug url permalink kebab', 'Exam Photo Resizer for SSC', [['Slug', s => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-'), true]]);
ioSimple('strip-html', 'text', 68, 'Remove HTML Tags', 'Keep the text, drop the markup.', 'strip html tags plaintext', '<p>Hello <b>world</b></p>', [['Strip', s => s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), true]]);
function extractTool(id, name, desc, kw, re) {
  ioSimple(id, 'text', 70, name, desc, kw, '', [['Extract', s => { const m = s.match(re) || []; return [...new Set(m)].join('\n') || '(none found)'; }, true]]);
}
extractTool('extract-emails', 'Extract Email Addresses', 'Pull emails out of a block of text.', 'email extract find', /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi);
extractTool('extract-urls', 'Extract Links', 'Pull http(s) URLs out of text.', 'url extract links', /https?:\/\/[^\s<>"']+/gi);
extractTool('extract-phones', 'Extract Phone Numbers', 'Indian-style and international numbers.', 'phone mobile extract', /(?:\+?91[-\s]?)?[6-9]\d{9}|\+?\d[\d\s().-]{8,}\d/g);
function inWords(n) {
  if (n === 0) return 'zero';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const chunk = n => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '');
  const h = n => n < 100 ? chunk(n) : ones[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + chunk(n % 100) : '');
  let out = '', num = Math.floor(Math.abs(n));
  const cr = Math.floor(num / 1e7); if (cr) { out += h(cr) + ' crore '; num %= 1e7; }
  const l = Math.floor(num / 1e5); if (l) { out += h(l) + ' lakh '; num %= 1e5; }
  const th = Math.floor(num / 1000); if (th) { out += h(th) + ' thousand '; num %= 1000; }
  if (num) out += h(num);
  return out.trim();
}
ioSimple('number-to-words', 'text', 69, 'Number to Words / Amount in Rupees', 'Indian numbering: thousand, lakh, crore.', 'number words rupees amount cheque', '123456.50', [['To words', s => {
  const n = +s.replace(/,/g, ''); if (isNaN(n)) throw new Error('Not a number');
  const ru = Math.floor(n), pa = Math.round((n - ru) * 100);
  return inWords(ru) + ' rupees' + (pa ? ' and ' + inWords(pa) + ' paise' : '') + ' only';
}, true]]);

/* ================= DESIGN extras ================= */
T({
  id: 'contrast-checker', cat: 'design', popular: 43,
  name: 'Contrast Checker', desc: 'WCAG contrast between two colours, for body and large text.',
  kw: 'contrast wcag accessibility aa aaa colour',
  render(root) {
    root.innerHTML = `<div class="two"><div class="field"><label>Foreground</label><div class="inline"><input type="color" class="fg" value="#17150f"><input type="text" class="fgx" value="#17150f"></div></div>
      <div class="field"><label>Background</label><div class="inline"><input type="color" class="bg" value="#ffffff"><input type="text" class="bgx" value="#ffffff"></div></div></div>
      <div class="stat big sample" style="margin-top:16px">The quick brown fox</div><div class="stats st" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const fg = q('.fg').value, bg = q('.bg').value; q('.fgx').value = fg; q('.bgx').value = bg;
      const r = contrast(hexToRgb(fg), hexToRgb(bg));
      q('.sample').style.color = fg; q('.sample').style.background = bg;
      const grade = t => r >= t ? '<b class="ok">Pass</b>' : '<b class="err">Fail</b>';
      q('.st').innerHTML = `<div class="stat"><span>Ratio</span><b>${r.toFixed(2)}:1</b></div><div class="stat"><span>AA body (4.5)</span>${grade(4.5)}</div><div class="stat"><span>AA large (3)</span>${grade(3)}</div><div class="stat"><span>AAA body (7)</span>${grade(7)}</div>`;
    };
    q('.fg').oninput = q('.bg').oninput = go; go();
  }
});
T({
  id: 'palette-gen', cat: 'design', popular: 44,
  name: 'Colour Palette Generator', desc: 'A 5-colour palette from one seed, with hex codes.',
  kw: 'palette generator complementary analogous colours',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="inline"><input type="color" class="s" value="#ff5a1f"><button class="btn rnd">Random</button></div>
      <div class="swatches pal" style="height:90px"></div><div class="kv k"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const [h, s, l] = rgbToHsl(...hexToRgb(q('.s').value));
      const cols = [0, 28, 180, 210, 320].map((d, i) => rgbToHex(...hslToRgb((h + d) % 360, clamp(s + (i - 2) * 6, 30, 90), clamp(l + [-18, -6, 0, 10, 22][i], 18, 88))));
      q('.pal').innerHTML = cols.map(c => `<button style="background:${c};flex:1;height:90px" data-c="${c}"></button>`).join('');
      q('.k').innerHTML = cols.map((c, i) => `<div><span>${['Seed', 'Accent', 'Complement', 'Calm', 'Tint'][i]}</span><code>${c}</code><button class="btn sm ghost" data-copy="${c}"><i data-lucide="copy"></i></button></div>`).join('');
      $$('[data-copy]', root).forEach(b => b.onclick = () => copyText(b.dataset.copy));
    };
    q('.s').oninput = go; q('.rnd').onclick = () => { q('.s').value = rgbToHex(...hslToRgb(Math.random() * 360, 75, 55)); go(); }; go();
  }
});
T({
  id: 'border-radius-gen', cat: 'design', popular: 71,
  name: 'Border Radius Generator', desc: 'Independent corners and the CSS to copy.',
  kw: 'border radius css corners rounded',
  render(root) {
    root.innerHTML = `<div class="two"><div class="bx" style="height:220px;background:var(--accent);margin:20px"></div>
      <div class="stack">${['tl', 'tr', 'br', 'bl'].map((k, i) => `<div class="field"><label>${['Top left', 'Top right', 'Bottom right', 'Bottom left'][i]}</label><input type="range" data-k="${k}" min="0" max="120" value="24"></div>`).join('')}</div></div>
      <div class="out css" style="margin-top:12px"></div><div class="actions cp"></div>`;
    const q = s => root.querySelector(s);
    const go = () => { const v = k => q(`[data-k="${k}"]`).value + 'px'; const css = `${v('tl')} ${v('tr')} ${v('br')} ${v('bl')}`; q('.bx').style.borderRadius = css; q('.css').textContent = `border-radius: ${css};`; };
    $$('input', root).forEach(i => i.oninput = go); root.querySelector('.cp').append(copyBtn(() => q('.css').textContent)); go();
  }
});
T({
  id: 'favicon-gen', cat: 'design', popular: 72, accepts: 'image/*',
  name: 'Favicon Generator', desc: 'Make 16, 32 and 180 px PNG favicons from any image.',
  kw: 'favicon ico png apple touch icon',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="actions"><button class="btn primary run">Generate favicons</button><span class=\"result-line res\"></span></div><div class="chips prev"></div>`;
        const sizes = [16, 32, 48, 180, 192, 512];
        body.querySelector('.prev').innerHTML = sizes.map(s => `<span class="chip">${s}×${s}</span>`).join('');
        body.querySelector('.run').onclick = async () => {
          const zip = new (await jszip())();
          for (const s of sizes) { const c = makeCanvas(s, s); c.getContext('2d').drawImage(img, 0, 0, s, s); zip.file(`favicon-${s}.png`, await canvasBlob(c, 'image/png')); }
          const fb = await zip.generateAsync({ type: 'blob' });
          body.querySelector('.res').innerHTML = `<b class="ok">✓ ${sizes.length} sizes</b>`;
          offerDownload(body.querySelector('.res'), { blob: fb, name: 'favicons.zip' });
        };
      }
    });
  }
});
T({
  id: 'screenshot-beautifier', cat: 'design', popular: 11.5, accepts: 'image/*', isNew: true,
  name: 'Screenshot Beautifier', desc: 'Put a screenshot on a gradient with padding, rounded corners, a shadow and a window bar.',
  kw: 'screenshot beautify mockup gradient window chrome',
  render(root) {
    singleFile(root, {
      accept: 'image/*', async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Padding</label><input type="range" class="p" min="20" max="160" value="64"></div>
          <div class="field"><label>Radius</label><input type="range" class="r" min="0" max="40" value="16"></div>
          <div class="field"><label>From</label><input type="color" class="c1" value="#ff5a1f"></div>
          <div class="field"><label>To</label><input type="color" class="c2" value="#7c3aed"></div>
        </div><label class="check"><input type="checkbox" class="bar" checked> Window bar</label>
        <figure class="preview"><div><canvas class="pv"></canvas></div></figure>
        <div class="actions"><button class="btn primary dl">Download PNG</button></div>`;
        const q = s => body.querySelector(s);
        const paint = (c, scale) => {
          const pad = +q('.p').value * scale, rad = +q('.r').value * scale, bar = q('.bar').checked ? 36 * scale : 0;
          const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
          c.width = iw + pad * 2; c.height = ih + pad * 2 + bar;
          const ctx = c.getContext('2d'), g = ctx.createLinearGradient(0, 0, c.width, c.height);
          g.addColorStop(0, q('.c1').value); g.addColorStop(1, q('.c2').value); ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
          ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40 * scale; ctx.shadowOffsetY = 18 * scale;
          ctx.beginPath(); ctx.roundRect(pad, pad, iw, ih + bar, rad); ctx.fillStyle = '#111'; ctx.fill(); ctx.restore();
          if (bar) { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(pad, pad, iw, bar); ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { ctx.beginPath(); ctx.fillStyle = col; ctx.arc(pad + 22 * scale + i * 18 * scale, pad + bar / 2, 6 * scale, 0, 7); ctx.fill(); }); }
          ctx.save(); ctx.beginPath(); ctx.roundRect(pad, pad + bar, iw, ih, q('.bar').checked ? [0, 0, rad, rad] : rad); ctx.clip();
          ctx.drawImage(img, pad, pad + bar, iw, ih); ctx.restore();
        };
        const prev = () => paint(q('.pv'), 420 / img.naturalWidth);
        $$('input', body).forEach(i => i.oninput = prev);
        q('.dl').onclick = async () => { const c = document.createElement('canvas'); paint(c, 1); download(await canvasBlob(c, 'image/png'), 'screenshot.png'); };
        prev();
      }
    });
  }
});

/* ================= UTILITIES extras ================= */
T({
  id: 'qr-scanner', cat: 'utilities', popular: 13, accepts: 'image/*', isNew: true,
  name: 'QR Code Scanner', desc: 'Read a QR code from a photo, or point your camera at one.',
  kw: 'qr scan camera decode screenshot',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="seg m"><button data-v="file" class="on">From image</button><button data-v="cam">Camera</button></div>
      <div class="ff"></div><div class="cam" hidden><video class="v" autoplay playsinline style="width:100%;border-radius:12px;background:#000"></video></div>
      <div class="out r"></div></div>`;
    const q = s => root.querySelector(s);
    const show = t => { q('.r').textContent = t || ''; if (t) copyText(t, 'Copied QR contents'); };
    const decode = async file => {
      await loadScript(JSQR); const img = await loadImage(file); const c = drawToCanvas(img, img.naturalWidth, img.naturalHeight); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      const code = jsQR(d.data, d.width, d.height); show(code ? code.data : 'No QR code found in this image.');
    };
    q('.ff').append(dropzone({ accept: 'image/*', hint: 'Screenshot or photo of a QR', onFiles: fs => decode(fs[0]) }));
    let stream, raf;
    const stop = () => { cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); stream = null; };
    seg(q('.m'), async v => {
      q('.ff').hidden = v !== 'file'; q('.cam').hidden = v !== 'cam';
      if (v !== 'cam') { stop(); return; }
      try {
        await loadScript(JSQR);
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        q('.v').srcObject = stream;
        const loop = () => {
          const v = q('.v'); if (v.readyState >= 2) {
            const c = makeCanvas(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0);
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
            const code = jsQR(d.data, d.width, d.height); if (code) { show(code.data); stop(); return; }
          }
          raf = requestAnimationFrame(loop);
        }; loop();
      } catch (e) { q('.r').innerHTML = `<span class="err">${esc(captureBlockedMessage(e))}</span>`; }
    });
  }
});
T({
  id: 'barcode-generator', cat: 'utilities', popular: 45,
  name: 'Barcode Generator', desc: 'Code 128, EAN-13, UPC and Code 39 barcodes as PNG.',
  kw: 'barcode code128 ean13 upc code39 generator',
  render(root) {
    const samples = { CODE128: 'LOCALLY-2026', EAN13: '890103089500', UPC: '03600029145', CODE39: 'HELLO-39' };
    const hints = {
      CODE128: 'Any letters, numbers or punctuation.',
      EAN13: '12 digits (checksum is added) or a full 13-digit EAN.',
      UPC: '11 digits (checksum is added) or a full 12-digit UPC-A.',
      CODE39: 'Uppercase A–Z, 0–9, and - . $ / + % space.',
    };
    const eanCheck = d => { let s = 0; for (let i = 0; i < d.length; i++) s += +d[i] * (i % 2 ? 3 : 1); return String((10 - s % 10) % 10); };
    const upcCheck = d => { let s = 0; for (let i = 0; i < d.length; i++) s += +d[i] * (i % 2 ? 1 : 3); return String((10 - s % 10) % 10); };
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Text / number</label><input type="text" class="t mono" value="${samples.CODE128}"></div>
      <div class="field"><label>Format</label><select class="f"><option value="CODE128">CODE128</option><option value="EAN13">EAN13</option><option value="UPC">UPC</option><option value="CODE39">CODE39</option></select></div>
    </div><p class="hint hn">${hints.CODE128}</p>
    <svg class="bc" style="max-width:100%;background:#fff;padding:12px;border-radius:12px;min-height:80px"></svg>
      <div class="actions"><button class="btn primary png">Download PNG</button><span class="result-line res"></span></div></div>`;
    const q = s => root.querySelector(s);
    const go = async () => {
      const fmt = q('.f').value; q('.hn').textContent = hints[fmt];
      let val = q('.t').value.trim();
      try {
        if (fmt === 'EAN13') {
          val = val.replace(/\D/g, '');
          if (val.length === 12) val += eanCheck(val);
          if (val.length !== 13) throw new Error('EAN-13 needs 12 or 13 digits. Example: 890103089500');
        } else if (fmt === 'UPC') {
          val = val.replace(/\D/g, '');
          if (val.length === 11) val += upcCheck(val);
          if (val.length !== 12) throw new Error('UPC-A needs 11 or 12 digits. Example: 03600029145');
        } else if (fmt === 'CODE39') {
          val = val.toUpperCase();
          if (!/^[0-9A-Z\-. $/+%]+$/.test(val)) throw new Error('CODE39 allows A–Z, 0–9, space, and - . $ / + % only.');
        } else if (!val) throw new Error('Enter text to encode.');
        await loadScript(BARCODE); q('.bc').innerHTML = '';
        JsBarcode(q('.bc'), val, { format: fmt, displayValue: true, fontSize: 16, margin: 10, lineColor: '#111', background: '#fff', valid: () => true });
        q('.res').innerHTML = `<b class="ok">${fmt}</b> · ${esc(val)}`;
      } catch (e) { q('.bc').innerHTML = ''; q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
    q('.t').oninput = debounce(go, 150);
    q('.f').onchange = () => { q('.t').value = samples[q('.f').value]; go(); };
    q('.png').onclick = async () => {
      if (!q('.bc').children.length && !q('.bc').getAttribute('width')) { toast('Fix the barcode first'); return; }
      const xml = new XMLSerializer().serializeToString(q('.bc'));
      const img = await loadImage('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml))));
      const c = drawToCanvas(img, img.naturalWidth || 400, img.naturalHeight || 120, { type: 'image/png', bg: '#fff' });
      download(await canvasBlob(c, 'image/png'), 'barcode.png');
    };
    go();
  }
});

/* ================= STUDENTS extras ================= */
T({
  id: 'signature-maker', cat: 'students', popular: 14.2, isNew: true,
  name: 'Signature Maker', desc: 'Draw your signature and save it as a clean PNG for forms.',
  kw: 'signature draw sign png form exam',
  render(root) {
    root.innerHTML = `<div class="stack"><canvas class="sig-pad"></canvas>
      <div class="actions"><button class="btn undo">Undo</button><button class="btn clr">Clear</button>
      <input type="color" class="c" value="#111111"><button class="btn primary dl">Download PNG</button></div></div>`;
    const c = root.querySelector('.sig-pad'), ctx = c.getContext('2d');
    const fit = () => { const r = c.getBoundingClientRect(); c.width = r.width * 2; c.height = r.height * 2; ctx.scale(2, 2); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.4; };
    fit(); const strokes = []; let cur = null;
    const pt = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const redraw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.scale(2, 2);
      ctx.strokeStyle = root.querySelector('.c').value; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (const s of strokes) { ctx.beginPath(); s.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
    };
    c.onpointerdown = e => { cur = [pt(e)]; strokes.push(cur); c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!cur) return; cur.push(pt(e)); redraw(); };
    c.onpointerup = () => cur = null;
    root.querySelector('.undo').onclick = () => { strokes.pop(); redraw(); };
    root.querySelector('.clr').onclick = () => { strokes.length = 0; redraw(); };
    root.querySelector('.c').oninput = redraw;
    root.querySelector('.dl').onclick = async () => download(await canvasBlob(c, 'image/png'), 'signature.png');
  }
});
T({
  id: 'typing-test', cat: 'students', popular: 46,
  name: 'Typing Speed Test', desc: 'A 60-second test with WPM and accuracy.',
  kw: 'typing speed wpm test accuracy keyboard',
  render(root) {
    const samples = ['The Ganga flows past Patna on its long journey to the sea. Students wait for the exam form to open, then resize a photo, merge a PDF and hit submit.', 'A good password is long and random. Your browser can make one that nobody has ever used, and it never needs to leave this tab.'];
    root.innerHTML = `<div class="stack"><div class="out prompt" style="white-space:pre-wrap;min-height:80px"></div>
      <textarea class="in" placeholder="Click here and start typing…" style="min-height:120px"></textarea>
      <div class="stats"><div class="stat"><span>Time</span><b class="tm">60</b></div><div class="stat"><span>WPM</span><b class="w">0</b></div><div class="stat"><span>Accuracy</span><b class="a">100%</b></div></div>
      <div class="actions"><button class="btn primary rst">New test</button></div></div>`;
    const q = s => root.querySelector(s); let target = '', t0 = 0, iv;
    const start = () => {
      target = samples[Math.floor(Math.random() * samples.length)]; q('.prompt').textContent = target; q('.in').value = ''; q('.tm').textContent = 60; t0 = 0; clearInterval(iv);
    };
    q('.in').oninput = () => {
      if (!t0) { t0 = Date.now(); iv = setInterval(() => { const left = 60 - Math.floor((Date.now() - t0) / 1000); q('.tm').textContent = Math.max(0, left); if (left <= 0) { clearInterval(iv); q('.in').disabled = true; } }, 200); }
      const typed = q('.in').value; let ok = 0; for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) ok++;
      const mins = Math.max(0.01, (Date.now() - t0) / 60000);
      q('.w').textContent = Math.round((typed.trim().split(/\s+/).filter(Boolean).length) / mins);
      q('.a').textContent = typed.length ? Math.round(ok / typed.length * 100) + '%' : '100%';
    };
    q('.rst').onclick = () => { q('.in').disabled = false; start(); }; start();
  }
});
T({
  id: 'marks-percentage', cat: 'students', popular: 47,
  name: 'Marks Percentage', desc: 'Obtained ÷ total, plus grade bands.',
  kw: 'marks percentage exam grade calculator',
  render(root) {
    root.innerHTML = `<div class="controls"><div class="field"><label>Marks obtained</label><input type="number" class="o" value="432"></div>
      <div class="field"><label>Total marks</label><input type="number" class="t" value="500"></div></div>
      <div class="stat big" style="margin-top:16px"><span>Percentage</span><b class="p"></b></div>`;
    const q = s => root.querySelector(s);
    const go = () => { const p = (+q('.t').value ? +q('.o').value / +q('.t').value * 100 : 0); q('.p').textContent = p.toFixed(2) + '%'; };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

/* ================= MONEY extras ================= */
function moneyTool(id, popular, name, desc, kw, fields, calc) {
  T({
    id, cat: 'money', popular, name, desc, kw, render(root) {
      root.innerHTML = `<div class="stack"><div class="controls">${fields.map(f => `<div class="field"><label>${f[0]}</label><div class="inline"><input type="number" class="${f[1]}" value="${f[2]}" step="${f[3] || 1}"><span>${f[4] || ''}</span></div></div>`).join('')}</div><div class="stats out"></div></div>`;
      const go = () => { const v = k => +root.querySelector('.' + k).value || 0; root.querySelector('.out').innerHTML = calc(v); };
      $$('input', root).forEach(i => i.oninput = go); go();
    }
  });
}
moneyTool('compound-interest', 50, 'Compound Interest', 'Principal grown over time with compounding.', 'compound interest calculator',
  [['Principal', 'p', 100000, 1000, '₹'], ['Rate / year', 'r', 8, 0.1, '%'], ['Years', 'n', 5, 1, ''], ['Compounds / year', 'k', 4, 1, '']],
  v => { const A = v('p') * (1 + v('r') / 100 / v('k')) ** (v('k') * v('n')); return `<div class="stat big"><span>Amount</span><b>${inr(A)}</b></div><div class="stat"><span>Interest</span><b>${inr(A - v('p'))}</b></div>`; });
moneyTool('simple-interest', 51, 'Simple Interest', 'Interest = P × R × T / 100.', 'simple interest calculator',
  [['Principal', 'p', 50000, 1000, '₹'], ['Rate / year', 'r', 7, 0.1, '%'], ['Years', 'n', 3, 0.5, '']],
  v => { const I = v('p') * v('r') * v('n') / 100; return `<div class="stat big"><span>Interest</span><b>${inr(I)}</b></div><div class="stat"><span>Total</span><b>${inr(v('p') + I)}</b></div>`; });
moneyTool('cagr-calc', 52, 'CAGR Calculator', 'Compound annual growth rate between two values.', 'cagr growth returns',
  [['Start value', 's', 100000, 1000, '₹'], ['End value', 'e', 180000, 1000, '₹'], ['Years', 'n', 5, 1, '']],
  v => { const c = v('s') ? ((v('e') / v('s')) ** (1 / v('n')) - 1) * 100 : 0; return `<div class="stat big"><span>CAGR</span><b>${c.toFixed(2)}%</b></div>`; });
moneyTool('inflation-calc', 53, 'Inflation Calculator', 'What today’s rupee is worth later, and the other way.', 'inflation money value',
  [['Amount', 'p', 100000, 1000, '₹'], ['Inflation % / year', 'r', 5, 0.1, '%'], ['Years', 'n', 10, 1, '']],
  v => { const f = v('p') * (1 + v('r') / 100) ** v('n'); return `<div class="stat big"><span>Future cost</span><b>${inr(f)}</b></div><div class="stat"><span>Today’s ₹1 becomes</span><b>${inr(1 / (1 + v('r') / 100) ** v('n'), 2)}</b></div>`; });
moneyTool('tip-calc', 54, 'Tip & Split the Bill', 'Tip percent and per-person share.', 'tip bill split restaurant',
  [['Bill', 'b', 1800, 10, '₹'], ['Tip %', 't', 10, 1, '%'], ['People', 'n', 3, 1, '']],
  v => { const tip = v('b') * v('t') / 100, tot = v('b') + tip; return `<div class="stat"><span>Tip</span><b>${inr(tip, 2)}</b></div><div class="stat"><span>Total</span><b>${inr(tot, 2)}</b></div><div class="stat big"><span>Each pays</span><b>${inr(tot / Math.max(1, v('n')), 2)}</b></div>`; });
moneyTool('profit-margin', 55, 'Profit Margin', 'Cost, selling price, margin and markup.', 'profit margin markup',
  [['Cost', 'c', 400, 1, '₹'], ['Selling price', 's', 550, 1, '₹']],
  v => { const p = v('s') - v('c'); return `<div class="stat big"><span>Profit</span><b>${inr(p, 2)}</b></div><div class="stat"><span>Margin</span><b>${v('s') ? (p / v('s') * 100).toFixed(2) : 0}%</b></div><div class="stat"><span>Markup</span><b>${v('c') ? (p / v('c') * 100).toFixed(2) : 0}%</b></div>`; });
moneyTool('salary-converter', 56, 'Salary Converter', 'Yearly, monthly, weekly and hourly (22 days × 8 hours).', 'salary monthly yearly hourly ctc',
  [['Amount', 'a', 1200000, 1000, '₹'], ['This is', 'k', 1, 1, '(1=year, 12=month)']],
  v => { const year = v('k') === 12 ? v('a') * 12 : v('a'); return `<div class="stat"><span>Yearly</span><b>${inr(year)}</b></div><div class="stat"><span>Monthly</span><b>${inr(year / 12)}</b></div><div class="stat"><span>Weekly</span><b>${inr(year / 52)}</b></div><div class="stat"><span>Hourly</span><b>${inr(year / (22 * 12 * 8), 2)}</b></div>`; });
moneyTool('rule-of-72', 57, 'Rule of 72', 'Years to double your money at a given rate.', 'rule 72 double investment',
  [['Rate % / year', 'r', 12, 0.1, '%']],
  v => `<div class="stat big"><span>Years to double</span><b>${v('r') ? (72 / v('r')).toFixed(1) : '—'}</b></div>`);
moneyTool('rd-calculator', 58, 'RD Calculator', 'Recurring deposit maturity (quarterly compounding approximation).', 'rd recurring deposit',
  [['Monthly deposit', 'p', 2000, 100, '₹'], ['Rate / year', 'r', 7, 0.1, '%'], ['Months', 'n', 24, 1, '']],
  v => { const i = v('r') / 400, n = v('n') / 3, A = v('p') * 3 * ((1 + i) ** n - 1) / (1 - (1 + i) ** (-1 / 3)); return `<div class="stat big"><span>Maturity</span><b>${inr(A)}</b></div>`; });
moneyTool('lumpsum-calc', 59, 'Lump Sum Calculator', 'One-time investment grown at an expected return.', 'lumpsum mutual fund investment',
  [['Amount', 'p', 100000, 1000, '₹'], ['Return % / year', 'r', 12, 0.5, '%'], ['Years', 'n', 10, 1, '']],
  v => { const A = v('p') * (1 + v('r') / 100) ** v('n'); return `<div class="stat big"><span>Future value</span><b>${inr(A)}</b></div><div class="stat"><span>Gain</span><b>${inr(A - v('p'))}</b></div>`; });

/* ================= CALCULATORS extras ================= */
T({
  id: 'scientific-calc', cat: 'calculators', popular: 12.5,
  name: 'Scientific Calculator', desc: 'Type an expression or tap the pad. Degrees, powers, roots, log and trig.',
  kw: 'scientific calculator sin cos tan log sqrt keypad',
  render(root) {
    const keys = ['7', '8', '9', '/', 'sin(', '4', '5', '6', '*', 'cos(', '1', '2', '3', '-', 'tan(', '0', '.', '(', ')', '+', 'sqrt(', '^', 'pi', 'log(', 'ln('];
    root.innerHTML = `<div class="stack"><input type="text" class="expr mono" value="sin(30)+2^3" style="height:52px;font-size:18px">
      <label class="check"><input type="checkbox" class="deg" checked> Angle in degrees</label>
      <div class="calc-pad">${keys.map(k => `<button type="button" class="btn sm" data-k="${esc(k)}">${k}</button>`).join('')}
        <button type="button" class="btn sm clr">C</button><button type="button" class="btn sm del">⌫</button>
        <button type="button" class="btn primary sm eq" style="grid-column:span 3">=</button></div>
      <div class="stat big"><span>Result</span><b class="ans">—</b></div><div class="msg bad er" hidden></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      try {
        let e = q('.expr').value.replace(/\s+/g, '').replace(/π/gi, 'PI').replace(/pi/gi, 'PI').replace(/\^/g, '**');
        e = e.replace(/ln\(/gi, 'LN(').replace(/log\(/gi, 'LOG10(').replace(/sqrt\(/gi, 'SQRT(');
        if (q('.deg').checked) e = e.replace(/\b(sin|cos|tan|asin|acos|atan)\(/gi, (_, f) => f.toUpperCase() + 'D(');
        else e = e.replace(/\b(sin|cos|tan|asin|acos|atan)\(/gi, (_, f) => f.toUpperCase() + '(');
        if (/[^0-9+\-*/().,A-Z_eE]/.test(e.replace(/\*\*/g, ''))) throw new Error('Unexpected character');
        const d2r = Math.PI / 180, r2d = 180 / Math.PI;
        const fn = new Function('SIN', 'COS', 'TAN', 'ASIN', 'ACOS', 'ATAN', 'SIND', 'COSD', 'TAND', 'ASIND', 'ACOSD', 'ATAND', 'LOG10', 'LN', 'SQRT', 'ABS', 'PI', 'E', `"use strict"; return (${e});`);
        const v = fn(Math.sin, Math.cos, Math.tan, Math.asin, Math.acos, Math.atan,
          x => Math.sin(x * d2r), x => Math.cos(x * d2r), x => Math.tan(x * d2r),
          x => Math.asin(x) * r2d, x => Math.acos(x) * r2d, x => Math.atan(x) * r2d,
          Math.log10, Math.log, Math.sqrt, Math.abs, Math.PI, Math.E);
        if (typeof v !== 'number' || !isFinite(v)) throw new Error('Not a finite number');
        q('.ans').textContent = Number(v.toPrecision(12)).toLocaleString('en-IN'); q('.er').hidden = true;
      } catch { q('.er').hidden = false; q('.er').textContent = 'Couldn’t evaluate that. Check brackets.'; }
    };
    $$('[data-k]', root).forEach(b => b.onclick = () => { q('.expr').value += b.dataset.k; q('.expr').focus(); });
    q('.clr').onclick = () => { q('.expr').value = ''; q('.ans').textContent = '—'; q('.er').hidden = true; };
    q('.del').onclick = () => { q('.expr').value = q('.expr').value.slice(0, -1); };
    q('.eq').onclick = go; q('.expr').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    q('.deg').onchange = () => { if (q('.expr').value) go(); };
    go();
  }
});
T({
  id: 'gcd-lcm', cat: 'calculators', popular: 73,
  name: 'HCF & LCM', desc: 'Highest common factor and least common multiple of two or more numbers.',
  kw: 'hcf gcd lcm factor multiple',
  render(root) {
    root.innerHTML = `<div class="field"><label>Numbers (spaces or commas)</label><input type="text" class="n" value="12, 18, 24"></div>
      <div class="stats" style="margin-top:12px"><div class="stat"><span>HCF</span><b class="g"></b></div><div class="stat"><span>LCM</span><b class="l"></b></div></div>`;
    const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
    const go = () => {
      const ns = root.querySelector('.n').value.split(/[,\s]+/).map(Number).filter(n => n > 0);
      if (!ns.length) return;
      const g = ns.reduce(gcd); const l = ns.reduce((a, b) => a / gcd(a, b) * b);
      root.querySelector('.g').textContent = g; root.querySelector('.l').textContent = l;
    };
    root.querySelector('.n').oninput = go; go();
  }
});
T({
  id: 'quadratic', cat: 'calculators', popular: 74,
  name: 'Quadratic Equation Solver', desc: 'Roots of ax² + bx + c = 0.',
  kw: 'quadratic equation roots solver',
  render(root) {
    root.innerHTML = `<div class="controls">${['a', 'b', 'c'].map(k => `<div class="field"><label>${k}</label><input type="number" class="${k}" value="${k === 'a' ? 1 : k === 'b' ? -5 : 6}"></div>`).join('')}</div>
      <div class="msg info r" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const a = +q('.a').value, b = +q('.b').value, c = +q('.c').value, d = b * b - 4 * a * c;
      if (!a) { q('.r').textContent = 'a cannot be 0.'; return; }
      if (d < 0) { const re = (-b / (2 * a)), im = Math.sqrt(-d) / (2 * a); q('.r').textContent = `Discriminant ${d}. Complex roots: ${re.toFixed(4)} ± ${im.toFixed(4)}i`; }
      else { const r1 = (-b + Math.sqrt(d)) / (2 * a), r2 = (-b - Math.sqrt(d)) / (2 * a); q('.r').innerHTML = `Discriminant ${d}. Roots: <b>${r1}</b> and <b>${r2}</b>`; }
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'random-number', cat: 'calculators', popular: 75,
  name: 'Random Number / Dice / Coin', desc: 'Secure random integers, dice rolls and coin flips.',
  kw: 'random number dice coin flip roller',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Min</label><input type="number" class="a" value="1"></div>
      <div class="field"><label>Max</label><input type="number" class="b" value="100"></div></div>
      <div class="stat big"><span>Result</span><b class="r">—</b></div>
      <div class="actions"><button class="btn primary n">Random number</button><button class="btn d">Dice</button><button class="btn c">Coin</button></div></div>`;
    const q = s => root.querySelector(s);
    const rnd = (a, b) => a + crypto.getRandomValues(new Uint32Array(1))[0] % (b - a + 1);
    q('.n').onclick = () => { let a = +q('.a').value, b = +q('.b').value; if (a > b) [a, b] = [b, a]; q('.r').textContent = rnd(a, b); };
    q('.d').onclick = () => { q('.r').textContent = '⚀⚁⚂⚃⚄⚅'[rnd(0, 5)]; q('.r').style.fontSize = '64px'; };
    q('.c').onclick = () => { q('.r').style.fontSize = ''; q('.r').textContent = rnd(0, 1) ? 'Heads' : 'Tails'; };
    q('.n').addEventListener('click', () => { q('.r').style.fontSize = ''; });
  }
});
T({
  id: 'stopwatch-timer', cat: 'calculators', popular: 76,
  name: 'Stopwatch & Timer', desc: 'Count up, or count down with a chime.',
  kw: 'stopwatch timer countdown pomodoro',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="seg mode-seg"><button data-v="sw" class="on">Stopwatch</button><button data-v="tm">Timer</button></div>
      <div class="stat big"><span>Time</span><b class="clock">00:00.0</b></div>
      <div class="field f-tm" hidden>
        <label>Duration</label>
        <div class="inline"><input type="number" class="mins" value="5" min="0" max="180" style="width:90px"><span>min</span>
        <input type="number" class="secs" value="0" min="0" max="59" style="width:90px"><span>sec</span></div>
      </div>
      <div class="actions"><button class="btn primary go">Start</button><button class="btn rst">Reset</button></div></div>`;
    const q = s => root.querySelector(s); let iv, t0, acc = 0, mode = 'sw';
    const fmt = ms => {
      if (!isFinite(ms)) return '00:00.0';
      const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60);
      return String(m).padStart(2, '0') + ':' + (s % 60).toFixed(1).padStart(4, '0');
    };
    const duration = () => (Math.max(0, +q('.mins').value || 0) * 60 + Math.max(0, +q('.secs').value || 0)) * 1000;
    seg(q('.mode-seg'), v => { mode = v; q('.f-tm').hidden = v !== 'tm'; q('.rst').click(); });
    const tick = () => {
      const elapsed = acc + (iv ? Date.now() - t0 : 0);
      if (mode === 'sw') q('.clock').textContent = fmt(elapsed);
      else {
        const left = duration() - elapsed;
        q('.clock').textContent = fmt(left);
        if (left <= 0 && iv) { clearInterval(iv); iv = null; acc = duration(); q('.clock').textContent = '00:00.0'; q('.go').textContent = 'Start'; toast('Timer done'); }
      }
    };
    q('.go').onclick = () => {
      if (iv) { acc += Date.now() - t0; clearInterval(iv); iv = null; q('.go').textContent = 'Start'; tick(); return; }
      if (mode === 'tm' && duration() <= 0) { toast('Set minutes or seconds first'); return; }
      t0 = Date.now(); q('.go').textContent = 'Pause';
      iv = setInterval(tick, 50); tick();
    };
    q('.rst').onclick = () => { clearInterval(iv); iv = null; acc = 0; t0 = 0; q('.clock').textContent = mode === 'tm' ? fmt(duration()) : '00:00.0'; q('.go').textContent = 'Start'; };
    q('.mins').oninput = q('.secs').oninput = () => { if (!iv && mode === 'tm') q('.clock').textContent = fmt(duration()); };
  }
});
T({
  id: 'calorie-calc', cat: 'calculators', popular: 77,
  name: 'Calorie Calculator', desc: 'Mifflin–St Jeor estimate of daily calories.',
  kw: 'calorie tdee bmr diet',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="seg sx"><button data-v="m" class="on">Male</button><button data-v="f">Female</button></div>
      <div class="controls"><div class="field"><label>Age</label><input type="number" class="age" value="24"></div>
      <div class="field"><label>Height cm</label><input type="number" class="h" value="170"></div>
      <div class="field"><label>Weight kg</label><input type="number" class="w" value="65"></div>
      <div class="field"><label>Activity</label><select class="a"><option value="1.2">Sedentary</option><option value="1.375" selected>Light</option><option value="1.55">Moderate</option><option value="1.725">Active</option></select></div></div>
      <div class="stats"><div class="stat"><span>BMR</span><b class="b"></b></div><div class="stat big"><span>Maintenance</span><b class="t"></b></div></div></div>`;
    const q = s => root.querySelector(s), sx = seg(q('.sx'), () => go());
    const go = () => { const bmr = 10 * +q('.w').value + 6.25 * +q('.h').value - 5 * +q('.age').value + (sx() === 'm' ? 5 : -161); q('.b').textContent = Math.round(bmr) + ' kcal'; q('.t').textContent = Math.round(bmr * +q('.a').value) + ' kcal'; };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'aspect-ratio', cat: 'calculators', popular: 78,
  name: 'Aspect Ratio & px → rem', desc: 'Keep proportions when you resize, plus a px/rem table.',
  kw: 'aspect ratio px rem css',
  render(root) {
    root.innerHTML = `<div class="controls"><div class="field"><label>Width</label><input type="number" class="w" value="1920"></div>
      <div class="field"><label>Height</label><input type="number" class="h" value="1080"></div>
      <div class="field"><label>New width</label><input type="number" class="nw" value="1280"></div>
      <div class="field"><label>Root px (rem)</label><input type="number" class="r" value="16"></div></div>
      <div class="stats" style="margin-top:12px"><div class="stat"><span>Ratio</span><b class="ar"></b></div><div class="stat"><span>New height</span><b class="nh"></b></div><div class="stat"><span>Width in rem</span><b class="rm"></b></div></div>`;
    const q = s => root.querySelector(s);
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const go = () => { const w = +q('.w').value, h = +q('.h').value, g = gcd(w, h) || 1; q('.ar').textContent = w / g + ':' + h / g; q('.nh').textContent = h && w ? Math.round(+q('.nw').value * h / w) : '—'; q('.rm').textContent = (+q('.nw').value / +q('.r').value).toFixed(3) + 'rem'; };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

/* ================= SOCIAL ================= */
function socialSize(id, name, w, h, popular, kw) {
  T({
    id, cat: 'social', popular, accepts: 'image/*', name,
    desc: `Fit any photo to ${w}×${h} px: crop it, or show it whole on a blurred background.`,
    kw: kw + ` ${w} ${h} social crop blur`,
    render(root) {
      singleFile(root, {
        accept: 'image/*', async onFile(file, body) {
          const img = await loadImage(file);
          body.innerHTML = `<div class="seg m"><button data-v="crop" class="on">Crop to fill</button><button data-v="blur">Fit + blur</button></div>
            <figure class="preview"><div><canvas class="pv"></canvas></div><figcaption>${w}×${h}</figcaption></figure>
            <div class="actions"><button class="btn primary dl">Download PNG</button></div>`;
          const q = s => body.querySelector(s);
          const paint = (c) => {
            c.width = w; c.height = h; const ctx = c.getContext('2d'), mode = modeG();
            const sFill = Math.max(w / img.naturalWidth, h / img.naturalHeight), sFit = Math.min(w / img.naturalWidth, h / img.naturalHeight);
            if (mode === 'blur') {
              ctx.filter = 'blur(28px)'; ctx.drawImage(img, (w - img.naturalWidth * sFill) / 2, (h - img.naturalHeight * sFill) / 2, img.naturalWidth * sFill, img.naturalHeight * sFill);
              ctx.filter = 'none'; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, (w - img.naturalWidth * sFit) / 2, (h - img.naturalHeight * sFit) / 2, img.naturalWidth * sFit, img.naturalHeight * sFit);
            } else ctx.drawImage(img, (w - img.naturalWidth * sFill) / 2, (h - img.naturalHeight * sFill) / 2, img.naturalWidth * sFill, img.naturalHeight * sFill);
          };
          const prev = () => { const c = q('.pv'), s = 360 / w; c.width = w * s; c.height = h * s; const ctx = c.getContext('2d'); ctx.scale(s, s); paint(c); };
          // prev uses scaled canvas wrongly if we scale then paint at full size. Simpler: always paint full then CSS scale.
          const draw = () => { paint(q('.pv')); q('.pv').style.width = '100%'; q('.pv').style.height = 'auto'; };
          const modeG = seg(q('.m'), draw);
          q('.dl').onclick = async () => { const c = document.createElement('canvas'); paint(c); download(await canvasBlob(c, 'image/png'), `${id}.png`); };
          draw();
        }
      });
    }
  });
}
socialSize('social-fit', 'Social Image Sizer (1080×1080)', 1080, 1080, 7.5, 'instagram square post');
socialSize('ig-portrait', 'Instagram Post (Portrait)', 1080, 1350, 80, 'instagram portrait');
socialSize('ig-story', 'Instagram Story & Reel Cover', 1080, 1920, 81, 'instagram story reel');
socialSize('wa-status', 'WhatsApp Status', 1080, 1920, 82, 'whatsapp status');
socialSize('x-post', 'X (Twitter) Post Image', 1600, 900, 83, 'twitter x post');
socialSize('linkedin-post', 'LinkedIn Post Image', 1200, 627, 84, 'linkedin');
socialSize('yt-thumb', 'YouTube Thumbnail', 1280, 720, 85, 'youtube thumbnail');
socialSize('og-image', 'Link Preview Image (Open Graph)', 1200, 630, 86, 'open graph og');
socialSize('passport-photo', 'Passport-size Photo (35×45 mm)', 413, 531, 19.5, 'passport photo 35mm 45mm');
ioSimple('hashtag-gen', 'social', 87, 'Hashtag Formatter', 'Turn a list of topics into clean #Hashtags.', 'hashtag instagram', 'patna\nexam tips', [['Format', s => s.split(/[\n,]+/).map(x => x.trim()).filter(Boolean).map(x => '#' + x.replace(/^#/, '').replace(/\s+/g, '')).join(' '), true]]);
T({
  id: 'social-counter', cat: 'social', popular: 88, textIn: true,
  name: 'Social Character Counter', desc: 'Check a post against X, Instagram, LinkedIn and YouTube limits.',
  kw: 'character count twitter instagram linkedin youtube limit',
  render(root) {
    root.innerHTML = `<textarea class="in" style="min-height:140px" placeholder="Write your post…"></textarea>
      <div class="stats st" style="margin-top:12px"></div>`;
    const limits = [['X post', 280], ['Instagram caption', 2200], ['LinkedIn', 3000], ['YouTube title', 100], ['YouTube desc', 5000]];
    const t = root.querySelector('.in'); const pre = takeText(); if (pre) t.value = pre;
    const go = () => { const n = [...t.value].length; root.querySelector('.st').innerHTML = limits.map(([l, m]) => `<div class="stat"><span>${l}</span><b class="${n > m ? 'err' : ''}">${n}/${m}</b></div>`).join(''); };
    t.oninput = go; go();
  }
});
T({
  id: 'thread-splitter', cat: 'social', popular: 89, textIn: true,
  name: 'Thread Splitter', desc: 'Split long text into numbered posts for X or Threads.',
  kw: 'thread splitter twitter x bluesky numbered',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" style="min-height:160px"></textarea>
      <div class="field"><label>Max characters</label><input type="number" class="n" value="270"></div>
      <div class="actions"><button class="btn primary go">Split</button></div><div class="out o"></div></div>`;
    const q = s => root.querySelector(s); const pre = takeText(); if (pre) q('.in').value = pre;
    q('.go').onclick = () => {
      const max = +q('.n').value || 270, words = q('.in').value.split(/\s+/); const parts = []; let cur = '';
      for (const w of words) { const next = cur ? cur + ' ' + w : w; if (next.length > max - 8) { parts.push(cur); cur = w; } else cur = next; }
      if (cur) parts.push(cur);
      q('.o').textContent = parts.map((p, i) => `${i + 1}/${parts.length} ${p}`).join('\n\n');
    };
  }
});
