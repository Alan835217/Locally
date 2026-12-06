/* ================= IMAGE TOOLS ================= */

function drawToCanvas(img, w, h, { bg = null, type } = {}) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  if (bg || type === 'image/jpeg') { ctx.fillStyle = bg || '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* Find the best quality that keeps the file under target bytes; downscale if needed */
async function compressToTarget(img, type, target, minBytes = 0) {
  let scale = 1, last = null;
  for (let pass = 0; pass < 8; pass++) {
    const c = drawToCanvas(img, img.naturalWidth * scale, img.naturalHeight * scale, { type });
    const floor = pass < 6 ? 0.4 : 0.05; // prefer a smaller picture over a blotchy one
    let lo = floor, hi = 1, found = null;
    for (let i = 0; i < 8; i++) {
      const q = (lo + hi) / 2, b = await canvasBlob(c, type, q);
      if (b.size <= target) { found = { blob: b, q, w: c.width, h: c.height }; lo = q; } else hi = q;
    }
    if (!found) { const b1 = await canvasBlob(c, type, 1); if (b1.size <= target) found = { blob: b1, q: 1, w: c.width, h: c.height }; }
    if (found) return found;
    const b = await canvasBlob(c, type, floor);
    last = { blob: b, q: floor, w: c.width, h: c.height };
    scale *= clamp(Math.sqrt(target / b.size) * 0.92, 0.3, 0.95);
  }
  return last;
}

T({
  id: 'image-compressor', cat: 'images', popular: 1, accepts: 'image/*',
  name: 'Image Compressor', desc: 'Shrink photos to a target size like “under 100 KB”, or pick a quality with a live before/after.',
  kw: 'compress reduce kb size shrink photo jpg jpeg webp optimize under 50kb 100kb 200kb',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP, AVIF',
      async onFile(file, body) {
        const img = await loadImage(file);
        const defKB = Math.max(10, Math.min(100, Math.round(file.size / 1024 / 2)));
        body.innerHTML = `
        <div class="controls">
          <div class="field"><label>Mode</label><div class="seg mode"><button data-v="target" class="on">Target size</button><button data-v="quality">Quality</button></div></div>
          <div class="field m-target"><label>Maximum size</label><div class="inline"><input type="number" class="kb" value="${defKB}" min="2"><span>KB</span></div></div>
          <div class="field m-quality" hidden><label>Quality <b class="qv">75</b>%</label><input type="range" class="q" min="5" max="100" value="75"></div>
          <div class="field"><label>Output format</label><select class="fmt"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></div>
        </div>
        <div class="chips m-target">${[20, 50, 100, 200, 500].map(k => `<button class="chip" data-kb="${k}">Under ${k} KB</button>`).join('')}</div>
        <div class="compare">
          <figure><div><img class="a" alt="Original"></div><figcaption>Original · <b>${fmtBytes(file.size)}</b> · ${img.naturalWidth}×${img.naturalHeight}</figcaption></figure>
          <figure><div><img class="b" alt="Compressed"></div><figcaption class="bcap"><span class="spin"></span> Compressing…</figcaption></figure>
        </div>
        <div class="actions"><button class="btn primary dl" disabled><i data-lucide="download"></i> Download</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        q('.a').src = img.src;
        let out = null, run = 0;
        const getMode = seg(q('.mode'), m => { $$('.m-target', body).forEach(e => e.hidden = m !== 'target'); q('.m-quality').hidden = m !== 'quality'; go(); });
        const go = debounce(async () => {
          const id = ++run, type = q('.fmt').value;
          q('.bcap').innerHTML = '<span class="spin"></span> Compressing…'; q('.dl').disabled = true;
          let r;
          if (getMode() === 'target') r = await compressToTarget(img, type, Math.max(1, +q('.kb').value || 100) * 1024);
          else { const c = drawToCanvas(img, img.naturalWidth, img.naturalHeight, { type }); const qq = q('.q').value / 100; r = { blob: await canvasBlob(c, type, qq), q: qq, w: c.width, h: c.height }; }
          if (id !== run) return;
          out = r;
          q('.b').src = URL.createObjectURL(r.blob);
          const saved = Math.round((1 - r.blob.size / file.size) * 100);
          q('.bcap').innerHTML = `Compressed · <b>${fmtBytes(r.blob.size)}</b> · ${r.w}×${r.h}`;
          const tgt = (+q('.kb').value || 0) * 1024;
          q('.res').innerHTML = (saved > 0 ? `<b class="ok">${saved}% smaller</b>` : `<b>${Math.abs(saved)}% larger</b> (original was already small)`) + ` · quality ${Math.round(r.q * 100)}%` +
            (getMode() === 'target' && r.blob.size > tgt ? ' · <span class="err">couldn’t reach target</span>' : '');
          q('.dl').disabled = false;
        }, 250);
        q('.kb').oninput = go; q('.fmt').onchange = go;
        q('.q').oninput = () => { q('.qv').textContent = q('.q').value; go(); };
        $$('[data-kb]', body).forEach(b => b.onclick = () => { q('.kb').value = b.dataset.kb; go(); });
        q('.dl').onclick = () => out && download(out.blob, `${baseName(file.name)}-compressed.${EXT[q('.fmt').value]}`);
        go();
      }
    });
  }
});

T({
  id: 'exam-photo-resizer', cat: 'images', popular: 3, accepts: 'image/*', isNew: true,
  name: 'Exam Photo & Signature Resizer', desc: 'Hit the exact pixel size and KB range that a job or exam form asks for.',
  kw: 'exam form photo signature passport upload pixel kb government job application resize',
  render(root) {
    const presets = [
      ['Photo · 200×230 px · 20–50 KB', 200, 230, 20, 50],
      ['Signature · 140×60 px · 10–20 KB', 140, 60, 10, 20],
      ['Passport 3.5×4.5 cm · 413×531 px · ≤100 KB', 413, 531, 10, 100],
      ['Square photo · 300×300 px · ≤50 KB', 300, 300, 5, 50],
      ['Thumb impression · 240×240 px · 20–50 KB', 240, 240, 20, 50],
    ];
    singleFile(root, {
      accept: 'image/*', hint: 'Photo or scanned signature',
      async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `
        <div class="field"><label>Common sizes</label><div class="chips">${presets.map((p, i) => `<button class="chip${i ? '' : ' on'}" data-p="${i}">${p[0]}</button>`).join('')}</div></div>
        <div class="controls">
          <div class="field"><label>Width × height (px)</label><div class="inline"><input type="number" class="w" value="200"><span>×</span><input type="number" class="h" value="230"></div></div>
          <div class="field"><label>File size range (KB)</label><div class="inline"><input type="number" class="mn" value="20"><span>to</span><input type="number" class="mx" value="50"></div></div>
          <div class="field"><label>Fit</label><div class="seg fit"><button data-v="cover" class="on">Crop to fill</button><button data-v="contain">Fit + white</button></div></div>
        </div>
        <div class="two">
          <figure class="preview"><div><canvas class="pv"></canvas></div><figcaption class="cap">…</figcaption></figure>
          <div class="stack"><div class="stats"><div class="stat"><span>Dimensions</span><b class="sd">–</b></div><div class="stat"><span>File size</span><b class="ss">–</b></div></div>
          <div class="msg verdict info">Working…</div>
          <div class="actions"><button class="btn primary dl" disabled><i data-lucide="download"></i> Download JPG</button></div></div>
        </div>`;
        const q = s => body.querySelector(s);
        let out = null, run = 0;
        const getFit = seg(q('.fit'), () => go());
        $$('[data-p]', body).forEach(b => b.onclick = () => {
          $$('[data-p]', body).forEach(x => x.classList.toggle('on', x === b));
          const p = presets[b.dataset.p]; q('.w').value = p[1]; q('.h').value = p[2]; q('.mn').value = p[3]; q('.mx').value = p[4]; go();
        });
        const go = debounce(async () => {
          const id = ++run, W = clamp(+q('.w').value || 200, 10, 6000), H = clamp(+q('.h').value || 230, 10, 6000);
          const mn = (+q('.mn').value || 0) * 1024, mx = Math.max(2, +q('.mx').value || 50) * 1024;
          const c = makeCanvas(W, H), ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
          const iw = img.naturalWidth, ih = img.naturalHeight;
          const s = getFit() === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
          ctx.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
          let lo = 0.05, hi = 1, best = null;
          for (let i = 0; i < 9; i++) { const qq = (lo + hi) / 2, b = await canvasBlob(c, 'image/jpeg', qq); if (b.size <= mx) { best = b; lo = qq; } else hi = qq; }
          if (!best) { const b1 = await canvasBlob(c, 'image/jpeg', 1); if (b1.size <= mx) best = b1; }
          if (!best) best = await canvasBlob(c, 'image/jpeg', 0.05);
          if (id !== run) return;
          out = best;
          const pv = q('.pv'); pv.width = W; pv.height = H; pv.getContext('2d').drawImage(c, 0, 0);
          q('.cap').innerHTML = `Preview at actual size · <b>${W}×${H}</b>`;
          q('.sd').textContent = `${W}×${H}`; q('.ss').textContent = fmtBytes(best.size);
          const v = q('.verdict');
          if (best.size > mx) { v.className = 'msg verdict bad'; v.textContent = 'Couldn’t get under the maximum at this pixel size. Try a smaller size.'; }
          else if (best.size < mn) { v.className = 'msg verdict bad'; v.textContent = `At best quality the photo is ${fmtBytes(best.size)}, under the minimum. Try a larger pixel size or a more detailed photo.`; }
          else { v.className = 'msg verdict good'; v.textContent = '✓ Ready to upload: exact size, file size inside the range.'; }
          q('.dl').disabled = false;
        }, 200);
        ['.w', '.h', '.mn', '.mx'].forEach(s => q(s).oninput = go);
        q('.dl').onclick = () => out && download(out, `${baseName(file.name)}-${q('.w').value}x${q('.h').value}.jpg`);
        go();
      }
    });
  }
});

T({
  id: 'image-resizer', cat: 'images', popular: 6, accepts: 'image/*',
  name: 'Image Resizer', desc: 'Resize by pixels or percent with an aspect lock.',
  kw: 'resize scale dimensions width height pixels percent smaller bigger',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const img = await loadImage(file), iw = img.naturalWidth, ih = img.naturalHeight;
        body.innerHTML = `
        <div class="controls">
          <div class="field"><label>Width (px)</label><input type="number" class="w" value="${iw}"></div>
          <div class="field"><label>Height (px)</label><input type="number" class="h" value="${ih}"></div>
          <div class="field"><label>Format</label><select class="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>
          <label class="check"><input type="checkbox" class="lock" checked> Keep aspect ratio</label>
        </div>
        <div class="chips">${[25, 50, 75, 150, 200].map(p => `<button class="chip" data-pc="${p}">${p}%</button>`).join('')}</div>
        <figure class="preview"><div><img class="pv" alt="Preview"></div><figcaption class="cap">Original ${iw}×${ih}</figcaption></figure>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        if (file.type === 'image/png') q('.fmt').value = 'image/png'; else if (file.type === 'image/webp') q('.fmt').value = 'image/webp';
        q('.pv').src = img.src;
        let out;
        const go = debounce(async () => {
          const w = clamp(+q('.w').value || 1, 1, 12000), h = clamp(+q('.h').value || 1, 1, 12000), type = q('.fmt').value;
          const c = drawToCanvas(img, w, h, { type });
          out = await canvasBlob(c, type, 0.92);
          q('.pv').src = URL.createObjectURL(out);
          q('.cap').innerHTML = `New size <b>${c.width}×${c.height}</b> · was ${iw}×${ih}`;
          q('.res').innerHTML = `<b>${fmtBytes(out.size)}</b> (original ${fmtBytes(file.size)})`;
        }, 250);
        q('.w').oninput = () => { if (q('.lock').checked) q('.h').value = Math.round(q('.w').value * ih / iw); go(); };
        q('.h').oninput = () => { if (q('.lock').checked) q('.w').value = Math.round(q('.h').value * iw / ih); go(); };
        q('.fmt').onchange = go;
        $$('[data-pc]', body).forEach(b => b.onclick = () => { q('.w').value = Math.round(iw * b.dataset.pc / 100); q('.h').value = Math.round(ih * b.dataset.pc / 100); go(); });
        q('.dl').onclick = () => out && download(out, `${baseName(file.name)}-${q('.w').value}x${q('.h').value}.${EXT[q('.fmt').value]}`);
        go();
      }
    });
  }
});

