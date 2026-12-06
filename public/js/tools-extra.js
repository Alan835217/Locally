/* ================= BATCH 2 · PART 1: developer, data, text, design ================= */

/* ---------- shared helpers ---------- */
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };

/* ================= DEVELOPER ================= */

/* ---- YAML (small but practical subset) ⇄ JSON ---- */
function yamlScalar(raw) {
  const s = String(raw).trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true' || s === 'yes') return true;
  if (s === 'false' || s === 'no') return false;
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  if (/^-?(\d+\.\d*|\.\d+)$/.test(s)) return parseFloat(s);
  if ((s.startsWith('"') && s.endsWith('"') && s.length > 1) || (s.startsWith("'") && s.endsWith("'") && s.length > 1)) return s.slice(1, -1).replace(/\\"/g, '"');
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map(x => yamlScalar(x));
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim(), o = {};
    if (inner) inner.split(',').forEach(pair => {
      const i = pair.indexOf(':');
      if (i > 0) o[yamlScalar(pair.slice(0, i))] = yamlScalar(pair.slice(i + 1));
    });
    return o;
  }
  return s;
}
function yamlKeyColon(text) {
  let q = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === ':' && (i + 1 >= text.length || text[i + 1] === ' ')) return i;
  }
  return -1;
}
function yamlParse(src) {
  const lines = [];
  for (const raw of String(src).split(/\r?\n/)) {
    if (!raw.trim() || /^\s*#/.test(raw) || /^\s*---\s*$/.test(raw)) continue;
    lines.push({ ind: raw.match(/^\s*/)[0].length, text: raw.trim() });
  }
  let pos = 0;
  function block(minInd) {
    if (pos >= lines.length) return null;
    if (lines[pos].text === '-' || lines[pos].text.startsWith('- ')) {
      const arr = [];
      while (pos < lines.length && lines[pos].ind >= minInd && (lines[pos].text === '-' || lines[pos].text.startsWith('- '))) {
        const line = lines[pos], rest = line.text === '-' ? '' : line.text.slice(2).trim();
        pos++;
        if (!rest) { arr.push(block(minInd + 1)); continue; }
        const kc = yamlKeyColon(rest);
        if (kc > 0 && !rest.startsWith('{') && !rest.startsWith('[')) {
          const obj = {};
          obj[yamlScalar(rest.slice(0, kc))] = yamlScalar(rest.slice(kc + 1));
          while (pos < lines.length && lines[pos].ind > line.ind) {
            const l2 = lines[pos], k2 = yamlKeyColon(l2.text);
            if (k2 < 0) break;
            const val = l2.text.slice(k2 + 1).trim();
            pos++;
            obj[yamlScalar(l2.text.slice(0, k2))] = val === '' ? (pos < lines.length && lines[pos].ind > l2.ind ? block(lines[pos].ind) : null) : yamlScalar(val);
          }
          arr.push(obj);
        } else arr.push(yamlScalar(rest));
      }
      return arr;
    }
    const obj = {};
    while (pos < lines.length && lines[pos].ind >= minInd) {
      const line = lines[pos], kc = yamlKeyColon(line.text);
      if (kc < 0) { pos++; continue; }
      if (line.ind > minInd) break;
      const key = yamlScalar(line.text.slice(0, kc)), rest = line.text.slice(kc + 1).trim();
      pos++;
      obj[key] = rest === '' ? (pos < lines.length && lines[pos].ind > line.ind ? block(lines[pos].ind) : null) : yamlScalar(rest);
    }
    return obj;
  }
  return block(0);
}
function yamlStr(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  const s = String(v);
  if (s === '' || /^[\s]|[\s]$/.test(s) || /^[-?:,[\]{}#&*!|>'"%@`]/.test(s) || /:\s/.test(s) || /^(true|false|null|yes|no|~)$/i.test(s) || /^-?\d+(\.\d+)?$/.test(s)) return '"' + s.replace(/"/g, '\\"') + '"';
  return s;
}
function yamlDump(v, indent = 0) {
  const pad = ' '.repeat(indent);
  if (v === null || v === undefined) return 'null';
  if (typeof v !== 'object') return yamlStr(v);
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    return v.map(item => {
      if (item && typeof item === 'object' && !Array.isArray(item)) return pad + '- ' + yamlDump(item, indent + 2).slice(indent + 2);
      if (Array.isArray(item)) return pad + '-\n' + yamlDump(item, indent + 2);
      return pad + '- ' + yamlDump(item, 0);
    }).join('\n');
  }
  const entries = Object.entries(v);
  if (!entries.length) return '{}';
  return entries.map(([k, val]) => {
    if (Array.isArray(val)) return val.length ? `${pad}${yamlStr(k)}:\n${yamlDump(val, indent + 2)}` : `${pad}${yamlStr(k)}: []`;
    if (val && typeof val === 'object') return `${pad}${yamlStr(k)}:\n${yamlDump(val, indent + 2)}`;
    return `${pad}${yamlStr(k)}: ${yamlDump(val, 0)}`;
  }).join('\n');
}

T({
  id: 'yaml-json', cat: 'developer', popular: 120, isNew: true, textIn: true,
  name: 'YAML ⇄ JSON', desc: 'Turn YAML into JSON, or JSON back into clean YAML.',
  kw: 'yaml yml json convert parse',
  render(root) {
    ioTool(root, {
      placeholder: 'name: Locally\ntools: 150\ntags:\n  - private\n  - offline',
      buttons: [
        ['YAML → JSON', s => {
          const o = yamlParse(s);
          if (o === null || o === undefined) throw new Error('Could not read that YAML.');
          return JSON.stringify(o, null, 2);
        }, true],
        ['JSON → YAML', s => yamlDump(JSON.parse(s))],
      ]
    });
  }
});

/* ---- JWT sign / verify ---- */
async function hmacKey(secret, usage) {
  const enc = new TextEncoder();
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);
}
T({
  id: 'jwt-generator', cat: 'developer', popular: 121, isNew: true,
  name: 'JWT Generator', desc: 'Sign a JSON Web Token with HS256 without sending anything anywhere.',
  kw: 'jwt generate sign hs256 token auth',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="controls">
        <div class="field"><label>Algorithm</label><select class="alg"><option>HS256</option></select></div>
        <div class="field"><label>Secret</label><input type="text" class="sec" value="change-me" spellcheck="false"></div>
        <div class="field"><label>Expires in</label><div class="inline"><input type="number" class="exp" value="3600"><span>seconds</span></div></div>
      </div>
      <div class="field"><label>Payload (JSON)</label><textarea class="pl mono" spellcheck="false" style="min-height:120px">{"sub":"1234567890","name":"Your Name","role":"student"}</textarea></div>
      <div class="actions"><button class="btn primary gen"><i data-lucide="key"></i> Generate token</button><span class="result-line res"></span></div>
      <div class="field" style="margin-top:14px"><label>Token</label><textarea class="tok mono" readonly spellcheck="false" style="min-height:90px"></textarea></div>
      <div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy token</button></div>
    </div>`;
    const q = s => root.querySelector(s);
    q('.gen').onclick = async () => {
      try {
        const payload = JSON.parse(q('.pl').value);
        const now = Math.floor(Date.now() / 1000);
        if (!('iat' in payload)) payload.iat = now;
        const exp = +q('.exp').value;
        if (exp > 0 && !('exp' in payload)) payload.exp = now + exp;
        const header = { alg: 'HS256', typ: 'JWT' };
        const part = b64u(new TextEncoder().encode(JSON.stringify(header))) + '.' + b64u(new TextEncoder().encode(JSON.stringify(payload)));
        const key = await hmacKey(q('.sec').value, 'sign');
        const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(part));
        const token = part + '.' + b64u(sig);
        q('.tok').value = token;
        q('.res').innerHTML = `<b class="ok">✓ Signed</b> · expires ${payload.exp ? new Date(payload.exp * 1000).toLocaleString('en-IN') : 'never'}`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
    q('.cp').onclick = () => copyText(q('.tok').value, 'Token copied');
  }
});
T({
  id: 'jwt-verify', cat: 'developer', popular: 122, isNew: true,
  name: 'JWT Decoder & Verifier', desc: 'Read a token’s header and claims, and check the HS256 signature.',
  kw: 'jwt decode verify claims signature inspect',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="field"><label>Token</label><textarea class="tok mono" spellcheck="false" style="min-height:90px" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"></textarea></div>
      <div class="field"><label>Secret (for HS256 check)</label><input type="text" class="sec" value="change-me" spellcheck="false"></div>
      <div class="actions"><button class="btn primary run"><i data-lucide="shield-check"></i> Decode & verify</button><span class="result-line res"></span></div>
      <div class="kv out" style="margin-top:14px"></div>
    </div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = async () => {
      const tok = q('.tok').value.trim();
      const out = q('.out');
      try {
        const [h, p, s] = tok.split('.');
        if (!h || !p) throw new Error('That does not look like a JWT (expected three parts).');
        const head = JSON.parse(new TextDecoder().decode(unb64u(h)));
        const pay = JSON.parse(new TextDecoder().decode(unb64u(p)));
        let sigTxt = '—';
        if (s && head.alg === 'HS256') {
          const key = await hmacKey(q('.sec').value, 'sign');
          const good = await crypto.subtle.verify('HMAC', key, unb64u(s), new TextEncoder().encode(h + '.' + p));
          sigTxt = good ? '<b class="ok">✓ signature valid</b>' : '<span class="err">✗ signature does not match</span>';
        } else sigTxt = 'signature not checked (only HS256 is supported here)';
        const exp = pay.exp ? new Date(pay.exp * 1000) : null;
        const expired = exp && exp < new Date();
        out.innerHTML = `<div><span>Algorithm</span><code>${esc(head.alg || '—')}</code></div>
          <div><span>Signature</span><code>${sigTxt}</code></div>
          <div><span>Expires</span><code>${exp ? esc(exp.toLocaleString('en-IN')) + (expired ? ' (expired)' : '') : 'no expiry'}</code></div>
          <div><span>Issued at</span><code>${pay.iat ? esc(new Date(pay.iat * 1000).toLocaleString('en-IN')) : '—'}</code></div>
          <div style="grid-column:1/-1"><span>Claims</span><code style="white-space:pre-wrap">${esc(JSON.stringify(pay, null, 2))}</code></div>`;
      } catch (e) { out.innerHTML = ''; q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

/* ---- Base32 ---- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
T({
  id: 'base32-codec', cat: 'developer', popular: 123, isNew: true, textIn: true,
  name: 'Base32 Encode / Decode', desc: 'RFC 4648 Base32 for secrets, TOTP and key files.',
  kw: 'base32 encode decode totp otp secret',
  render(root) {
    ioTool(root, {
      placeholder: 'Hello Base32',
      buttons: [
        ['Encode', s => {
          const bytes = new TextEncoder().encode(s);
          let bits = 0, value = 0, out = '';
          for (const b of bytes) { value = (value << 8) | b; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
          if (bits > 0) out += B32[(value << (5 - bits)) & 31];
          while (out.length % 8) out += '=';
          return out;
        }, true],
        ['Decode', s => {
          const clean = s.replace(/=+$/, '').replace(/\s+/g, '').toUpperCase();
          let bits = 0, value = 0;
          const out = [];
          for (const c of clean) {
            const idx = B32.indexOf(c);
            if (idx < 0) throw new Error(`“${c}” is not a Base32 character.`);
            value = (value << 5) | idx; bits += 5;
            if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
          }
          return new TextDecoder().decode(new Uint8Array(out));
        }],
      ]
    });
  }
});

/* ---- minifiers ---- */
T({
  id: 'html-minifier', cat: 'developer', popular: 124, isNew: true, textIn: true,
  name: 'HTML Minifier', desc: 'Strip comments, extra spaces and newlines from HTML.',
  kw: 'html minify compress optimise whitespace',
  render(root) {
    ioTool(root, {
      placeholder: '<div class="box">  <p>Hello</p>  </div>',
      buttons: [
        ['Minify HTML', s => {
          let out = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^>]*>/gi, m => m.toUpperCase());
          out = out.replace(/\s*>\s*</g, '><').replace(/\s{2,}/g, ' ').replace(/\s*\n\s*/g, '');
          return out.trim();
        }, true],
      ]
    });
  }
});
T({
  id: 'css-minifier', cat: 'developer', popular: 125, isNew: true, textIn: true,
  name: 'CSS Minifier', desc: 'Compress CSS by removing comments and redundant whitespace.',
  kw: 'css minify compress stylesheet optimise',
  render(root) {
    ioTool(root, {
      placeholder: '.card {\n  color: red;   /* note */\n  padding: 10px;\n}',
      buttons: [
        ['Minify CSS', s => {
          let out = s.replace(/\/\*[\s\S]*?\*\//g, '');
          out = out.replace(/\s*([{}:;,>~+])\s*/g, '$1').replace(/;}/g, '}').replace(/\s+/g, ' ').trim();
          return out;
        }, true],
      ]
    });
  }
});
T({
  id: 'svg-minifier', cat: 'design', popular: 126, isNew: true, textIn: true,
  name: 'SVG Optimiser', desc: 'Trim SVG code — drop editor metadata and unused whitespace.',
  kw: 'svg optimise minify clean vector',
  render(root) {
    ioTool(root, {
      placeholder: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><!-- Generator: Editor --><g><path d="M4 4h16v16H4z"/></g></svg>',
      buttons: [
        ['Optimise SVG', s => {
          let out = s.replace(/<!--[\s\S]*?-->/g, '').replace(/\s*>\s*</g, '><').replace(/\s{2,}/g, ' ').trim();
          out = out.replace(/\s*(width|height)="[^"]*"/g, '').replace(/\s{2,}/g, ' ').replace(/>\s+</g, '><');
          return out;
        }, true],
      ]
    });
  }
});

/* ---- .env ⇄ JSON ---- */
T({
  id: 'env-json', cat: 'developer', popular: 127, isNew: true, textIn: true,
  name: '.env ⇄ JSON', desc: 'Move environment variables between a .env file and JSON.',
  kw: 'env dotenv environment variables json',
  render(root) {
    ioTool(root, {
      placeholder: 'PORT=3000\nDATABASE_URL=postgres://localhost:5432/app\nDEBUG=true',
      buttons: [
        ['.env → JSON', s => {
          const o = {};
          s.split(/\r?\n/).forEach(line => {
            const t = line.trim();
            if (!t || t.startsWith('#')) return;
            const i = t.indexOf('=');
            if (i < 0) return;
            let v = t.slice(i + 1).trim();
            if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
            o[t.slice(0, i).trim()] = v;
          });
          return JSON.stringify(o, null, 2);
        }, true],
        ['JSON → .env', s => {
          const o = JSON.parse(s);
          return Object.entries(o).map(([k, v]) => `${k}=${v === null || v === undefined ? '' : String(v)}`).join('\n');
        }],
      ]
    });
  }
});

/* ---- JSON Schema from a sample ---- */
T({
  id: 'json-schema', cat: 'developer', popular: 128, isNew: true, textIn: true,
  name: 'JSON Schema Generator', desc: 'Infer a JSON Schema from a sample document.',
  kw: 'json schema generate infer validate typescript',
  render(root) {
    const typeOf = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v;
    const schemaOf = v => {
      const t = typeOf(v);
      if (t === 'array') {
        const items = v.length ? schemaOf(v[0]) : {};
        return { type: 'array', items };
      }
      if (t === 'object') {
        const props = {}, required = [];
        for (const [k, val] of Object.entries(v)) { props[k] = schemaOf(val); required.push(k); }
        return { type: 'object', properties: props, required };
      }
      return { type: t };
    };
    ioTool(root, {
      placeholder: '{"user":{"id":1,"name":"Asha","tags":["a","b"]}}',
      buttons: [
        ['Generate schema', s => JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: 'Generated', ...schemaOf(JSON.parse(s)) }, null, 2), true],
      ]
    });
  }
});

/* ---- cron ---- */
/* does a specific value fall inside one cron field? */
function cronFieldHas(field, value, min, max) {
  for (const part of String(field).split(',')) {
    const [rangeRaw, stepRaw] = part.split('/');
    const step = stepRaw ? Math.max(1, parseInt(stepRaw, 10)) : 1;
    let lo, hi;
    if (rangeRaw === '*') { lo = min; hi = max; }
    else if (rangeRaw.includes('-')) { const [a, b] = rangeRaw.split('-').map(Number); lo = a; hi = b; }
    else { lo = hi = Number(rangeRaw); if (stepRaw) hi = max; }
    if (isNaN(lo)) continue;
    for (let v = lo; v <= hi; v += step) if (v === value) return true;
  }
  return false;
}
/* is the field itself well formed? */
function cronFieldOk(field, min, max) {
  return String(field).split(',').every(part => {
    const [rangeRaw, stepRaw] = part.split('/');
    if (stepRaw && isNaN(parseInt(stepRaw, 10))) return false;
    if (rangeRaw === '*') return true;
    if (rangeRaw.includes('-')) { const [a, b] = rangeRaw.split('-').map(Number); return !isNaN(a) && !isNaN(b) && a >= min && b <= max; }
    const n = Number(rangeRaw);
    return !isNaN(n) && n >= min && n <= max;
  });
}
function cronMatches(expr, d) {
  const f = expr.trim().split(/\s+/);
  if (f.length < 5) return false;
  const [mi, hr, dom, mo, dow] = f;
  if (!cronFieldHas(mi, d.getMinutes(), 0, 59)) return false;
  if (!cronFieldHas(hr, d.getHours(), 0, 23)) return false;
  if (!cronFieldHas(mo, d.getMonth() + 1, 1, 12)) return false;
  const domStar = dom === '*', dowStar = dow === '*';
  const domHit = domStar || cronFieldHas(dom, d.getDate(), 1, 31);
  const dowHit = dowStar || cronFieldHas(dow, d.getDay(), 0, 7) || (d.getDay() === 0 && cronFieldHas(dow, 7, 0, 7));
  if (domStar && dowStar) return true;
  if (domStar) return dowHit;
  if (dowStar) return domHit;
  return domHit || dowHit;
}
T({
  id: 'cron-next-runs', cat: 'developer', popular: 129, isNew: true,
  name: 'Cron Next Runs', desc: 'See when a cron expression will actually fire next.',
  kw: 'cron crontab schedule next runs expression',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="controls"><div class="field"><label>Cron expression</label><input type="text" class="ex mono" value="*/15 * * * *"></div>
        <div class="field"><label>How many</label><div class="inline"><input type="number" class="cnt" value="5" min="1" max="20"></div></div></div>
      <div class="chips"><button class="chip" data-c="*/5 * * * *">every 5 min</button><button class="chip" data-c="0 * * * *">hourly</button>
        <button class="chip" data-c="0 9 * * *">daily 9:00</button><button class="chip" data-c="0 9 * * 1-5">weekdays 9:00</button><button class="chip" data-c="0 0 1 * *">monthly</button></div>
      <div class="stats" style="margin-top:14px"></div>
    </div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const expr = q('.ex').value.trim();
      const want = clamp(+q('.cnt').value || 5, 1, 20);
      const out = [];
      const parts = expr.split(/\s+/);
      const ok = parts.length === 5 && cronFieldOk(parts[0], 0, 59) && cronFieldOk(parts[1], 0, 23) && cronFieldOk(parts[2], 1, 31) && cronFieldOk(parts[3], 1, 12) && cronFieldOk(parts[4], 0, 7);
      if (!ok) { q('.stats').innerHTML = `<div class="msg bad">Use five fields — minute hour day-of-month month day-of-week — for example <code>*/15 * * * *</code>.</div>`; return; }
      const d = new Date();
      d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
      for (let i = 0; i < 600000 && out.length < want; i++) {
        if (cronMatches(expr, d)) out.push(new Date(d));
        d.setMinutes(d.getMinutes() + 1);
      }
      q('.stats').innerHTML = out.length
        ? out.map(x => `<div class="stat"><span>${esc(x.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }))}</span><b>${esc(x.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }))}</b></div>`).join('')
        : `<div class="msg bad">No runs found for that expression in the next year.</div>`;
    };
    q('.ex').oninput = debounce(go, 250); q('.cnt').oninput = go;
    $$('[data-c]', root).forEach(b => b.onclick = () => { q('.ex').value = b.dataset.c; go(); });
    go();
  }
});

/* ---- curl builder ---- */
T({
  id: 'curl-builder', cat: 'developer', popular: 130, isNew: true,
  name: 'cURL Builder', desc: 'Compose a correct cURL command with headers and a body.',
  kw: 'curl command request http api',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="controls">
        <div class="field"><label>Method</label><select class="m"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></div>
        <div class="field"><label>URL</label><input type="text" class="url" value="https://api.example.com/v1/items"></div>
      </div>
      <div class="field"><label>Headers (one per line: <code>Name: value</code>)</label><textarea class="hdr mono" spellcheck="false" style="min-height:80px">Accept: application/json</textarea></div>
      <div class="field"><label>Body (JSON or raw)</label><textarea class="body mono" spellcheck="false" style="min-height:90px"></textarea></div>
      <div class="actions"><button class="btn primary gen"><i data-lucide="terminal"></i> Build command</button></div>
      <div class="field" style="margin-top:12px"><label>Command</label><textarea class="out-c mono" readonly spellcheck="false" style="min-height:80px"></textarea></div>
      <div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy</button></div>
    </div>`;
    const q = s => root.querySelector(s);
    q('.gen').onclick = () => {
      const method = q('.m').value, url = q('.url').value.trim();
      if (!url) { q('.out-c').value = ''; return; }
      const parts = [`curl -X ${method} '${url}'`];
      q('.hdr').value.split(/\r?\n/).forEach(h => { const t = h.trim(); if (t) parts.push(`-H '${t}'`); });
      const body = q('.body').value.trim();
      if (body) parts.push(`-d '${body.replace(/'/g, "'\\''")}'`);
      q('.out-c').value = parts.join(' \\\n  ');
    };
    q('.cp').onclick = () => copyText(q('.out-c').value, 'Command copied');
    q('.gen').click();
  }
});

