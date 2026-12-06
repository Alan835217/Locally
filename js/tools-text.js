/* ================= TEXT TOOLS ================= */
const STOP = new Set('a an and are as at be but by for from has have he her his i in is it its of on or our she that the their them they this to was we were will with you your not can do if so all my me no up out just than then there what when which who how'.split(' '));

T({
  id: 'word-counter', cat: 'text', popular: 10, textIn: true, accepts: 'text/plain,.txt,.md',
  name: 'Word & Character Counter', desc: 'Words, characters, sentences, reading time and top keywords as you type.',
  kw: 'word count character count letters sentences paragraphs reading time essay limit',
  render(root) {
    root.innerHTML = `<div class="stack"><textarea class="in" placeholder="Start typing or paste your essay, post or statement of purpose…" style="min-height:240px"></textarea>
      <div class="stats">${[['w', 'Words'], ['c', 'Characters'], ['cs', 'Chars (no spaces)'], ['s', 'Sentences'], ['p', 'Paragraphs'], ['r', 'Reading time']].map(([k, l]) => `<div class="stat"><span>${l}</span><b data-k="${k}">0</b></div>`).join('')}</div>
      <div class="field"><label>Top keywords</label><div class="chips kw"><span style="color:var(--muted);font-size:14px">Type something to see keywords</span></div></div>
      <div class="field"><label>Limits</label><div class="chips lim"></div></div></div>`;
    const q = s => root.querySelector(s), t = q('.in');
    const limits = [['Tweet / X post', 280, 'c'], ['Instagram caption', 2200, 'c'], ['Meta description', 160, 'c'], ['SOP · 1000 words', 1000, 'w'], ['Essay · 500 words', 500, 'w']];
    const upd = () => {
      const v = t.value, words = v.match(/[\p{L}\p{N}'’-]+/gu) || [];
      const st = { w: words.length, c: [...v].length, cs: [...v.replace(/\s/g, '')].length, s: (v.match(/[^.!?।\s][^.!?।]*[.!?।]+/g) || []).length || (v.trim() ? 1 : 0), p: v.split(/\n\s*\n/).filter(x => x.trim()).length };
      st.r = st.w ? Math.max(1, Math.round(st.w / 230)) + ' min' : '0 min';
      Object.entries(st).forEach(([k, val]) => q(`[data-k="${k}"]`).textContent = typeof val === 'number' ? val.toLocaleString('en-IN') : val);
      const freq = {}; words.forEach(w => { w = w.toLowerCase(); if (w.length > 2 && !STOP.has(w)) freq[w] = (freq[w] || 0) + 1; });
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (top.length) q('.kw').innerHTML = top.map(([w, n]) => `<span class="chip">${esc(w)} <b style="color:var(--muted)">${n}</b></span>`).join('');
      q('.lim').innerHTML = limits.map(([l, n, k]) => { const used = st[k], over = used > n; return `<span class="chip" style="${over ? 'border-color:var(--bad);color:var(--bad)' : ''}">${l}: ${used}/${n}</span>`; }).join('');
    };
    t.oninput = upd; const pre = takeText(); if (pre) t.value = pre; upd();
  }
});

T({
  id: 'case-converter', cat: 'text', popular: 15, textIn: true,
  name: 'Case Converter', desc: 'UPPER, lower, Title, Sentence, camelCase, snake_case, kebab-case and more.',
  kw: 'case convert uppercase lowercase title sentence camel snake kebab capitalize',
  render(root) {
    const words = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const small = new Set('a an and as at but by for in nor of on or the to up via'.split(' '));
    const C = {
      'UPPER CASE': s => s.toUpperCase(), 'lower case': s => s.toLowerCase(),
      'Title Case': s => s.toLowerCase().replace(/[\p{L}\p{N}']+/gu, (w, i) => i && small.has(w) ? w : w[0].toUpperCase() + w.slice(1)),
      'Sentence case': s => s.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
      'camelCase': s => words(s).map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join(''),
      'PascalCase': s => words(s).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(''),
      'snake_case': s => words(s).map(w => w.toLowerCase()).join('_'),
      'kebab-case': s => words(s).map(w => w.toLowerCase()).join('-'),
      'CONSTANT_CASE': s => words(s).map(w => w.toUpperCase()).join('_'),
      'aLtErNaTiNg': s => [...s].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''),
    };
    root.innerHTML = `<div class="stack"><div class="chips btns">${Object.keys(C).map(k => `<button class="chip" data-c="${k}">${k}</button>`).join('')}</div>
      <textarea class="in" placeholder="Type or paste text, then pick a case">the quick brown fox jumps over the lazy dog</textarea><div class="actions cp"></div></div>`;
    const t = root.querySelector('.in'); const pre = takeText(); if (pre) t.value = pre;
    $$('[data-c]', root).forEach(b => b.onclick = () => { t.value = C[b.dataset.c](t.value); $$('[data-c]', root).forEach(x => x.classList.toggle('on', x === b)); });
    root.querySelector('.cp').append(copyBtn(() => t.value));
  }
});

T({
  id: 'line-tools', cat: 'text', popular: 25, textIn: true,
  name: 'Sort & Clean Lines', desc: 'Remove duplicate lines, sort, reverse, shuffle, trim and number lists.',
  kw: 'remove duplicates dedupe sort lines alphabetical reverse shuffle trim empty lines list number',
  render(root) {
    const L = s => s.split(/\r?\n/), J = a => a.join('\n');
    const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const A = {
      'Remove duplicates': s => J([...new Set(L(s))]),
      'Sort A → Z': s => J(L(s).sort(coll.compare)), 'Sort Z → A': s => J(L(s).sort((a, b) => coll.compare(b, a))),
      'Sort by length': s => J(L(s).sort((a, b) => a.length - b.length)),
      'Reverse order': s => J(L(s).reverse()),
      'Shuffle': s => { const a = L(s); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return J(a); },
      'Trim spaces': s => J(L(s).map(x => x.trim())), 'Remove empty lines': s => J(L(s).filter(x => x.trim())),
      'Number lines': s => J(L(s).map((x, i) => `${i + 1}. ${x}`)), 'Join with commas': s => L(s).filter(x => x.trim()).map(x => x.trim()).join(', '),
    };
    root.innerHTML = `<div class="stack"><div class="chips">${Object.keys(A).map(k => `<button class="chip" data-a="${k}">${k}</button>`).join('')}</div>
      <textarea class="in mono" style="min-height:260px">banana\napple\nCherry\napple\n\n  mango\nbanana\nitem 10\nitem 2</textarea>
      <div class="actions cp"><span class="result-line info"></span></div></div>`;
    const t = root.querySelector('.in'), info = root.querySelector('.info'); const pre = takeText(); if (pre) t.value = pre;
    const count = () => { const l = L(t.value); info.innerHTML = `<b>${l.length}</b> lines · <b>${new Set(l).size}</b> unique`; };
    $$('[data-a]', root).forEach(b => b.onclick = () => { t.value = A[b.dataset.a](t.value); count(); toast(b.dataset.a + ' ✓'); });
    t.oninput = count; root.querySelector('.cp').prepend(copyBtn(() => t.value)); count();
  }
});

T({
  id: 'text-diff', cat: 'text', popular: 27,
  name: 'Text Compare (Diff)', desc: 'See exactly which lines were added, removed or kept between two versions.',
  kw: 'diff compare text difference changes versions two files',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="two"><div class="field"><label>Original</label><textarea class="a mono">Dear Sir,\nI am applying for the post of assistant.\nI have two years of experience.\nThank you.</textarea></div>
      <div class="field"><label>Changed</label><textarea class="b mono">Dear Sir/Madam,\nI am applying for the post of assistant.\nI have three years of experience in Patna.\nThank you.</textarea></div></div>
      <div class="actions"><button class="btn primary go"><i data-lucide="git-compare"></i> Compare</button><label class="check"><input type="checkbox" class="ic"> Ignore case</label><label class="check"><input type="checkbox" class="iw" checked> Ignore extra spaces</label><span class="result-line res"></span></div>
      <div class="out diff" style="padding:6px 0"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const A = q('.a').value.split('\n'), B = q('.b').value.split('\n');
      if (A.length * B.length > 4e6) { q('.res').innerHTML = '<span class="err">Too large to compare here</span>'; return; }
      const norm = s => { if (q('.iw').checked) s = s.trim().replace(/\s+/g, ' '); if (q('.ic').checked) s = s.toLowerCase(); return s; };
      const a = A.map(norm), b = B.map(norm), n = a.length, m = b.length;
      const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      let i = 0, j = 0, html = '', add = 0, del = 0;
      while (i < n || j < m) {
        if (i < n && j < m && a[i] === b[j]) { html += `<div>  ${esc(B[j]) || ' '}</div>`; i++; j++; }
        else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { html += `<div class="add">+ ${esc(B[j]) || ' '}</div>`; j++; add++; }
        else { html += `<div class="del">- ${esc(A[i]) || ' '}</div>`; i++; del++; }
      }
      q('.diff').innerHTML = html;
      q('.res').innerHTML = add + del ? `<b class="ok">+${add}</b> added · <b class="err">−${del}</b> removed` : '<b class="ok">✓ Identical</b>';
    };
    q('.go').onclick = go; q('.ic').onchange = go; q('.iw').onchange = go; go();
  }
});

T({
  id: 'lorem-ipsum', cat: 'text', popular: 40,
  name: 'Lorem Ipsum Generator', desc: 'Placeholder text by paragraphs, sentences or words.',
  kw: 'lorem ipsum placeholder dummy filler text generator',
  render(root) {
    const W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
    const rw = () => W[Math.floor(Math.random() * W.length)];
    const sent = () => { const n = 6 + Math.floor(Math.random() * 10), s = Array.from({ length: n }, rw).join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; };
    const para = () => Array.from({ length: 4 + Math.floor(Math.random() * 4) }, sent).join(' ');
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>Amount</label><input type="number" class="n" value="3" min="1" max="200"></div>
      <div class="field"><label>Unit</label><div class="seg u"><button data-v="p" class="on">Paragraphs</button><button data-v="s">Sentences</button><button data-v="w">Words</button></div></div>
      <label class="check"><input type="checkbox" class="st" checked> Start with “Lorem ipsum…”</label></div>
      <textarea class="out-t" readonly style="min-height:260px"></textarea><div class="actions cp"><button class="btn primary gen"><i data-lucide="refresh-cw"></i> Regenerate</button></div></div>`;
    const q = s => root.querySelector(s);
    const gen = () => {
      const n = clamp(+q('.n').value || 1, 1, 200), u = unit();
      let out = u === 'p' ? Array.from({ length: n }, para).join('\n\n') : u === 's' ? Array.from({ length: n }, sent).join(' ') : Array.from({ length: n }, rw).join(' ');
      if (q('.st').checked) out = 'Lorem ipsum dolor sit amet, ' + out.replace(/^\w/, c => c.toLowerCase());
      q('.out-t').value = out;
    };
    const unit = seg(q('.u'), gen); q('.n').oninput = gen; q('.st').onchange = gen; q('.gen').onclick = gen;
    q('.cp').append(copyBtn(() => q('.out-t').value)); gen();
  }
});