T({
  id: 'image-converter', cat: 'images', popular: 9, accepts: 'image/*',
  name: 'Image Converter', desc: 'Convert between PNG, JPG and WebP, many files at once.',
  kw: 'convert png to jpg jpg to png webp to jpg heic avif bmp gif format change',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="controls"><div class="field"><label>Convert to</label><div class="seg fmt"><button data-v="image/jpeg" class="on">JPG</button><button data-v="image/png">PNG</button><button data-v="image/webp">WebP</button></div></div>
      <div class="field qf"><label>Quality <b class="qv">90</b>%</label><input type="range" class="q" min="10" max="100" value="90"></div></div>
      <div class="slot"></div><div class="list"></div>
      <div class="actions all" hidden><button class="btn primary dla"><i data-lucide="download"></i> Download all</button><button class="btn ghost clr">Clear</button></div></div>`;
    const q = s => root.querySelector(s);
    const items = [];
    const getFmt = seg(q('.fmt'), v => { q('.qf').hidden = v === 'image/png'; reconvert(); });
    q('.q').oninput = () => { q('.qv').textContent = q('.q').value; };
    q('.q').onchange = reconvert;
    async function convert(it) {
      const type = getFmt();
      it.row.querySelector('small').innerHTML = '<span class="spin"></span> converting…';
      try {
        const img = it.img || (it.img = await loadImage(it.file));
        const c = drawToCanvas(img, img.naturalWidth, img.naturalHeight, { type });
        it.blob = await canvasBlob(c, type, q('.q').value / 100);
        it.name = `${baseName(it.file.name)}.${EXT[type]}`;
        it.row.querySelector('.thumb').src = img.src;
        it.row.querySelector('b').textContent = it.name;
        it.row.querySelector('small').textContent = `${fmtBytes(it.file.size)} → ${fmtBytes(it.blob.size)} · ${img.naturalWidth}×${img.naturalHeight}`;
        it.row.querySelector('button').disabled = false;
      } catch (e) { it.row.querySelector('small').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    }
    function reconvert() { items.forEach(convert); }
    q('.slot').append(dropzone({
      accept: 'image/*', multiple: true, hint: 'Add as many as you like',
      onFiles(files) {
        files.forEach(f => {
          const row = el('div', 'lrow', `<img class="thumb" alt=""><div class="ln"><b>${esc(f.name)}</b><small></small></div><button class="btn sm" disabled><i data-lucide="download"></i></button>`);
          const it = { file: f, row };
          row.querySelector('button').onclick = () => download(it.blob, it.name);
          items.push(it); q('.list').append(row); convert(it);
        });
        q('.all').hidden = false;
      }
    }));
    q('.dla').onclick = async () => { for (const it of items) if (it.blob) { download(it.blob, it.name); await new Promise(r => setTimeout(r, 350)); } };
    q('.clr').onclick = () => { items.length = 0; q('.list').innerHTML = ''; q('.all').hidden = true; };
  }
});

T({
  id: 'photo-adjust', cat: 'images', popular: 14, accepts: 'image/*',
  name: 'Photo Filters & Adjust', desc: 'Brightness, contrast, saturation, black & white, sepia, blur and more.',
  kw: 'brightness contrast saturation grayscale black white sepia invert blur hue filter edit',
  render(root) {
    const S = [['brightness', 'Brightness', 0, 200, 100, '%'], ['contrast', 'Contrast', 0, 200, 100, '%'], ['saturate', 'Saturation', 0, 300, 100, '%'], ['hue-rotate', 'Hue', -180, 180, 0, 'deg'], ['grayscale', 'Black & white', 0, 100, 0, '%'], ['sepia', 'Sepia', 0, 100, 0, '%'], ['invert', 'Invert', 0, 100, 0, '%'], ['blur', 'Blur', 0, 20, 0, 'px']];
    const P = { Original: {}, 'B&W': { grayscale: 100, contrast: 115 }, Sepia: { sepia: 85, contrast: 105 }, Vivid: { saturate: 160, contrast: 115 }, Fade: { contrast: 80, brightness: 110, saturate: 70 }, Noir: { grayscale: 100, contrast: 160, brightness: 90 }, Invert: { invert: 100 } };
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="chips">${Object.keys(P).map(k => `<button class="chip" data-pr="${k}">${k}</button>`).join('')}</div>
        <div class="two"><figure class="preview"><div><img class="pv" alt="Preview"></div><figcaption>Live preview</figcaption></figure>
        <div class="stack">${S.map(s => `<div class="field"><label>${s[1]} <b data-v="${s[0]}">${s[4]}${s[5] === 'deg' ? '°' : s[5]}</b></label><input type="range" data-s="${s[0]}" min="${s[2]}" max="${s[3]}" value="${s[4]}"></div>`).join('')}
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download</button></div></div></div>`;
        const q = s => body.querySelector(s);
        q('.pv').src = img.src;
        const filter = () => S.map(s => `${s[0]}(${q(`[data-s="${s[0]}"]`).value}${s[5]})`).join(' ');
        const upd = () => { S.forEach(s => q(`[data-v="${s[0]}"]`).textContent = q(`[data-s="${s[0]}"]`).value + (s[5] === 'deg' ? '°' : s[5])); q('.pv').style.filter = filter(); };
        $$('[data-s]', body).forEach(r => r.oninput = upd);
        $$('[data-pr]', body).forEach(b => b.onclick = () => { S.forEach(s => q(`[data-s="${s[0]}"]`).value = P[b.dataset.pr][s[0]] ?? s[4]); upd(); });
        q('.dl').onclick = async () => {
          const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const c = makeCanvas(img.naturalWidth, img.naturalHeight), ctx = c.getContext('2d');
          if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
          if (!('filter' in ctx)) { toast('Your browser can’t export filters. Try Chrome or Firefox.'); return; }
          ctx.filter = filter(); ctx.drawImage(img, 0, 0);
          download(await canvasBlob(c, type, 0.93), `${baseName(file.name)}-edited.${EXT[type]}`);
        };
        upd();
      }
    });
  }
});