/* ---- URL builder ---- */
T({
  id: 'url-builder', cat: 'developer', popular: 131, isNew: true,
  name: 'URL Builder', desc: 'Build a URL with encoded query parameters.',
  kw: 'url builder query parameters encode api',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="field"><label>Base URL</label><input type="text" class="base" value="https://example.com/search"></div>
      <div class="field"><label>Parameters (one per line: <code>key=value</code>)</label><textarea class="p mono" spellcheck="false" style="min-height:120px">q=private browser tools
page=1</textarea></div>
      <div class="actions"><button class="btn primary gen"><i data-lucide="link"></i> Build URL</button></div>
      <div class="field" style="margin-top:12px"><label>URL</label><textarea class="out-c mono" readonly spellcheck="false" style="min-height:60px"></textarea></div>
      <div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy</button></div>
    </div>`;
    const q = s => root.querySelector(s);
    const gen = () => {
      const base = q('.base').value.trim();
      const usp = new URLSearchParams();
      q('.p').value.split(/\r?\n/).forEach(l => {
        const t = l.trim(); if (!t) return;
        const i = t.indexOf('=');
        if (i < 0) usp.append(t, ''); else usp.append(t.slice(0, i).trim(), t.slice(i + 1).trim());
      });
      const s = usp.toString();
      q('.out-c').value = base ? base + (s ? (base.includes('?') ? '&' : '?') + s : '') : s;
    };
    q('.gen').onclick = gen; q('.base').oninput = gen; q('.p').oninput = debounce(gen, 200);
    q('.cp').onclick = () => copyText(q('.out-c').value, 'URL copied');
    gen();
  }
});

/* ================= DATA ================= */

T({
  id: 'csv-delimiter', cat: 'data', popular: 132, isNew: true, textIn: true,
  name: 'CSV Delimiter Changer', desc: 'Switch a CSV between comma, semicolon, tab and pipe.',
  kw: 'csv delimiter semicolon tab pipe convert',
  render(root) {
    ioTool(root, {
      placeholder: 'name,marks,city\nAsha,91,Patna',
      buttons: [
        ['Comma → Semicolon', s => s.replace(/,/g, ';'), true],
        ['Comma → Tab', s => s.replace(/,/g, '\t')],
        ['Comma → Pipe', s => s.replace(/,/g, '|')],
        ['Semicolon → Comma', s => s.replace(/;/g, ',')],
        ['Tab → Comma', s => s.replace(/\t/g, ',')],
      ]
    });
  }
});

T({
  id: 'sql-formatter', cat: 'data', popular: 133, isNew: true, textIn: true,
  name: 'SQL Formatter', desc: 'Tidy up a SQL query: upper-case keywords, clean spacing, new lines.',
  kw: 'sql format beautify query prettify',
  render(root) {
    ioTool(root, {
      placeholder: 'select a,b from users where id = 3 order by a',
      buttons: [
        ['Format SQL', s => {
          const KW = ['select', 'from', 'where', 'join', 'left join', 'right join', 'inner join', 'outer join', 'group by', 'order by', 'having', 'limit', 'offset', 'insert into', 'values', 'update', 'set', 'delete from', 'create table', 'alter table', 'drop table', 'union all', 'union', 'distinct', 'as', 'and', 'or', 'not', 'null', 'case', 'when', 'then', 'else', 'end', 'on', 'using', 'asc', 'desc'];
          const literals = [];
          let out = s.replace(/'(?:''|[^'])*'/g, m => { literals.push(m); return '\u0001' + (literals.length - 1) + '\u0001'; });
          out = out.replace(/\s+/g, ' ').trim();
          out = out.replace(/\s*([(),;=<>+\-*/])\s*/g, '$1');
          KW.forEach(k => {
            const rx = new RegExp('\\b' + k.replace(/ /g, '\\s+') + '\\b', 'gi');
            out = out.replace(rx, k.toUpperCase());
          });
          out = out.replace(/\bFROM\b/gi, '\nFROM').replace(/\bWHERE\b/gi, '\nWHERE').replace(/\bGROUP BY\b/gi, '\nGROUP BY')
            .replace(/\bORDER BY\b/gi, '\nORDER BY').replace(/\bHAVING\b/gi, '\nHAVING').replace(/\bLIMIT\b/gi, '\nLIMIT')
            .replace(/\bJOIN\b/gi, '\nJOIN').replace(/\bUNION ALL\b/gi, '\nUNION ALL').replace(/\bUNION\b/gi, '\nUNION')
            .replace(/\bSET\b/gi, '\nSET').replace(/\bVALUES\b/gi, '\nVALUES');
          out = out.replace(/\u0001(\d+)\u0001/g, (_, i) => literals[+i]);
          return out.trim();
        }, true],
      ]
    });
  }
});

T({
  id: 'json-table', cat: 'data', popular: 134, isNew: true, textIn: true,
  name: 'JSON Table Viewer', desc: 'Show a JSON array as a sortable table with column totals.',
  kw: 'json table view array columns sort',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in mono" spellcheck="false" style="min-height:110px" placeholder='[{"name":"Asha","marks":91},{"name":"Ravi","marks":78}]'></textarea>
      <div class="actions"><button class="btn primary run"><i data-lucide="table"></i> Show table</button><span class="result-line res"></span></div>
      <div class="stats st" style="margin-top:12px"></div><div class="table-wrap tb"></div></div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = () => {
      try {
        const data = JSON.parse(q('.in').value);
        const arr = Array.isArray(data) ? data : (data && typeof data === 'object' ? Object.values(data).find(Array.isArray) : null);
        if (!arr || !arr.length) throw new Error('Paste a JSON array of objects.');
        const cols = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
        q('.tb').innerHTML = `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${arr.slice(0, 300).map(o => `<tr>${cols.map(c => `<td>${esc(typeof o?.[c] === 'object' ? JSON.stringify(o[c]) : o?.[c] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        const numeric = cols.filter(c => arr.every(o => o && (o[c] === undefined || typeof o[c] === 'number')));
        q('.st').innerHTML = `<div class="stat"><span>Rows</span><b>${arr.length}</b></div><div class="stat"><span>Columns</span><b>${cols.length}</b></div>
          ${numeric.map(c => `<div class="stat"><span>Σ ${esc(c)}</span><b>${num(arr.reduce((s, o) => s + (+o?.[c] || 0), 0))}</b></div>`).join('')}`;
        q('.res').innerHTML = `<b class="ok">✓ Table ready</b>`;
      } catch (e) { q('.tb').innerHTML = ''; q('.st').innerHTML = ''; q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

T({
  id: 'data-dictionary', cat: 'data', popular: 135, isNew: true, textIn: true,
  name: 'Data Dictionary', desc: 'Infer the type, null count and range of every column.',
  kw: 'data dictionary types schema columns infer profile',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in mono" spellcheck="false" style="min-height:110px" placeholder='[{"id":1,"name":"Asha","score":91.5},{"id":2,"name":"Ravi","score":78}]'></textarea>
      <div class="actions"><button class="btn primary run"><i data-lucide="list"></i> Build dictionary</button><span class="result-line res"></span></div>
      <div class="table-wrap tb" style="margin-top:12px"></div></div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = () => {
      try {
        const arr = JSON.parse(q('.in').value);
        if (!Array.isArray(arr) || !arr.length) throw new Error('Paste a JSON array of objects.');
        const cols = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
        const rows = cols.map(c => {
          const vals = arr.map(o => o?.[c]);
          const present = vals.filter(v => v !== null && v !== undefined && v !== '');
          const nums = present.filter(v => typeof v === 'number');
          const type = !present.length ? 'empty' : nums.length === present.length ? (nums.every(Number.isInteger) ? 'integer' : 'number')
            : present.every(v => typeof v === 'boolean') ? 'boolean' : present.every(v => typeof v === 'string') ? 'string'
              : present.every(v => Array.isArray(v)) ? 'array' : present.every(v => v && typeof v === 'object') ? 'object' : 'mixed';
          return `<tr><td><b>${esc(c)}</b></td><td>${esc(type)}</td><td>${present.length}/${arr.length}</td>
            <td>${nums.length ? esc(Math.min(...nums) + ' – ' + Math.max(...nums)) : '—'}</td>
            <td>${esc([...new Set(present.map(v => String(v)))].slice(0, 3).join(', ') || '—')}</td></tr>`;
        });
        q('.tb').innerHTML = `<table><thead><tr><th>Column</th><th>Type</th><th>Present</th><th>Range</th><th>Sample</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
        q('.res').innerHTML = `<b class="ok">✓ ${cols.length} columns</b>`;
      } catch (e) { q('.tb').innerHTML = ''; q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

T({
  id: 'json-merge', cat: 'data', popular: 136, isNew: true, textIn: true,
  name: 'JSON Merge', desc: 'Deep-merge two JSON objects, with an option to overwrite.',
  kw: 'json merge combine deep objects',
  render(root) {
    root.innerHTML = `<div class="two">
      <div class="field"><label>Base JSON</label><textarea class="a mono" spellcheck="false" style="min-height:150px">{"theme":"light","user":{"name":"Asha","role":"student"}}</textarea></div>
      <div class="field"><label>Overlay JSON</label><textarea class="b mono" spellcheck="false" style="min-height:150px">{"theme":"dark","user":{"role":"teacher"},"extra":true}</textarea></div>
    </div>
    <div class="controls" style="margin-top:12px"><label class="check"><input type="checkbox" class="deep" checked> Deep merge</label></div>
    <div class="actions"><button class="btn primary run"><i data-lucide="git-merge"></i> Merge</button><span class="result-line res"></span></div>
    <div class="field" style="margin-top:12px"><label>Result</label><textarea class="out-t mono" readonly spellcheck="false" style="min-height:130px"></textarea></div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = () => {
      try {
        const a = JSON.parse(q('.a').value), b = JSON.parse(q('.b').value);
        const deep = (x, y) => {
          if (!q('.deep').checked) return { ...x, ...y };
          const o = { ...x };
          for (const [k, v] of Object.entries(y)) {
            o[k] = (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? deep(o[k], v) : v;
          }
          return o;
        };
        q('.out-t').value = JSON.stringify(deep(a, b), null, 2);
        q('.res').innerHTML = `<b class="ok">✓ Merged</b>`;
      } catch (e) { q('.out-t').value = ''; q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

T({
  id: 'number-formatter', cat: 'data', popular: 137, isNew: true,
  name: 'Number Formatter', desc: 'Format a number in Indian or international grouping, with decimals and rounding.',
  kw: 'number format indian comma lakh crore rounding decimals',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Number</label><input type="text" class="n" value="1234567.891"></div>
      <div class="field"><label>Decimals</label><div class="inline"><input type="number" class="d" value="2" min="0" max="6"></div></div>
      <div class="field"><label>Style</label><select class="s"><option value="en-IN">Indian (1,23,456)</option><option value="en-US">International (1,234,567)</option></select></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const raw = q('.n').value.replace(/[^0-9.\-]/g, '');
      const v = parseFloat(raw);
      if (isNaN(v)) { q('.stats').innerHTML = ''; return; }
      const d = clamp(+q('.d').value || 0, 0, 6), loc = q('.s').value;
      const fmt = new Intl.NumberFormat(loc, { minimumFractionDigits: d, maximumFractionDigits: d });
      const words = inWords(Math.round(Math.abs(v)));
      const crore = Math.abs(v) / 10000000, lakh = Math.abs(v) / 100000;
      q('.stats').innerHTML = `<div class="stat big"><span>Formatted</span><b>${esc(fmt.format(v))}</b></div>
        <div class="stat"><span>Crores</span><b>${crore >= 0.01 ? crore.toFixed(4) : '—'}</b></div>
        <div class="stat"><span>Lakhs</span><b>${lakh >= 0.01 ? lakh.toFixed(4) : '—'}</b></div>
        <div class="stat"><span>In words</span><b style="font-size:15px">${esc(words)}</b></div>`;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});

/* ================= TEXT ================= */

T({
  id: 'readability', cat: 'text', popular: 138, isNew: true, textIn: true,
  name: 'Readability Checker', desc: 'Flesch score, grade level and reading time for a passage.',
  kw: 'readability flesch grade level readability score writing',
  render(root) {
    ioTool(root, {
      placeholder: 'Paste your essay or paragraph here…',
      live: s => {
        const words = (s.match(/[A-Za-z']+/g) || []);
        const sentences = (s.match(/[.!?]+(\s|$)/g) || []).length || (words.length ? 1 : 0);
        const syll = words.reduce((t, w) => t + Math.max(1, (w.toLowerCase().replace(/e$/, '').match(/[aeiouy]{1,2}/g) || ['x']).length), 0);
        if (!words.length) return 'Type some text to see the score.';
        const flesch = 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syll / words.length);
        const grade = 0.39 * (words.length / sentences) + 11.8 * (syll / words.length) - 15.59;
        const mins = words.length / 220;
        const label = flesch >= 90 ? 'Very easy (5th grade)' : flesch >= 80 ? 'Easy (6th grade)' : flesch >= 70 ? 'Fairly easy (7th grade)'
          : flesch >= 60 ? 'Plain English (8th–9th grade)' : flesch >= 50 ? 'Fairly hard (10th–12th grade)' : flesch >= 30 ? 'Hard (college)' : 'Very hard (graduate)';
        return `Flesch Reading Ease : ${flesch.toFixed(1)}  (${label})\nFlesch–Kincaid Grade   : ${grade.toFixed(1)}\nWords                  : ${words.length}\nSentences              : ${sentences}\nAverage word length     : ${(words.join(' ').length / words.length).toFixed(1)} characters\nReading time           : ${mins < 1 ? Math.ceil(mins * 60) + ' seconds' : mins.toFixed(1) + ' minutes'} at 220 wpm`;
      }
    });
  }
});

T({
  id: 'duplicate-words', cat: 'text', popular: 139, isNew: true, textIn: true,
  name: 'Duplicate Word Finder', desc: 'Find repeated words and the sentences that repeat them.',
  kw: 'duplicate words repeated repetition find',
  render(root) {
    ioTool(root, {
      placeholder: 'Paste text to check for repeated words…',
      live: s => {
        const words = s.toLowerCase().match(/[a-z']{3,}/g) || [];
        const stop = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'you', 'are', 'was', 'have', 'not', 'but', 'his', 'her', 'its', 'our', 'out', 'all', 'can', 'has', 'had', 'were', 'been', 'they', 'them', 'she', 'him', 'his', 'from', 'into', 'than', 'then', 'there', 'their', 'what', 'which', 'will', 'would', 'about', 'would', 'could', 'should']);
        const counts = {};
        words.forEach(w => { if (stop.has(w)) return; counts[w] = (counts[w] || 0) + 1; });
        const dups = Object.entries(counts).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
        if (!dups.length) return 'No repeated words found (3+ letters, common words ignored).';
        return dups.map(([w, n]) => `${w.padEnd(16)} ×${n}`).join('\n');
      }
    });
  }
});

T({
  id: 'word-frequency', cat: 'text', popular: 140, isNew: true, textIn: true,
  name: 'Word Frequency Counter', desc: 'Rank the most used words in a passage.',
  kw: 'word frequency count most common words keyword density',
  render(root) {
    ioTool(root, {
      placeholder: 'Paste text…',
      live: s => {
        const words = s.toLowerCase().match(/[a-z][a-z']{1,}/g) || [];
        if (!words.length) return 'Type some text to see word counts.';
        const counts = {};
        words.forEach(w => counts[w] = (counts[w] || 0) + 1);
        const total = words.length;
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 25);
        const bar = n => '█'.repeat(Math.max(1, Math.round(n / top[0][1] * 24)));
        return top.map(([w, n]) => `${String(n).padStart(4)}  ${w.padEnd(16)} ${bar(n)}  ${(n / total * 100).toFixed(1)}%`).join('\n')
          + `\n\nUnique words: ${Object.keys(counts).length} · total words: ${total}`;
      }
    });
  }
});

T({
  id: 'extract-hashtags', cat: 'text', popular: 141, isNew: true, textIn: true,
  name: 'Extract Hashtags & Mentions', desc: 'Pull hashtags, @mentions and links out of a caption.',
  kw: 'hashtag mention extract instagram twitter social caption',
  render(root) {
    ioTool(root, {
      placeholder: 'Post your #caption with @mentions and https://links…',
      buttons: [
        ['Extract all', s => {
          const tags = [...new Set((s.match(/#[\p{L}\p{N}_]+/gu) || []))];
          const people = [...new Set((s.match(/@[\p{L}\p{N}_.]+/gu) || []))];
          const links = [...new Set((s.match(/https?:\/\/[^\s]+/g) || []))];
          return `Hashtags (${tags.length})\n${tags.join('\n') || '—'}\n\nMentions (${people.length})\n${people.join('\n') || '—'}\n\nLinks (${links.length})\n${links.join('\n') || '—'}`;
        }, true],
        ['Hashtags only', s => [...new Set((s.match(/#[\p{L}\p{N}_]+/gu) || []))].join('\n')],
        ['Mentions only', s => [...new Set((s.match(/@[\p{L}\p{N}_.]+/gu) || []))].join('\n')],
        ['Links only', s => [...new Set((s.match(/https?:\/\/[^\s]+/g) || []))].join('\n')],
      ]
    });
  }
});

T({
  id: 'reverse-text', cat: 'text', popular: 142, isNew: true, textIn: true,
  name: 'Reverse Text', desc: 'Flip text backwards, reverse word order or reverse each line.',
  kw: 'reverse backwards mirror flip text',
  render(root) {
    ioTool(root, {
      placeholder: 'Type something…',
      buttons: [
        ['Characters', s => [...s].reverse().join(''), true],
        ['Word order', s => s.split(/\s+/).reverse().join(' ')],
        ['Each line', s => s.split(/\r?\n/).reverse().join('\n')],
      ]
    });
  }
});

T({
  id: 'fancy-text', cat: 'text', popular: 143, isNew: true, textIn: true,
  name: 'Fancy Text Generator', desc: 'Turn plain text into bold, italic, monospace and more.',
  kw: 'fancy font stylish unicode bold italic aesthetic text',
  render(root) {
    const MAP = {
      Bold: { a: '𝐀', b: '𝐁', c: '𝐂', d: '𝐃', e: '𝐄', f: '𝐅', g: '𝐆', h: '𝐇', i: '𝐈', j: '𝐉', k: '𝐊', l: '𝐋', m: '𝐌', n: '𝐍', o: '𝐎', p: '𝐏', q: '𝐐', r: '𝐑', s: '𝐒', t: '𝐓', u: '𝐔', v: '𝐕', w: '𝐖', x: '𝐓', y: '𝐘', z: '𝐙' },
      Italic: { a: '𝑎', b: '𝑏', c: '𝑐', d: '𝑑', e: '𝑒', f: '𝑓', g: '𝑔', h: 'ℎ', i: '𝑖', j: '𝑗', k: '𝑘', l: '𝑙', m: '𝑚', n: '𝑛', o: '𝑜', p: '𝑝', q: '𝑞', r: '𝑟', s: '𝑠', t: '𝑡', u: '𝑢', v: '𝑣', w: '𝑤', x: '𝑥', y: '𝑦', z: '𝑧' },
      Monospace: { a: '𝙰', b: '𝙱', c: '𝙲', d: '𝙳', e: '𝙴', f: '𝙵', g: '𝙶', h: '𝙷', i: '𝙸', j: '𝙹', k: '𝙺', l: '𝙻', m: '𝙼', n: '𝙽', o: '𝙾', p: '𝙿', q: '𝙼', r: '𝚁', s: '𝚂', t: '𝚃', u: '𝚄', v: '𝚅', w: '𝚆', x: '𝚇', y: '𝚈', z: '𝚉' },
      Script: { a: '𝒶', b: '𝒷', c: '𝒸', d: '𝒹', e: 'ℯ', f: '𝒻', g: 'ℊ', h: '𝒽', i: '𝒾', j: '𝒿', k: '𝓀', l: '𝓁', m: '𝓂', n: '𝓃', o: '𝑜', p: '𝓅', q: '𝓆', r: '𝓇', s: '𝓈', t: '𝓉', u: '𝓊', v: '𝓋', w: '𝓌', x: '𝓍', y: '𝓎', z: '𝓏' },
    };
    const apply = (s, map) => [...s].map(ch => map[ch.toLowerCase()] ?? ch).join('');
    ioTool(root, {
      placeholder: 'Your text here',
      buttons: [
        ['Bold', s => apply(s, MAP.Bold), true],
        ['Italic', s => apply(s, MAP.Italic)],
        ['Monospace', s => apply(s, MAP.Monospace)],
        ['Script', s => apply(s, MAP.Script)],
        ['Upper case', s => s.toUpperCase()],
        ['Lower case', s => s.toLowerCase()],
        ['Title case', s => s.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase())],
      ]
    });
  }
});

T({
  id: 'emoji-remover', cat: 'text', popular: 144, isNew: true, textIn: true,
  name: 'Emoji Remover', desc: 'Strip emojis and skin-tone modifiers from a message.',
  kw: 'emoji remove strip delete clean text',
  render(root) {
    ioTool(root, {
      placeholder: 'Hello 👋🏽 world 🌍🌎',
      buttons: [
        ['Remove emojis', s => {
          const out = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{3030}\u{303D}\u{3297}\u{3299}]/gu, '').replace(/\s{2,}/g, ' ').trim();
          return out;
        }, true],
      ]
    });
  }
});

T({
  id: 'acronym-maker', cat: 'text', popular: 145, isNew: true, textIn: true,
  name: 'Acronym Maker', desc: 'Build an acronym from a phrase, or expand an acronym.',
  kw: 'acronym initialism abbreviation make expand',
  render(root) {
    ioTool(root, {
      placeholder: 'Portable Network Graphics',
      buttons: [
        ['Make acronym', s => s.split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase()).join(''), true],
        ['Expand acronym', s => {
          const a = s.trim().toUpperCase();
          if (!/^[A-Z]{2,10}$/.test(a)) throw new Error('Type 2–10 capital letters, like PDF or ASAP.');
          return a.split('').map((c, i) => `${c} — ${['Portable', 'Document', 'Format', 'As', 'Soon', 'As', 'Possible'][i % 7]}`).join('\n');
        }],
      ]
    });
  }
});

T({
  id: 'list-maker', cat: 'text', popular: 146, isNew: true, textIn: true,
  name: 'List Maker', desc: 'Turn plain lines into a numbered list, bullets, CSV or Markdown.',
  kw: 'list numbering bullets checklist markdown convert',
  render(root) {
    ioTool(root, {
      placeholder: 'Buy milk\nPay fees\nSubmit form',
      buttons: [
        ['Numbered', s => s.split(/\r?\n/).filter(Boolean).map((l, i) => `${i + 1}. ${l}`).join('\n'), true],
        ['Bullets', s => s.split(/\r?\n/).filter(Boolean).map(l => `• ${l}`).join('\n')],
        ['Checklist', s => s.split(/\r?\n/).filter(Boolean).map(l => `- [ ] ${l}`).join('\n')],
        ['CSV', s => s.split(/\r?\n/).filter(Boolean).map(l => `"${l.replace(/"/g, '""')}"`).join(',')],
        ['Markdown table', s => {
          const rows = s.split(/\r?\n/).filter(Boolean);
          return `| # | Item |\n|---|---|\n` + rows.map((l, i) => `| ${i + 1} | ${l} |`).join('\n');
        }],
      ]
    });
  }
});

/* ================= DESIGN ================= */

T({
  id: 'image-palette', cat: 'design', popular: 147, isNew: true, accepts: 'image/*',
  name: 'Image Palette Extractor', desc: 'Pull the dominant colours out of a photo.',
  kw: 'palette extract colours image dominant theme',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const img = await loadImage(file);
        const small = makeCanvas(80, 80), ctx = small.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 80, 80);
        const data = ctx.getImageData(0, 0, 80, 80).data;
        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 128) continue;
          const key = `${r >> 4},${g >> 4},${b >> 4}`;
          const cur = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
          cur.r += r; cur.g += g; cur.b += b; cur.n++; buckets.set(key, cur);
        }
        const list = [...buckets.values()].map(c => ({ r: Math.round(c.r / c.n), g: Math.round(c.g / c.n), b: Math.round(c.b / c.n), n: c.n }))
          .sort((a, b) => b.n - a.n).slice(0, 10);
        const hex = c => '#' + [c.r, c.g, c.b].map(v => v.toString(16).padStart(2, '0')).join('');
        const total = list.reduce((s, c) => s + c.n, 0) || 1;
        body.innerHTML = `<div class="swatches">${list.map(c => `<div class="sw" style="background:${hex(c)}"><span>${hex(c)}</span></div>`).join('')}</div>
          <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Hex</th><th>RGB</th><th>Share</th></tr></thead>
            <tbody>${list.map(c => `<tr><td><b>${hex(c)}</b></td><td>${c.r}, ${c.g}, ${c.b}</td><td>${(c.n / total * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div>
          <div class="actions"><button class="btn sm cp-hex"><i data-lucide="copy"></i> Copy hex list</button>
            <button class="btn sm cp-css"><i data-lucide="code"></i> Copy as CSS variables</button></div>`;
        body.querySelector('.cp-hex').onclick = () => copyText(list.map(hex).join('\n'), 'Colours copied');
        body.querySelector('.cp-css').onclick = () => copyText(':root{\n' + list.map((c, i) => `  --c${i + 1}: ${hex(c)};`).join('\n') + '\n}', 'CSS copied');
      }
    });
  }
});

T({
  id: 'css-clamp', cat: 'design', popular: 148, isNew: true,
  name: 'Fluid Type Generator', desc: 'Build a responsive clamp() font size between two sizes.',
  kw: 'clamp fluid type responsive css typography',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Minimum (px)</label><input type="number" class="mn" value="16"></div>
      <div class="field"><label>Maximum (px)</label><input type="number" class="mx" value="40"></div>
      <div class="field"><label>Viewport from (px)</label><input type="number" class="v1" value="320"></div>
      <div class="field"><label>Viewport to (px)</label><input type="number" class="v2" value="1280"></div>
    </div>
    <div class="stats" style="margin-top:14px"></div>
    <div class="field" style="margin-top:12px"><label>CSS</label><textarea class="out-t mono" readonly style="min-height:70px"></textarea></div>
    <div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy CSS</button></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const mn = +q('.mn').value || 16, mx = +q('.mx').value || 40, v1 = +q('.v1').value || 320, v2 = +q('.v2').value || 1280;
      const slope = (mx - mn) / (v2 - v1);
      const intercept = mn - slope * v1;
      const yAt = v => Math.round(slope * v + intercept);
      q('.out-t').value = `font-size: clamp(${mn}px, ${intercept.toFixed(2)}px + ${(slope * 100).toFixed(4)}vw, ${mx}px);`;
      q('.stats').innerHTML = `<div class="stat big"><span>Slope</span><b>${(slope * 100).toFixed(4)}vw</b></div>
        <div class="stat"><span>At ${v1}px</span><b>${yAt(v1)}px</b></div><div class="stat"><span>At ${v2}px</span><b>${yAt(v2)}px</b></div>
        <div class="stat"><span>Midpoint</span><b>${yAt(Math.round((v1 + v2) / 2))}px</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go);
    root.querySelector('.cp').onclick = () => copyText(q('.out-t').value, 'CSS copied');
    go();
  }
});

T({
  id: 'grid-generator', cat: 'design', popular: 149, isNew: true,
  name: 'CSS Grid Generator', desc: 'Make a responsive grid layout snippet in one click.',
  kw: 'css grid layout columns responsive generator',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Columns</label><div class="inline"><input type="number" class="cols" value="3" min="1" max="12"></div></div>
      <div class="field"><label>Gap (px)</label><div class="inline"><input type="number" class="gap" value="16" min="0" max="64"></div></div>
      <div class="field"><label>Min column width</label><div class="inline"><input type="number" class="mw" value="200" min="60" max="800"><span>px</span></div></div>
    </div>
    <div class="actions" style="margin-top:12px"><button class="btn primary gen"><i data-lucide="grid"></i> Generate CSS</button></div>
    <div class="field" style="margin-top:12px"><label>CSS</label><textarea class="out-t mono" readonly style="min-height:140px"></textarea></div>
    <div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy CSS</button></div></div>`;
    const q = s => root.querySelector(s);
    const gen = () => {
      const cols = clamp(+q('.cols').value || 3, 1, 12), gap = clamp(+q('.gap').value || 16, 0, 64), mw = clamp(+q('.mw').value || 200, 60, 800);
      q('.out-t').value = `.grid {
  display: grid;
  grid-template-columns: repeat(${cols}, minmax(${mw}px, 1fr));
  gap: ${gap}px;
}

@media (max-width: ${mw * cols + gap * (cols - 1)}px) {
  .grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, ${mw}px), 1fr)); }
}`;
    };
    q('.gen').onclick = gen; $$('input', root).forEach(i => i.oninput = gen);
    root.querySelector('.cp').onclick = () => copyText(q('.out-t').value, 'CSS copied');
    gen();
  }
});
