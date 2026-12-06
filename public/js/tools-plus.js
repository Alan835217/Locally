/* ================= 15 extra tools ================= */

/* ---- Time ---- */
T({
  id: 'world-clock', cat: 'time', popular: 30, isNew: true,
  name: 'World Clock', desc: 'The time right now in cities you actually care about.',
  kw: 'world clock timezone cities utc ist gmt',
  render(root) {
    const zones = [
      ['Patna / India', 'Asia/Kolkata'], ['London', 'Europe/London'], ['New York', 'America/New_York'],
      ['Dubai', 'Asia/Dubai'], ['Singapore', 'Asia/Singapore'], ['Tokyo', 'Asia/Tokyo'],
      ['Sydney', 'Australia/Sydney'], ['UTC', 'UTC'],
    ];
    root.innerHTML = `<div class="stats clocks"></div>`;
    const draw = () => {
      const now = new Date();
      root.querySelector('.clocks').innerHTML = zones.map(([n, z]) => {
        const t = now.toLocaleString('en-IN', { timeZone: z, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
        const d = now.toLocaleDateString('en-IN', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' });
        return `<div class="stat"><span>${esc(n)}</span><b style="font-size:22px">${t}</b><small style="color:var(--muted)">${d}</small></div>`;
      }).join('');
    };
    draw(); const iv = setInterval(() => { if (!root.isConnected) return clearInterval(iv); draw(); }, 1000);
  }
});
T({
  id: 'timezone-converter', cat: 'time', popular: 31, isNew: true,
  name: 'Time Zone Converter', desc: 'Convert a date and time from one zone to another.',
  kw: 'timezone convert ist gmt utc meeting planner',
  render(root) {
    const Z = { 'India (IST)': 'Asia/Kolkata', 'UTC': 'UTC', 'London': 'Europe/London', 'New York': 'America/New_York', 'Dubai': 'Asia/Dubai', 'Singapore': 'Asia/Singapore', 'Tokyo': 'Asia/Tokyo', 'Sydney': 'Australia/Sydney' };
    const opts = Object.keys(Z).map(k => `<option value="${Z[k]}">${k}</option>`).join('');
    const now = new Date(), local = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    root.innerHTML = `<div class="controls">
      <div class="field"><label>When</label><input type="datetime-local" class="dt" value="${local}"></div>
      <div class="field"><label>From</label><select class="fr">${opts}</select></div>
      <div class="field"><label>To</label><select class="to">${opts}</select></div>
    </div><div class="stat big" style="margin-top:16px"><span>Converted</span><b class="out">—</b></div>
    <div class="kv extra" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s); q('.fr').value = 'Asia/Kolkata'; q('.to').value = 'UTC';
    const go = () => {
      const raw = q('.dt').value; if (!raw) return;
      const asUTC = new Date(raw + ':00Z');
      const fmt = (d, z) => d.toLocaleString('en-IN', { timeZone: z, dateStyle: 'full', timeStyle: 'short' });
      const probe = new Date();
      const offsetMin = tz => (Date.parse(probe.toLocaleString('en-US', { timeZone: 'UTC' })) - Date.parse(probe.toLocaleString('en-US', { timeZone: tz }))) / 60000;
      const utcMs = asUTC.getTime() + offsetMin(q('.fr').value) * 60000;
      const d = new Date(utcMs);
      q('.out').textContent = fmt(d, q('.to').value);
      q('.extra').innerHTML = Object.entries(Z).map(([n, z]) => `<div><span>${esc(n)}</span><code>${fmt(d, z)}</code></div>`).join('');
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'event-countdown', cat: 'time', popular: 32, isNew: true,
  name: 'Countdown to a Date', desc: 'Days, hours and minutes until an exam, trip or deadline.',
  kw: 'countdown event exam date timer days left',
  render(root) {
    const today = new Date(); const def = new Date(today.getFullYear(), 11, 31, 23, 59).toISOString().slice(0, 16);
    root.innerHTML = `<div class="controls"><div class="field"><label>Event name</label><input type="text" class="nm" value="Exam day"></div>
      <div class="field"><label>Date & time</label><input type="datetime-local" class="dt" value="${def}"></div></div>
      <div class="stat big" style="margin-top:16px"><span class="lab">Until</span><b class="left">—</b></div>
      <div class="stats more" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s);
    const tick = () => {
      if (!root.isConnected) return clearInterval(iv);
      const t = new Date(q('.dt').value), ms = t - Date.now();
      q('.lab').textContent = (q('.nm').value || 'Event') + (ms >= 0 ? ' in' : ' was');
      const a = Math.abs(ms), d = Math.floor(a / 864e5), h = Math.floor(a % 864e5 / 36e5), m = Math.floor(a % 36e5 / 6e4), s = Math.floor(a % 6e4 / 1000);
      q('.left').textContent = `${d}d ${h}h ${m}m ${s}s`;
      q('.more').innerHTML = `<div class="stat"><span>Total hours</span><b>${Math.floor(a / 36e5).toLocaleString('en-IN')}</b></div>
        <div class="stat"><span>Total minutes</span><b>${Math.floor(a / 6e4).toLocaleString('en-IN')}</b></div>`;
    };
    const iv = setInterval(tick, 1000); $$('input', root).forEach(i => i.oninput = tick); tick();
  }
});
T({
  id: 'working-days', cat: 'time', popular: 33, isNew: true,
  name: 'Working Days Calculator', desc: 'Weekdays between two dates, skipping Sundays (and optional Saturdays).',
  kw: 'working days business days leave weekend',
  render(root) {
    const iso = d => d.toISOString().slice(0, 10);
    const a = new Date(); const b = new Date(a); b.setDate(a.getDate() + 14);
    root.innerHTML = `<div class="controls"><div class="field"><label>From</label><input type="date" class="a" value="${iso(a)}"></div>
      <div class="field"><label>To</label><input type="date" class="b" value="${iso(b)}"></div></div>
      <label class="check"><input type="checkbox" class="sat" checked> Count Saturday as working</label>
      <div class="stats" style="margin-top:14px"><div class="stat big"><span>Working days</span><b class="w"></b></div>
      <div class="stat"><span>Calendar days</span><b class="c"></b></div><div class="stat"><span>Sundays skipped</span><b class="s"></b></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      let x = new Date(q('.a').value), y = new Date(q('.b').value); if (isNaN(x) || isNaN(y)) return;
      if (y < x) [x, y] = [y, x];
      let work = 0, sun = 0, cal = 0;
      for (let d = new Date(x); d <= y; d.setDate(d.getDate() + 1)) {
        cal++; const day = d.getDay();
        if (day === 0) sun++;
        else if (day === 6 && !q('.sat').checked) continue;
        else work++;
      }
      q('.w').textContent = work; q('.c').textContent = cal; q('.s').textContent = sun;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'hours-between', cat: 'time', popular: 34, isNew: true,
  name: 'Hours Between Times', desc: 'Duration between two clock times — overnight shifts included.',
  kw: 'hours between times duration shift night',
  render(root) {
    root.innerHTML = `<div class="controls"><div class="field"><label>Start</label><input type="time" class="a" value="09:30"></div>
      <div class="field"><label>End</label><input type="time" class="b" value="18:00"></div></div>
      <label class="check"><input type="checkbox" class="over"> End is next day</label>
      <div class="stats" style="margin-top:14px"><div class="stat big"><span>Duration</span><b class="d"></b></div>
      <div class="stat"><span>Decimal hours</span><b class="h"></b></div><div class="stat"><span>Minutes</span><b class="m"></b></div></div>`;
    const q = s => root.querySelector(s);
    const mins = v => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };
    const go = () => {
      let a = mins(q('.a').value), b = mins(q('.b').value);
      if (q('.over').checked || b < a) b += 24 * 60;
      const n = b - a; q('.m').textContent = n; q('.h').textContent = (n / 60).toFixed(2);
      q('.d').textContent = Math.floor(n / 60) + 'h ' + (n % 60) + 'm';
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'week-number', cat: 'time', popular: 35, isNew: true,
  name: 'Week Number', desc: 'ISO week number of any date, and the dates of that week.',
  kw: 'week number iso calendar',
  render(root) {
    root.innerHTML = `<div class="field"><label>Date</label><input type="date" class="d" value="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="stats" style="margin-top:14px"><div class="stat big"><span>ISO week</span><b class="w"></b></div>
      <div class="stat"><span>Week starts</span><b class="a" style="font-size:18px"></b></div>
      <div class="stat"><span>Week ends</span><b class="b" style="font-size:18px"></b></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const d = new Date(q('.d').value + 'T12:00:00'); if (isNaN(d)) return;
      const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = tmp.getUTCDay() || 7; tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
      const week = Math.ceil((((tmp - yearStart) / 864e5) + 1) / 7);
      const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      q('.w').textContent = week + ' · ' + tmp.getUTCFullYear();
      q('.a').textContent = mon.toLocaleDateString('en-IN', { dateStyle: 'medium' });
      q('.b').textContent = sun.toLocaleDateString('en-IN', { dateStyle: 'medium' });
    };
    q('.d').oninput = go; go();
  }
});

/* ---- Calculators / money extras ---- */
T({
  id: 'fuel-cost', cat: 'calculators', popular: 79, isNew: true,
  name: 'Fuel Cost Calculator', desc: 'What a trip costs, from mileage and petrol price.',
  kw: 'fuel petrol diesel mileage trip cost km litre',
  render(root) {
    root.innerHTML = `<div class="controls">
      <div class="field"><label>Distance</label><div class="inline"><input type="number" class="km" value="250"><span>km</span></div></div>
      <div class="field"><label>Mileage</label><div class="inline"><input type="number" class="ml" value="18" step="0.1"><span>km/l</span></div></div>
      <div class="field"><label>Fuel price</label><div class="inline"><span>₹</span><input type="number" class="pr" value="105" step="0.1"></div></div>
    </div><div class="stats" style="margin-top:14px"><div class="stat big"><span>Trip cost</span><b class="c"></b></div>
      <div class="stat"><span>Fuel needed</span><b class="l"></b></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => { const l = (+q('.ml').value || 1) && (+q('.km').value / +q('.ml').value); q('.l').textContent = l.toFixed(2) + ' L'; q('.c').textContent = inr(l * +q('.pr').value, 2); };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'electricity-bill', cat: 'calculators', popular: 80, isNew: true,
  name: 'Electricity Cost Calculator', desc: 'Estimate a bill from units and a per-unit rate (plus fixed charge).',
  kw: 'electricity bill units kwh bihar',
  render(root) {
    root.innerHTML = `<div class="controls">
      <div class="field"><label>Units (kWh)</label><input type="number" class="u" value="180"></div>
      <div class="field"><label>Rate / unit</label><div class="inline"><span>₹</span><input type="number" class="r" value="7.5" step="0.1"></div></div>
      <div class="field"><label>Fixed charge</label><div class="inline"><span>₹</span><input type="number" class="f" value="50"></div></div>
    </div><div class="stat big" style="margin-top:14px"><span>Estimated bill</span><b class="t"></b></div>`;
    const q = s => root.querySelector(s);
    const go = () => q('.t').textContent = inr((+q('.u').value || 0) * (+q('.r').value || 0) + (+q('.f').value || 0), 2);
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'fraction-calc', cat: 'calculators', popular: 81, isNew: true,
  name: 'Fraction Calculator', desc: 'Add, subtract, multiply or divide fractions, simplified.',
  kw: 'fraction add subtract multiply divide simplify',
  render(root) {
    const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
    const sim = (n, d) => { const g = gcd(n, d) || 1; d = d / g; n = n / g; if (d < 0) { n = -n; d = -d; } return [n, d]; };
    root.innerHTML = `<div class="controls" style="grid-template-columns:1fr 1fr 1fr 1fr 1fr;align-items:end">
      <div class="field"><label>a</label><input type="number" class="a1" value="1"></div>
      <div class="field"><label>/ b</label><input type="number" class="a2" value="2"></div>
      <div class="field"><label>Op</label><select class="op"><option>+</option><option>-</option><option>×</option><option>÷</option></select></div>
      <div class="field"><label>c</label><input type="number" class="b1" value="1"></div>
      <div class="field"><label>/ d</label><input type="number" class="b2" value="3"></div>
    </div><div class="stat big" style="margin-top:14px"><span>Result</span><b class="r"></b></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      let [n1, d1] = [+q('.a1').value, +q('.a2').value], [n2, d2] = [+q('.b1').value, +q('.b2').value];
      if (!d1 || !d2) { q('.r').textContent = 'Denominator can’t be 0'; return; }
      const op = q('.op').value; let n, d;
      if (op === '+') { n = n1 * d2 + n2 * d1; d = d1 * d2; }
      else if (op === '-') { n = n1 * d2 - n2 * d1; d = d1 * d2; }
      else if (op === '×') { n = n1 * n2; d = d1 * d2; }
      else { n = n1 * d2; d = d1 * n2; }
      if (!d) { q('.r').textContent = 'Undefined'; return; }
      [n, d] = sim(n, d); q('.r').textContent = d === 1 ? n : `${n} / ${d}   (${(n / d).toFixed(4)})`;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});
T({
  id: 'prime-checker', cat: 'calculators', popular: 82, isNew: true,
  name: 'Prime Number Checker', desc: 'Is it prime? Also lists factors and the next prime.',
  kw: 'prime number checker factors',
  render(root) {
    root.innerHTML = `<div class="field"><label>Number</label><input type="number" class="n" value="97" min="1"></div>
      <div class="msg info r" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s);
    const factors = n => { const f = []; for (let i = 1; i * i <= n; i++) if (n % i === 0) { f.push(i); if (i * i !== n) f.push(n / i); } return f.sort((a, b) => a - b); };
    const isP = n => n > 1 && factors(n).length === 2;
    const next = n => { let x = Math.max(2, Math.floor(n) + 1); while (!isP(x)) x++; return x; };
    const go = () => {
      const n = Math.floor(+q('.n').value); if (n < 1) { q('.r').textContent = 'Enter a positive integer.'; return; }
      const f = factors(n);
      q('.r').innerHTML = n === 1 ? '1 is not prime.' : isP(n) ? `<b class="ok">${n} is prime.</b> Next: ${next(n)}` : `<b>${n} is not prime.</b> Factors: ${f.join(', ')}. Next prime: ${next(n)}`;
    };
    q('.n').oninput = go; go();
  }
});

/* ---- Developer / text / students / utilities ---- */
T({
  id: 'caesar-cipher', cat: 'developer', popular: 63, textIn: true, isNew: true,
  name: 'Caesar Cipher', desc: 'Shift letters by any amount. ROT13 is a shift of 13.',
  kw: 'caesar cipher shift rot13 encode decode',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" style="min-height:120px">Meet me at Gandhi Maidan.</textarea>
      <div class="field"><label>Shift <b class="sv">3</b></label><input type="range" class="sh" min="0" max="25" value="3"></div>
      <div class="actions"><button class="btn primary enc">Encode</button><button class="btn dec">Decode</button></div>
      <textarea class="out-t" readonly style="min-height:120px"></textarea></div>`;
    const q = s => root.querySelector(s); const pre = takeText(); if (pre) q('.in').value = pre;
    const shift = (s, n) => s.replace(/[A-Za-z]/g, c => { const a = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - a + n + 26) % 26 + a); });
    const run = dir => { q('.sv').textContent = q('.sh').value; q('.out-t').value = shift(q('.in').value, dir * +q('.sh').value); };
    q('.enc').onclick = () => run(1); q('.dec').onclick = () => run(-1); q('.sh').oninput = () => run(1); run(1);
  }
});
T({
  id: 'text-to-speech', cat: 'text', popular: 29, textIn: true, isNew: true,
  name: 'Text to Speech', desc: 'Hear text read aloud with your browser’s voices. Nothing is uploaded.',
  kw: 'text to speech tts read aloud voice',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" style="min-height:140px" placeholder="Type something to hear it…">Namaste. This is read on your device.</textarea>
      <div class="controls"><div class="field"><label>Voice</label><select class="v"></select></div>
      <div class="field"><label>Rate <b class="rv">1.0</b></label><input type="range" class="rt" min="0.5" max="1.6" step="0.1" value="1"></div></div>
      <div class="actions"><button class="btn primary play"><i data-lucide="volume-2"></i> Speak</button><button class="btn stop">Stop</button></div>
      <p class="hint">Uses the Speech Synthesis API in this browser. Quality depends on the voices installed on your device.</p></div>`;
    const q = s => root.querySelector(s); const pre = takeText(); if (pre) q('.in').value = pre;
    const fill = () => {
      const vs = speechSynthesis.getVoices();
      q('.v').innerHTML = vs.map((v, i) => `<option value="${i}">${esc(v.name)} (${esc(v.lang)})</option>`).join('') || '<option>Default</option>';
    };
    fill(); speechSynthesis.onvoiceschanged = fill;
    q('.rt').oninput = () => q('.rv').textContent = q('.rt').value;
    q('.play').onclick = () => {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(q('.in').value);
      const vs = speechSynthesis.getVoices(); if (vs[+q('.v').value]) u.voice = vs[+q('.v').value];
      u.rate = +q('.rt').value; speechSynthesis.speak(u);
    };
    q('.stop').onclick = () => speechSynthesis.cancel();
  }
});
T({
  id: 'roman-numerals', cat: 'text', popular: 71, textIn: true, isNew: true,
  name: 'Roman Numerals', desc: 'Arabic ⇄ Roman, 1 to 3999.',
  kw: 'roman numerals convert MCM',
  render(root) {
    const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    const toR = n => { let s = ''; for (const [v, r] of map) while (n >= v) { s += r; n -= v; } return s; };
    const fromR = s => { s = s.toUpperCase(); let n = 0, i = 0; for (const [v, r] of map) while (s.startsWith(r, i)) { n += v; i += r.length; } if (i !== s.length) throw new Error('Not a valid Roman numeral.'); return n; };
    ioTool(root, {
      placeholder: '2026 or MMXXVI',
      buttons: [
        ['To Roman', s => { const n = parseInt(s, 10); if (!(n >= 1 && n <= 3999)) throw new Error('Enter a number from 1 to 3999.'); return toR(n); }, true],
        ['To number', s => String(fromR(s.trim()))],
      ]
    });
  }
});
T({
  id: 'flashcards', cat: 'students', popular: 15.5, isNew: true,
  name: 'Flashcards', desc: 'Paste question | answer lines and flip through a deck.',
  kw: 'flashcards revise spaced study cards',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="field"><label>Deck (one card per line: question | answer)</label>
      <textarea class="src mono" style="min-height:110px">HCF of 12 and 18 | 6
Capital of Bihar | Patna
2^10 | 1024</textarea></div>
      <div class="actions"><button class="btn primary load">Study</button></div>
      <div class="study" hidden>
        <div class="stat big cardf" style="min-height:140px;cursor:pointer;user-select:none"><span class="side">Question</span><b class="tx"></b></div>
        <div class="actions"><button class="btn prev">← Prev</button><button class="btn flip">Flip</button><button class="btn next">Next →</button>
        <span class="result-line pos"></span></div>
      </div></div>`;
    const q = s => root.querySelector(s); let cards = [], i = 0, front = true;
    const show = () => { const c = cards[i]; if (!c) return; front = true; q('.side').textContent = 'Question'; q('.tx').textContent = c[0]; q('.pos').textContent = `${i + 1} / ${cards.length}`; };
    q('.load').onclick = () => {
      cards = q('.src').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0] && p[1]);
      if (!cards.length) { toast('Need lines like “question | answer”'); return; }
      i = 0; q('.study').hidden = false; show();
    };
    q('.flip').onclick = q('.cardf').onclick = () => { const c = cards[i]; if (!c) return; front = !front; q('.side').textContent = front ? 'Question' : 'Answer'; q('.tx').textContent = front ? c[0] : c[1]; };
    q('.next').onclick = () => { i = (i + 1) % cards.length; show(); };
    q('.prev').onclick = () => { i = (i - 1 + cards.length) % cards.length; show(); };
  }
});
T({
  id: 'password-strength', cat: 'utilities', popular: 14.8, isNew: true,
  name: 'Password Strength Checker', desc: 'Entropy, length and common-pattern checks. The password never leaves this tab.',
  kw: 'password strength checker entropy secure',
  render(root) {
    root.innerHTML = `<div class="stack"><input type="text" class="pw mono" placeholder="Type a password…" style="height:52px;font-size:18px">
      <div class="meter"><i class="mt"></i></div>
      <div class="stats st"></div><ul class="tips" style="color:var(--muted);font-size:14px"></ul></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const p = q('.pw').value, len = p.length;
      const sets = [/[a-z]/.test(p), /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
      const pool = ( /[a-z]/.test(p) ? 26 : 0) + (/[A-Z]/.test(p) ? 26 : 0) + (/\d/.test(p) ? 10 : 0) + (/[^A-Za-z0-9]/.test(p) ? 32 : 0);
      const bits = Math.round(len * Math.log2(pool || 1));
      const common = /^(password|123456|qwerty|admin|letmein|iloveyou)$/i.test(p);
      const score = common ? 0 : bits < 28 ? 1 : bits < 44 ? 2 : bits < 70 ? 3 : 4;
      const labels = ['Very weak', 'Weak', 'Okay', 'Strong', 'Excellent'], colors = ['var(--bad)', 'var(--bad)', 'var(--warn)', 'var(--good)', 'var(--good)'];
      q('.mt').style.width = [8, 25, 50, 75, 100][score] + '%'; q('.mt').style.background = colors[score];
      q('.st').innerHTML = `<div class="stat"><span>Strength</span><b>${labels[score]}</b></div><div class="stat"><span>Length</span><b>${len}</b></div><div class="stat"><span>Entropy</span><b>${bits} bits</b></div><div class="stat"><span>Char sets</span><b>${sets}/4</b></div>`;
      const tips = [];
      if (len < 12) tips.push('Use at least 12 characters — longer beats complexity.');
      if (sets < 3) tips.push('Mix lower, UPPER, digits and a symbol.');
      if (common) tips.push('This is a well-known password. Don’t use it anywhere.');
      if (/(.)\1{2,}/.test(p)) tips.push('Avoid repeated characters (aaa, 111).');
      if (/012|123|234|345|abc|qwerty/i.test(p)) tips.push('Avoid sequences like 123 or qwerty.');
      q('.tips').innerHTML = tips.map(t => `<li>${t}</li>`).join('') || '<li>Looks reasonable. A password manager is still the safest option.</li>';
    };
    q('.pw').oninput = go; go();
  }
});