T({
  id: 'image-rotate', cat: 'images', popular: 20, accepts: 'image/*',
  name: 'Rotate & Flip Image', desc: 'Turn sideways photos upright or mirror them.',
  kw: 'rotate flip mirror turn 90 degrees sideways upside down',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="actions"><button class="btn" data-a="l"><i data-lucide="rotate-ccw"></i> Left</button><button class="btn" data-a="r"><i data-lucide="rotate-cw"></i> Right</button><button class="btn" data-a="h"><i data-lucide="flip-horizontal"></i> Flip H</button><button class="btn" data-a="v"><i data-lucide="flip-vertical"></i> Flip V</button><button class="btn ghost" data-a="0">Reset</button></div>
        <figure class="preview"><div><canvas class="pv"></canvas></div><figcaption class="cap"></figcaption></figure>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download</button></div>`;
        const q = s => body.querySelector(s);
        let rot = 0, fh = 1, fv = 1;
        const paint = (c) => {
          const sw = rot % 180 ? img.naturalHeight : img.naturalWidth, sh = rot % 180 ? img.naturalWidth : img.naturalHeight;
          c.width = sw; c.height = sh; const ctx = c.getContext('2d');
          ctx.translate(sw / 2, sh / 2); ctx.rotate(rot * Math.PI / 180); ctx.scale(fh, fv);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
          q('.cap').innerHTML = `<b>${sw}×${sh}</b> · rotated ${rot}°${fh < 0 ? ' · flipped H' : ''}${fv < 0 ? ' · flipped V' : ''}`;
        };
        $$('[data-a]', body).forEach(b => b.onclick = () => {
          const a = b.dataset.a;
          if (a === 'l') rot = (rot + 270) % 360; if (a === 'r') rot = (rot + 90) % 360;
          if (a === 'h') fh *= -1; if (a === 'v') fv *= -1; if (a === '0') { rot = 0; fh = fv = 1; }
          paint(q('.pv'));
        });
        q('.dl').onclick = async () => { const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'; download(await canvasBlob(q('.pv'), type, 0.93), `${baseName(file.name)}-rotated.${EXT[type]}`); };
        paint(q('.pv'));
      }
    });
  }
});

T({
  id: 'circle-crop', cat: 'images', popular: 22, accepts: 'image/*',
  name: 'Circle Crop', desc: 'Make a round profile picture with a transparent background.',
  kw: 'circle round profile picture dp avatar crop transparent png',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'Portrait or selfie',
      async onFile(file, body) {
        const img = await loadImage(file), V = 320;
        body.innerHTML = `<div class="two"><div class="preview" style="align-items:center;padding:16px"><canvas class="pv" width="${V}" height="${V}" style="cursor:grab;touch-action:none;border-radius:50%"></canvas><small style="color:var(--muted);margin-top:8px">Drag to reposition</small></div>
        <div class="stack"><div class="field"><label>Zoom <b class="zv">100%</b></label><input type="range" class="z" min="100" max="400" value="100"></div>
        <div class="controls"><div class="field"><label>Border</label><div class="inline"><input type="number" class="bw" value="0" min="0" max="60"><span>px</span><input type="color" class="bc" value="#ff5a1f"></div></div>
        <div class="field"><label>Output size</label><select class="sz"><option>256</option><option selected>512</option><option>1024</option></select></div></div>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download PNG</button></div></div></div>`;
        const q = s => body.querySelector(s);
        let ox = 0, oy = 0;
        const draw = (c, size) => {
          const ctx = c.getContext('2d'), z = q('.z').value / 100, k = size / V, bw = (+q('.bw').value || 0) * k;
          ctx.clearRect(0, 0, size, size); ctx.save();
          ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - bw, 0, Math.PI * 2); ctx.clip();
          const s = size / Math.min(img.naturalWidth, img.naturalHeight) * z;
          ctx.drawImage(img, size / 2 - img.naturalWidth * s / 2 + ox * k, size / 2 - img.naturalHeight * s / 2 + oy * k, img.naturalWidth * s, img.naturalHeight * s);
          ctx.restore();
          if (bw > 0) { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - bw / 2, 0, Math.PI * 2); ctx.lineWidth = bw; ctx.strokeStyle = q('.bc').value; ctx.stroke(); }
        };
        const upd = () => { q('.zv').textContent = q('.z').value + '%'; draw(q('.pv'), V); };
        const pv = q('.pv'); let drag = null;
        pv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, ox, oy }; pv.setPointerCapture(e.pointerId); pv.style.cursor = 'grabbing'; };
        pv.onpointermove = e => { if (!drag) return; const r = V / pv.getBoundingClientRect().width; ox = drag.ox + (e.clientX - drag.x) * r; oy = drag.oy + (e.clientY - drag.y) * r; upd(); };
        pv.onpointerup = () => { drag = null; pv.style.cursor = 'grab'; };
        ['.z', '.bw', '.bc'].forEach(s => q(s).oninput = upd);
        q('.dl').onclick = async () => { const n = +q('.sz').value, c = makeCanvas(n, n); draw(c, n); download(await canvasBlob(c, 'image/png'), `${baseName(file.name)}-circle.png`); };
        upd();
      }
    });
  }
});

T({
  id: 'remove-metadata', cat: 'images', popular: 18, accepts: 'image/jpeg,image/png,image/webp',
  name: 'Remove Photo Metadata', desc: 'Strip hidden EXIF data like GPS location, camera and date before you share.',
  kw: 'exif metadata gps location privacy strip remove clean camera info',
  render(root) {
    singleFile(root, {
      accept: 'image/jpeg,image/png,image/webp', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const buf = new Uint8Array(await readBuf(file.slice(0, 256 * 1024)));
        const has = (str) => { const s = [...str].map(c => c.charCodeAt(0)); outer: for (let i = 0; i < buf.length - s.length; i++) { for (let j = 0; j < s.length; j++) if (buf[i + j] !== s[j]) continue outer; return true; } return false; };
        const exif = has('Exif'), xmp = has('http://ns.adobe.com/xap'), gps = exif && (has('GPS') || buf.some((b, i) => b === 0x88 && buf[i + 1] === 0x25));
        const img = await loadImage(file);
        body.innerHTML = `<div class="stats"><div class="stat"><span>EXIF block</span><b class="${exif ? 'err' : 'ok'}">${exif ? 'Found' : 'None'}</b></div><div class="stat"><span>XMP data</span><b class="${xmp ? 'err' : 'ok'}">${xmp ? 'Found' : 'None'}</b></div><div class="stat"><span>GPS hints</span><b class="${gps ? 'err' : 'ok'}">${gps ? 'Possible' : 'None'}</b></div></div>
        <div class="msg info">Cleaning re-draws the pixels into a fresh file, so camera model, date, GPS location and editing history are all left behind. The photo keeps its correct orientation.</div>
        <div class="actions"><button class="btn primary dl"><i data-lucide="shield-check"></i> Download clean copy</button><span class="result-line res"></span></div>`;
        body.querySelector('.dl').onclick = async () => {
          const type = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
          const b = await canvasBlob(drawToCanvas(img, img.naturalWidth, img.naturalHeight, { type }), type, 0.95);
          body.querySelector('.res').innerHTML = `<b class="ok">✓ Clean</b> · ${fmtBytes(b.size)}`;
          download(b, `${baseName(file.name)}-clean.${EXT[type]}`);
        };
      }
    });
  }
});

T({
  id: 'image-to-base64', cat: 'images', popular: 30, accepts: 'image/*',
  name: 'Image to Base64', desc: 'Get a data URL, an <img> tag or a CSS background for any image.',
  kw: 'base64 data uri url embed inline css html image encode',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'Small images work best',
      async onFile(file, body) {
        const data = await readDataURL(file);
        const fmts = { 'Data URL': data, 'HTML <img>': `<img src="${data}" alt="">`, 'CSS background': `background-image: url("${data}");`, 'Base64 only': data.split(',')[1] };
        body.innerHTML = `<div class="actions"><div class="seg f">${Object.keys(fmts).map((k, i) => `<button data-v="${esc(k)}" class="${i ? '' : 'on'}">${esc(k)}</button>`).join('')}</div><span class="result-line">${fmtBytes(data.length)} of text${data.length > 1e6 ? ' · <span class="err">large: consider a normal file instead</span>' : ''}</span></div>
        <textarea class="mono out-t" readonly></textarea><div class="actions cb"></div>`;
        const ta = body.querySelector('.out-t');
        const get = seg(body.querySelector('.f'), v => ta.value = fmts[v]);
        ta.value = fmts[get()];
        body.querySelector('.cb').append(copyBtn(() => ta.value));
      }
    });
  }
});
