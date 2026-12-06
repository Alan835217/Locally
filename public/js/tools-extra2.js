/* ================= BATCH 2 · PART 2: images, pdf, money, students, social, time, health, files ================= */

/* ================= IMAGES ================= */

T({
  id: 'image-batch', cat: 'images', popular: 160, isNew: true, accepts: 'image/*',
  name: 'Batch Image Processor', desc: 'Resize, convert and compress many photos at once, then download them as a ZIP.',
  kw: 'batch bulk multiple images convert resize zip folder',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div>
      <div class="controls"><div class="field"><label>Output format</label><select class="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>
        <div class="field"><label>Max width</label><div class="inline"><input type="number" class="mw" value="1280" min="0"><span>px</span></div></div>
        <div class="field"><label>Quality</label><input type="range" class="q" min="30" max="100" value="85"></div></div>
      <div class="actions"><button class="btn primary run" disabled><i data-lucide="package"></i> Process & download ZIP</button><span class="result-line res"></span></div>
      <div class="list" style="margin-top:12px"></div></div>`;
    const q = s => root.querySelector(s);
    const files = [];
    q('.slot').append(dropzone({
      accept: 'image/*', multiple: true, label: 'Drop many photos here or <u>browse</u>', hint: 'Everything stays on your device',
      onFiles(fs) { files.push(...fs); q('.run').disabled = !files.length; q('.res').textContent = `${files.length} file(s) ready`; }
    }));
    q('.run').onclick = async () => {
      const btn = q('.run'); btn.disabled = true;
      const type = q('.fmt').value, mw = +q('.mw').value || 0, quality = +q('.q').value / 100;
      btn.innerHTML = '<span class="spin"></span> Processing…';
      try {
        const JSZip = await jszip();
        const zip = new JSZip();
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const img = await loadImage(f);
          const scale = mw && img.naturalWidth > mw ? mw / img.naturalWidth : 1;
          const c = drawToCanvas(img, img.naturalWidth * scale, img.naturalHeight * scale, { type: 'image/jpeg' });
          const blob = await canvasBlob(c, type, quality);
          zip.file(`${baseName(f.name)}.${EXT[type] || 'jpg'}`, blob);
          btn.innerHTML = `<span class="spin"></span> ${i + 1}/${files.length}…`;
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        offerDownload(q('.res'), { blob, name: 'processed-images.zip' });
        q('.res').innerHTML = `<b class="ok">✓ ${files.length} images processed</b>`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      btn.disabled = false; btn.innerHTML = '<i data-lucide="package"></i> Process & download ZIP';
    };
  }
});

T({
  id: 'collage-maker', cat: 'images', popular: 161, isNew: true, accepts: 'image/*',
  name: 'Photo Collage Maker', desc: 'Combine several photos into one grid image.',
  kw: 'collage grid combine photos montage',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div>
      <div class="controls"><div class="field"><label>Columns</label><div class="inline"><input type="number" class="cols" value="2" min="1" max="6"></div></div>
        <div class="field"><label>Cell size (px)</label><div class="inline"><input type="number" class="cell" value="400" min="80" max="1200" step="20"><span>px</span></div></div>
        <div class="field"><label>Gap</label><div class="inline"><input type="number" class="gap" value="10" min="0" max="60"></div></div>
        <div class="field"><label>Background</label><input type="color" class="bg" value="#ffffff"></div></div>
      <div class="actions"><button class="btn primary run" disabled><i data-lucide="layout-grid"></i> Build collage</button><span class="result-line res"></span></div>
      <figure class="preview" hidden><div><canvas class="pv"></canvas></div></figure></div>`;
    const q = s => root.querySelector(s);
    const files = [];
    q('.slot').append(dropzone({
      accept: 'image/*', multiple: true, label: 'Drop photos here or <u>browse</u>',
      onFiles(fs) { files.push(...fs); q('.run').disabled = files.length < 2; q('.res').textContent = `${files.length} photo(s)`; }
    }));
    q('.run').onclick = async () => {
      try {
        const cols = clamp(+q('.cols').value || 2, 1, 6), cell = clamp(+q('.cell').value || 400, 80, 1200), gap = clamp(+q('.gap').value || 0, 0, 60);
        const rows = Math.ceil(files.length / cols);
        const c = makeCanvas(cols * cell + (cols - 1) * gap, rows * cell + (rows - 1) * gap);
        const ctx = c.getContext('2d');
        ctx.fillStyle = q('.bg').value; ctx.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < files.length; i++) {
          const img = await loadImage(files[i]);
          const col = i % cols, row = Math.floor(i / cols);
          const x = col * (cell + gap), y = row * (cell + gap);
          const sFill = Math.max(cell / img.naturalWidth, cell / img.naturalHeight);
          const w = img.naturalWidth * sFill, h = img.naturalHeight * sFill;
          ctx.save();
          ctx.beginPath(); ctx.rect(x, y, cell, cell); ctx.clip();
          ctx.drawImage(img, x + (cell - w) / 2, y + (cell - h) / 2, w, h);
          ctx.restore();
        }
        const blob = await canvasBlob(c, 'image/png');
        const fig = q('.preview'); fig.hidden = false;
        q('.pv').width = c.width; q('.pv').height = c.height; q('.pv').style.width = '100%'; q('.pv').style.height = 'auto';
        q('.pv').getContext('2d').drawImage(c, 0, 0);
        offerDownload(q('.res'), { blob, name: 'collage.png' });
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

T({
  id: 'add-text-image', cat: 'images', popular: 162, isNew: true, accepts: 'image/*',
  name: 'Add Text to Image', desc: 'Put a caption, watermark or date stamp over a photo.',
  kw: 'add text overlay caption watermark stamp photo',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'JPG, PNG, WebP',
      async onFile(file, body) {
        const img = await loadImage(file);
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Text</label><input type="text" class="txt" value="Made with Locally"></div>
          <div class="field"><label>Size</label><div class="inline"><input type="number" class="fs" value="48" min="8" max="300"><span>px</span></div></div>
          <div class="field"><label>Colour</label><input type="color" class="col" value="#ffffff"></div>
          <div class="field"><label>Position</label><select class="pos"><option value="bottom">Bottom</option><option value="top">Top</option><option value="center">Middle</option><option value="bottom-right">Bottom right</option><option value="bottom-left">Bottom left</option></select></div>
          <div class="field"><label>Background strip</label><select class="bg"><option value="yes">Yes</option><option value="no">No</option></select></div>
        </div>
        <figure class="preview"><div><canvas class="pv"></canvas></div></figure>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download</button></div>`;
        const q = s => body.querySelector(s);
        const paint = () => {
          const c = q('.pv'); c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const fs = +q('.fs').value || 48, text = q('.txt').value;
          if (!text) return;
          ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
          ctx.textBaseline = 'middle';
          const w = ctx.measureText(text).width, pos = q('.pos').value;
          let x = (c.width - w) / 2, y = c.height / 2;
          if (pos === 'top') y = fs; else if (pos === 'bottom') y = c.height - fs * 1.2; else if (pos === 'bottom-right') { x = c.width - w - fs / 2; y = c.height - fs * 1.2; } else if (pos === 'bottom-left') { x = fs / 2; y = c.height - fs * 1.2; }
          if (q('.bg').value === 'yes') { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, y - fs * 0.8, c.width, fs * 1.6); }
          ctx.fillStyle = q('.col').value;
          ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 6;
          ctx.fillText(text, x, y);
        };
        $$('input,select', body).forEach(i => i.oninput = paint);
        q('.pv').style.width = '100%'; q('.pv').style.height = 'auto';
        q('.dl').onclick = async () => { const blob = await canvasBlob(q('.pv'), 'image/jpeg', 0.92); download(blob, `${baseName(file.name)}-text.jpg`); };
        paint();
      }
    });
  }
});

T({
  id: 'image-info', cat: 'images', popular: 163, isNew: true, accepts: 'image/*',
  name: 'Image Info & Print Size', desc: 'Dimensions, aspect ratio, megapixels and the print size at 300 dpi.',
  kw: 'image info dimensions size resolution dpi aspect ratio print',
  render(root) {
    singleFile(root, {
      accept: 'image/*', hint: 'Any image',
      async onFile(file, body) {
        const img = await loadImage(file);
        const w = img.naturalWidth, h = img.naturalHeight;
        const mp = (w * h / 1e6).toFixed(2);
        const g = (a, b) => b ? g(b, a % b) : a;
        const gg = g(w, h);
        const ar = gg ? `${w / gg}:${h / gg}` : '—';
        body.innerHTML = `<figure class="preview"><div><img src="${img.src}" alt=""></div></figure>
          <div class="stats" style="margin-top:14px">
            <div class="stat big"><span>Dimensions</span><b>${w} × ${h}</b></div>
            <div class="stat"><span>File size</span><b>${fmtBytes(file.size)}</b></div>
            <div class="stat"><span>Type</span><b>${esc(file.type || 'unknown')}</b></div>
            <div class="stat"><span>Aspect ratio</span><b>${ar}</b></div>
            <div class="stat"><span>Megapixels</span><b>${mp} MP</b></div>
            <div class="stat"><span>Print at 300 dpi</span><b>${(w / 300).toFixed(1)}″ × ${(h / 300).toFixed(1)}″</b></div>
            <div class="stat"><span>Print at 96 dpi</span><b>${(w / 96).toFixed(1)}″ × ${(h / 96).toFixed(1)}″</b></div>
            <div class="stat"><span>Orientation</span><b>${w > h ? 'Landscape' : w < h ? 'Portrait' : 'Square'}</b></div>
          </div>`;
      }
    });
  }
});

T({
  id: 'svg-to-png', cat: 'images', popular: 164, isNew: true, accepts: '.svg,image/svg+xml',
  name: 'SVG to PNG', desc: 'Render an SVG file to a PNG at the size you need.',
  kw: 'svg png convert rasterise render',
  render(root) {
    singleFile(root, {
      accept: '.svg,image/svg+xml', hint: 'SVG file',
      async onFile(file, body) {
        const text = await file.text();
        const blobUrl = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
        const img = await loadImage(blobUrl);
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Width (px)</label><div class="inline"><input type="number" class="w" value="${img.naturalWidth || 512}" min="16" max="8000"></div></div>
          <div class="field"><label>Background</label><select class="bg"><option value="transparent">Transparent</option><option value="white">White</option></select></div>
        </div>
        <figure class="preview"><div><canvas class="pv"></canvas></div><figcaption>${img.naturalWidth} × ${img.naturalHeight}</figcaption></figure>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download PNG</button></div>`;
        const q = s => body.querySelector(s);
        const paint = () => {
          const w = clamp(+q('.w').value || 512, 16, 8000);
          const ratio = (img.naturalHeight || 512) / (img.naturalWidth || 512);
          const c = q('.pv'); c.width = w; c.height = Math.round(w * ratio);
          const ctx = c.getContext('2d');
          if (q('.bg').value === 'white') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
          ctx.drawImage(img, 0, 0, c.width, c.height);
          c.style.width = '100%'; c.style.height = 'auto';
        };
        q('.w').oninput = paint; q('.bg').onchange = paint; paint();
        q('.dl').onclick = async () => download(await canvasBlob(q('.pv'), 'image/png'), `${baseName(file.name)}.png`);
      }
    });
  }
});

/* ================= PDF ================= */

T({
  id: 'pdf-sign-fill', cat: 'pdf', popular: 165, isNew: true, accepts: PDF_ACCEPT,
  name: 'Add Text to PDF', desc: 'Write a name, note or date onto a PDF page and save a copy.',
  kw: 'pdf sign fill annotate text write name stamp',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'PDF file',
      async onFile(file, body) {
        const doc = await openPdf(file);
        const pages = doc.getPageCount();
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Page</label><select class="pg">${Array.from({ length: pages }, (_, i) => `<option value="${i}">Page ${i + 1}</option>`).join('')}</select></div>
          <div class="field"><label>Text</label><input type="text" class="txt" value="Parmeshwar Kumar Mahto"></div>
          <div class="field"><label>Size</label><div class="inline"><input type="number" class="fs" value="14" min="6" max="72"><span>pt</span></div></div>
          <div class="field"><label>Colour</label><input type="color" class="col" value="#111111"></div>
          <div class="field"><label>Position</label><select class="pos"><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tr">Top right</option><option value="tl">Top left</option></select></div>
        </div>
        <div class="actions"><button class="btn primary dl"><i data-lucide="download"></i> Download signed PDF</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        q('.dl').onclick = async () => {
          try {
            const { PDFDocument, StandardFonts, rgb } = await pdfLib();
            const out = await PDFDocument.load(await readBuf(file), { ignoreEncryption: true });
            const page = out.getPage(+q('.pg').value);
            const font = await out.embedFont(StandardFonts.Helvetica);
            const size = clamp(+q('.fs').value || 14, 6, 72);
            const hex = q('.col').value;
            const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
            const text = q('.txt').value || ' ';
            const w = font.widthOfTextAtSize(text, size), h = size;
            const { width, height } = page.getSize();
            const m = 24;
            let x = width - w - m, y = m;
            if (q('.pos').value === 'bl') { x = m; y = m; } else if (q('.pos').value === 'tr') { x = width - w - m; y = height - h - m; } else if (q('.pos').value === 'tl') { x = m; y = height - h - m; }
            page.drawText(text, { x, y, size, font, color: rgb(r, g, b) });
            const bytes = await out.save();
            const blob = pdfBlob(bytes);
            offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-signed.pdf` });
            q('.res').innerHTML = `<b class="ok">✓ Signed copy ready</b>`;
          } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
        };
      }
    });
  }
});

T({
  id: 'pdf-reorder', cat: 'pdf', popular: 166, isNew: true, accepts: PDF_ACCEPT,
  name: 'Reorder & Delete PDF Pages', desc: 'Move pages around or drop the ones you don’t want.',
  kw: 'pdf reorder pages remove delete organise',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'PDF file',
      async onFile(file, body) {
        const doc = await openPdf(file);
        const n = doc.getPageCount();
        let order = Array.from({ length: n }, (_, i) => i);
        body.innerHTML = `<div class="stats" style="margin-bottom:12px"><div class="stat big"><span>Pages</span><b>${n}</b></div></div>
          <div class="list"></div>
          <div class="actions" style="margin-top:12px"><button class="btn primary dl"><i data-lucide="download"></i> Save new PDF</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        const draw = () => {
          q('.list').innerHTML = order.map((pi, i) => `<div class="lrow"><div class="thumb"><span class="pgno">${pi + 1}</span></div>
            <div class="ln"><b>Page ${pi + 1}</b><small>position ${i + 1}</small></div>
            <button class="btn sm ghost" data-m="-1" ${i ? '' : 'disabled'}><i data-lucide="chevron-up"></i></button>
            <button class="btn sm ghost" data-m="1" ${i < order.length - 1 ? '' : 'disabled'}><i data-lucide="chevron-down"></i></button>
            <button class="btn sm ghost" data-x><i data-lucide="trash-2"></i></button></div>`).join('');
          $$('[data-m]', q('.list')).forEach(b => b.onclick = () => { const idx = [...q('.list').children].indexOf(b.parentElement); const k = idx + +b.dataset.m; [order[idx], order[k]] = [order[k], order[idx]]; draw(); });
          $$('[data-x]', q('.list')).forEach(b => b.onclick = () => { const idx = [...q('.list').children].indexOf(b.parentElement); order.splice(idx, 1); draw(); });
        };
        draw();
        q('.dl').onclick = async () => {
          try {
            const { PDFDocument } = await pdfLib();
            const out = await PDFDocument.create();
            const pages = await out.copyPages(doc, order);
            pages.forEach(p => out.addPage(p));
            const blob = pdfBlob(await out.save());
            offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-reordered.pdf` });
            q('.res').innerHTML = `<b class="ok">✓ ${order.length} pages saved</b>`;
          } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
        };
      }
    });
  }
});

T({
  id: 'pdf-metadata', cat: 'pdf', popular: 167, isNew: true, accepts: PDF_ACCEPT,
  name: 'PDF Metadata Editor', desc: 'See, change or wipe the title, author and subject of a PDF.',
  kw: 'pdf metadata title author subject properties clean',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'PDF file',
      async onFile(file, body) {
        const doc = await openPdf(file);
        const set = doc.getTitle(), author = doc.getAuthor(), subject = doc.getSubject(), kw = doc.getKeywords();
        const creator = doc.getCreator(), producer = doc.getProducer();
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Title</label><input type="text" class="ti" value="${esc(set || '')}"></div>
          <div class="field"><label>Author</label><input type="text" class="au" value="${esc(author || '')}"></div>
          <div class="field"><label>Subject</label><input type="text" class="su" value="${esc(subject || '')}"></div>
          <div class="field"><label>Keywords</label><input type="text" class="kw" value="${esc(kw || '')}"></div>
        </div>
        <div class="stats" style="margin-top:12px">
          <div class="stat"><span>Creator</span><b style="font-size:14px">${esc(creator || '—')}</b></div>
          <div class="stat"><span>Producer</span><b style="font-size:14px">${esc(producer || '—')}</b></div>
          <div class="stat"><span>Pages</span><b>${doc.getPageCount()}</b></div>
          <div class="stat"><span>Encrypted</span><b>${doc.isEncrypted ? 'Yes' : 'No'}</b></div>
        </div>
        <div class="actions" style="margin-top:12px"><button class="btn primary dl"><i data-lucide="download"></i> Save with metadata</button>
          <button class="btn wipe"><i data-lucide="eraser"></i> Clear all</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        q('.wipe').onclick = () => { ['.ti', '.au', '.su', '.kw'].forEach(s => q(s).value = ''); };
        q('.dl').onclick = async () => {
          try {
            const { PDFDocument } = await pdfLib();
            const out = await PDFDocument.load(await readBuf(file), { ignoreEncryption: true });
            out.setTitle(q('.ti').value); out.setAuthor(q('.au').value);
            out.setSubject(q('.su').value); out.setKeywords([q('.kw').value].filter(Boolean));
            out.setModificationDate(new Date());
            const blob = pdfBlob(await out.save());
            offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-meta.pdf` });
            q('.res').innerHTML = `<b class="ok">✓ Metadata saved</b>`;
          } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
        };
      }
    });
  }
});

/* ================= MONEY ================= */

T({
  id: 'income-tax', cat: 'money', popular: 168, isNew: true,
  name: 'Income Tax Estimator', desc: 'Rough Indian income tax on salary, using the current new-regime slabs.',
  kw: 'income tax calculator india slab regime salary gst',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Gross salary (₹)</label><div class="inline"><input type="number" class="g" value="900000" step="1000"><span>₹</span></div></div>
      <div class="field"><label>Regime</label><select class="rg"><option value="new">New regime (default)</option><option value="old">Old regime</option></select></div>
      <div class="field m-old" hidden><label>Deductions (₹)</label><div class="inline"><input type="number" class="ded" value="150000" step="5000"><span>₹</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div>
    <p class="hint" style="margin-top:10px">Estimate only — not official tax advice. Rebate u/s 87A and cess are included.</p></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const g = +q('.g').value || 0, old = q('.rg').value === 'old';
      const std = old ? 50000 : 75000;
      const ded = old ? +q('.ded').value || 0 : 0;
      const taxable = Math.max(0, g - std - ded);
      const slabs = old
        ? [[250000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]]
        : [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]];
      let tax = 0, prev = 0;
      for (const [top, rate] of slabs) {
        if (taxable > prev) tax += (Math.min(taxable, top) - prev) * rate;
        prev = top;
        if (taxable <= top) break;
      }
      let rebate = 0;
      if (old && taxable <= 500000) rebate = Math.min(tax, 12500);
      if (!old && taxable <= 1200000) rebate = Math.min(tax, 25000);
      tax = Math.max(0, tax - rebate);
      const cess = tax * 0.04, total = tax + cess;
      const monthly = (g - total) / 12;
      q('.stats').innerHTML = `<div class="stat big"><span>Tax + cess</span><b>${inr(total)}</b></div>
        <div class="stat"><span>Taxable income</span><b>${inr(taxable)}</b></div>
        <div class="stat"><span>Tax before rebate</span><b>${inr(tax + rebate)}</b></div>
        <div class="stat"><span>Rebate u/s 87A</span><b>${inr(rebate)}</b></div>
        <div class="stat"><span>Take-home / month</span><b>${inr(monthly)}</b></div>
        <div class="stat"><span>Take-home / year</span><b>${inr(g - total)}</b></div>`;
    };
    q('.rg').onchange = () => { q('.m-old').hidden = q('.rg').value !== 'old'; go(); };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'rent-vs-buy', cat: 'money', popular: 169, isNew: true,
  name: 'Rent vs Buy', desc: 'Compare renting a home with buying one over the same years.',
  kw: 'rent buy house property compare EMI',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Home price (₹)</label><div class="inline"><input type="number" class="price" value="5000000" step="10000"><span>₹</span></div></div>
      <div class="field"><label>Down payment (₹)</label><div class="inline"><input type="number" class="down" value="1000000" step="10000"><span>₹</span></div></div>
      <div class="field"><label>Monthly rent (₹)</label><div class="inline"><input type="number" class="rent" value="15000" step="500"><span>₹</span></div></div>
      <div class="field"><label>Loan rate (%/yr)</label><div class="inline"><input type="number" class="rate" value="8.5" step="0.1"><span>%</span></div></div>
      <div class="field"><label>Years</label><div class="inline"><input type="number" class="yrs" value="20" min="1" max="40"></div></div>
      <div class="field"><label>Price rise (%/yr)</label><div class="inline"><input type="number" class="infl" value="5" step="0.5"><span>%</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const price = +q('.price').value || 0, down = +q('.down').value || 0, rent = +q('.rent').value || 0;
      const r = (+q('.rate').value || 0) / 1200, n = (+q('.yrs').value || 0) * 12, infl = (+q('.infl').value || 0) / 100;
      const loan = Math.max(0, price - down);
      const emi = r > 0 ? loan * r * (1 + r) ** n / ((1 + r) ** n - 1) : loan / Math.max(1, n);
      let rentTotal = 0, buyTotal = down;
      for (let y = 1; y <= n / 12; y++) {
        rentTotal += rent * 12 * (1 + infl) ** (y - 1);
        buyTotal += emi * 12;
      }
      const futurePrice = price * (1 + infl) ** (n / 12);
      const diff = buyTotal - rentTotal;
      q('.stats').innerHTML = `<div class="stat big"><span>${diff > 0 ? 'Renting is cheaper' : 'Buying is cheaper'}</span><b>${inr(Math.abs(diff))}</b></div>
        <div class="stat"><span>Total rent paid</span><b>${inr(rentTotal)}</b></div>
        <div class="stat"><span>Total buy cost</span><b>${inr(buyTotal)}</b></div>
        <div class="stat"><span>Monthly EMI</span><b>${inr(emi)}</b></div>
        <div class="stat"><span>Home value then</span><b>${inr(futurePrice)}</b></div>
        <div class="stat"><span>Rent as % of price</span><b>${price ? (rent * 12 / price * 100).toFixed(1) : 0}%</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'loan-affordability', cat: 'money', popular: 170, isNew: true,
  name: 'How Much Can I Borrow?', desc: 'Work out a safe loan amount from your salary and existing EMIs.',
  kw: 'loan affordability how much borrow salary emi eligibility',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Monthly income (₹)</label><div class="inline"><input type="number" class="inc" value="60000" step="1000"><span>₹</span></div></div>
      <div class="field"><label>Existing EMIs (₹)</label><div class="inline"><input type="number" class="emi" value="0" step="500"><span>₹</span></div></div>
      <div class="field"><label>Interest (%/yr)</label><div class="inline"><input type="number" class="rate" value="8.5" step="0.1"><span>%</span></div></div>
      <div class="field"><label>Years</label><div class="inline"><input type="number" class="yrs" value="20" min="1" max="40"></div></div>
      <div class="field"><label>Max share of income</label><select class="share"><option value="40">40%</option><option value="50" selected>50%</option><option value="60">60%</option></select></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const inc = +q('.inc').value || 0, ex = +q('.emi').value || 0, share = (+q('.share').value || 50) / 100;
      const r = (+q('.rate').value || 0) / 1200, n = (+q('.yrs').value || 20) * 12;
      const room = Math.max(0, inc * share - ex);
      const maxEmi = room;
      const loan = r > 0 ? maxEmi * ((1 + r) ** n - 1) / (r * (1 + r) ** n) : maxEmi * n;
      q('.stats').innerHTML = `<div class="stat big"><span>You can borrow</span><b>${inr(loan)}</b></div>
        <div class="stat"><span>EMI you can afford</span><b>${inr(maxEmi)}</b></div>
        <div class="stat"><span>Income left after EMI</span><b>${inr(inc - ex - maxEmi)}</b></div>
        <div class="stat"><span>Down payment (20%)</span><b>${inr(loan * 0.2)}</b></div>
        <div class="stat"><span>Property value</span><b>${inr(loan * 1.25)}</b></div>`;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'ppf-calculator', cat: 'money', popular: 171, isNew: true,
  name: 'PPF Calculator', desc: 'Public Provident Fund maturity with the current 7.1% rate.',
  kw: 'ppf public provident fund maturity calculator',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Yearly deposit (₹)</label><div class="inline"><input type="number" class="p" value="150000" step="5000"><span>₹</span></div></div>
      <div class="field"><label>Years</label><div class="inline"><input type="number" class="n" value="15" min="1" max="50"></div></div>
      <div class="field"><label>Interest (%/yr)</label><div class="inline"><input type="number" class="r" value="7.1" step="0.1"><span>%</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const p = +q('.p').value || 0, n = +q('.n').value || 15, r = (+q('.r').value || 7.1) / 100;
      let bal = 0; for (let y = 1; y <= n; y++) bal = (bal + p) * (1 + r);
      const invested = p * n;
      q('.stats').innerHTML = `<div class="stat big"><span>Maturity value</span><b>${inr(bal)}</b></div>
        <div class="stat"><span>Total invested</span><b>${inr(invested)}</b></div>
        <div class="stat"><span>Interest earned</span><b>${inr(bal - invested)}</b></div>
        <div class="stat"><span>Effective yearly gain</span><b>${inr((bal - invested) / n)}</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'gst-invoice', cat: 'money', popular: 172, isNew: true,
  name: 'GST Invoice Generator', desc: 'Make a clean tax invoice PDF with CGST/SGST or IGST and amount in words.',
  kw: 'gst invoice bill pdf tax generate business receipt',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Seller name</label><input type="text" class="sn" value="Your Business"></div>
      <div class="field"><label>GSTIN</label><input type="text" class="gin" value="22AAAAA0000A1Z5"></div>
      <div class="field"><label>Buyer name</label><input type="text" class="bn" value="Customer Name"></div>
      <div class="field"><label>Buyer GSTIN</label><input type="text" class="big" value=""></div>
      <div class="field"><label>Invoice number</label><input type="text" class="inv" value="INV-001"></div>
      <div class="field"><label>Place of supply</label><input type="text" class="pos" value="Bihar"></div>
    </div>
    <div class="field" style="margin-top:12px"><label>Items (one per line: <code>description | qty | rate</code>)</label><textarea class="items mono" spellcheck="false" style="min-height:110px">Consulting service | 1 | 5000
Printed material | 2 | 250</textarea></div>
    <div class="controls" style="margin-top:12px">
      <div class="field"><label>Tax type</label><select class="tt"><option value="split">CGST + SGST</option><option value="igst">IGST</option><option value="none">No tax</option></select></div>
      <div class="field"><label>GST rate (%)</label><div class="inline"><input type="number" class="rate" value="18" min="0" max="28"><span>%</span></div></div>
    </div>
    <div class="actions" style="margin-top:14px"><button class="btn primary run"><i data-lucide="file-text"></i> Create invoice PDF</button><span class="result-line res"></span></div>
    <div class="stats" style="margin-top:12px"></div></div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = async () => {
      try {
        const { PDFDocument, StandardFonts, rgb } = await pdfLib();
        const lines = q('.items').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
          const [d, qt, rt] = l.split('|').map(x => (x || '').trim());
          return { d: d || 'Item', q: parseFloat(qt) || 1, r: parseFloat(rt) || 0 };
        });
        if (!lines.length) throw new Error('Add at least one item.');
        const rate = +q('.rate').value || 0;
        const type = q('.tt').value;
        const rows = lines.map(l => ({ ...l, base: l.q * l.r, tax: type === 'none' ? 0 : l.q * l.r * rate / 100, total: l.q * l.r * (1 + (type === 'none' ? 0 : rate / 100)) }));
        const sub = rows.reduce((s, r) => s + r.base, 0);
        const tax = rows.reduce((s, r) => s + r.tax, 0);
        const total = sub + tax;
        const words = inWords(Math.round(total)).replace(/\b\w/g, c => c.toUpperCase()) + ' Rupees Only';
        const doc = await PDFDocument.create();
        const page = doc.addPage([595.28, 841.89]);
        const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
        const ink = rgb(0.09, 0.08, 0.06), grey = rgb(0.45, 0.43, 0.38);
        const W = 595.28, M = 40;
        page.drawText('TAX INVOICE', { x: W - M - bold.widthOfTextAtSize('TAX INVOICE', 20), y: 780, size: 20, font: bold, color: ink });
        page.drawText(q('.sn').value || '', { x: M, y: 780, size: 14, font: bold, color: ink });
        page.drawText('GSTIN: ' + (q('.gin').value || '—'), { x: M, y: 762, size: 9, font, color: grey });
        page.drawText('Invoice: ' + (q('.inv').value || '—'), { x: M, y: 740, size: 9, font, color: grey });
        page.drawText('Place of supply: ' + (q('.pos').value || '—'), { x: M, y: 726, size: 9, font, color: grey });
        page.drawText('Bill to: ' + (q('.bn').value || '—'), { x: 320, y: 740, size: 9, font, color: grey });
        if (q('.big').value) page.drawText('Buyer GSTIN: ' + q('.big').value, { x: 320, y: 726, size: 9, font, color: grey });
        let y = 690;
        page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: rgb(0.96, 0.94, 0.9) });
        const cell = (t, x, yy, size = 9, f = font, col = ink) => page.drawText(t, { x, y: yy, size, font: f, color: col });
        cell('Item', M + 6, y, 9, bold); cell('Qty', 320, y, 9, bold); cell('Rate', 380, y, 9, bold); cell('Amount', 470, y, 9, bold);
        y -= 24;
        for (const r of rows) {
          cell(r.d.slice(0, 44), M + 6, y); cell(String(r.q), 320, y); cell(inr(r.r, 2), 380, y); cell(inr(r.base, 2), 470, y);
          page.drawLine({ start: { x: M, y: y - 8 }, end: { x: W - M, y: y - 8 }, thickness: 0.5, color: rgb(0.85, 0.83, 0.78) });
          y -= 20;
        }
        y -= 6;
        const totalW = 190;
        cell('Subtotal', W - M - totalW, y, 10, bold); cell(inr(sub, 2), W - M - 90, y, 10, bold); y -= 16;
        if (type === 'split') {
          cell(`CGST @ ${rate / 2}%`, W - M - totalW, y); cell(inr(tax / 2, 2), W - M - 90, y); y -= 15;
          cell(`SGST @ ${rate / 2}%`, W - M - totalW, y); cell(inr(tax / 2, 2), W - M - 90, y); y -= 15;
        } else if (type === 'igst') { cell(`IGST @ ${rate}%`, W - M - totalW, y); cell(inr(tax, 2), W - M - 90, y); y -= 15; }
        cell('Total', W - M - totalW, y, 12, bold); cell(inr(total, 2), W - M - 90, y, 12, bold); y -= 22;
        cell('Amount in words: ' + words, M, y, 9, font, grey);
        y -= 40;
        cell('Authorised signature', W - M - 140, y, 9, font, grey);
        const blob = pdfBlob(await doc.save());
        offerDownload(q('.res'), { blob, name: `${(q('.inv').value || 'invoice').replace(/[^\w.-]+/g, '_')}.pdf` });
        q('.res').innerHTML = `<b class="ok">✓ Invoice ready</b>`;
        q('.stats').innerHTML = `<div class="stat"><span>Subtotal</span><b>${inr(sub, 2)}</b></div><div class="stat"><span>Tax</span><b>${inr(tax, 2)}</b></div><div class="stat big"><span>Total</span><b>${inr(total, 2)}</b></div>`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
  }
});

/* ================= STUDENTS ================= */

T({
  id: 'resume-builder', cat: 'students', popular: 173, isNew: true,
  name: 'Resume Builder', desc: 'Fill the form, print it or save it as a PDF — one page, ATS friendly.',
  kw: 'resume cv builder print pdf job',
  render(root) {
    root.innerHTML = `<div class="two no-print">
      <div class="stack">
        <div class="field"><label>Full name</label><input type="text" class="nm" value="Parmeshwar Kumar Mahto"></div>
        <div class="field"><label>Job title</label><input type="text" class="tt" value="Student / Developer"></div>
        <div class="field"><label>Email</label><input type="email" class="em" value="you@example.com"></div>
        <div class="field"><label>Phone</label><input type="text" class="ph" value="+91 00000 00000"></div>
        <div class="field"><label>Location</label><input type="text" class="lo" value="Patna, Bihar"></div>
        <div class="field"><label>Links (one per line)</label><textarea class="lk" style="min-height:70px">github.com/Alan835217</textarea></div>
        <div class="field"><label>Summary</label><textarea class="sm" style="min-height:80px">Final-year student who builds small, useful web tools. Comfortable with JavaScript, Python and clean UI work.</textarea></div>
        <div class="field"><label>Education (one per line: <code>Degree | Institution | Year</code>)</label><textarea class="ed" style="min-height:70px">B.Tech, Computer Science | XYZ College | 2026</textarea></div>
        <div class="field"><label>Experience (one per line: <code>Role | Company | Detail</code>)</label><textarea class="ex" style="min-height:70px">Freelance Developer | Remote | Built 150+ browser tools</textarea></div>
        <div class="field"><label>Skills (comma separated)</label><input type="text" class="sk" value="JavaScript, Python, HTML, CSS, Git"></div>
      </div>
      <div class="stack">
        <div class="sheet-head"><b>Live preview</b><button class="btn sm print no-print"><i data-lucide="printer"></i> Print / Save as PDF</button></div>
        <div class="resume-sheet" id="resumeSheet"></div>
      </div>
    </div>`;
    const q = s => root.querySelector(s);
    const lines = t => t.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const draw = () => {
      const li = t => lines(t).map(l => {
        const [a, b, c] = l.split('|').map(x => (x || '').trim());
        return `<li><b>${esc(a || '')}</b>${b ? ` <span>— ${esc(b)}</span>` : ''}${c ? `<br><small>${esc(c)}</small>` : ''}</li>`;
      }).join('');
      q('#resumeSheet').innerHTML = `<header><h1>${esc(q('.nm').value)}</h1><p class="rt">${esc(q('.tt').value)}</p>
        <p class="ct">${esc([q('.em').value, q('.ph').value, q('.lo').value].filter(Boolean).join(' · '))}</p>
        ${q('.lk').value.trim() ? `<p class="lk">${lines(q('.lk').value).map(esc).join(' · ')}</p>` : ''}</header>
        <section><h2>Summary</h2><p>${esc(q('.sm').value)}</p></section>
        <section><h2>Education</h2><ul>${li(q('.ed').value)}</ul></section>
        <section><h2>Experience</h2><ul>${li(q('.ex').value)}</ul></section>
        <section><h2>Skills</h2><p class="sk">${esc(q('.sk').value).split(',').map(s => s.trim()).filter(Boolean).map(esc).join(' · ')}</p></section>`;
    };
    $$('input,textarea', root).forEach(i => i.oninput = draw);
    root.querySelector('.print').onclick = () => window.print();
    draw();
  }
});

T({
  id: 'resume-keyword-match', cat: 'students', popular: 174, isNew: true, textIn: true,
  name: 'Resume vs Job Description', desc: 'See which job keywords your resume is missing.',
  kw: 'resume job description keyword match ats gap analysis',
  render(root) {
    root.innerHTML = `<div class="two">
      <div class="field"><label>Your resume</label><textarea class="r mono" spellcheck="false" style="min-height:190px">Built web applications in JavaScript and Python. Worked with APIs and databases.</textarea></div>
      <div class="field"><label>Job description</label><textarea class="j mono" spellcheck="false" style="min-height:190px">We need a developer with React, TypeScript and AWS experience. Knowledge of Docker and CI/CD required.</textarea></div>
    </div>
    <div class="actions" style="margin-top:12px"><button class="btn primary run"><i data-lucide="scan-search"></i> Compare</button></div>
    <div class="stats" style="margin-top:14px"></div>
    <div class="kv out" style="margin-top:12px"></div>`;
    const q = s => root.querySelector(s);
    q('.run').onclick = () => {
      const STOP = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'you', 'are', 'was', 'have', 'has', 'had', 'will', 'would', 'our', 'your', 'their', 'they', 'from', 'about', 'which', 'who', 'but', 'not', 'all', 'can', 'including', 'experience', 'work', 'working', 'knowledge', 'required', 'need', 'needs', 'role', 'job', 'team', 'teams', 'year', 'years', 'etc', 'using', 'use', 'used', 'into', 'more', 'than', 'also', 'any', 'are', 'well', 'good', 'great', 'ability', 'strong', 'skills', 'skill']);
      const keys = t => {
        const c = {};
        (t.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || []).forEach(w => { w = w.replace(/[.-]+$/, ''); if (!STOP.has(w)) c[w] = (c[w] || 0) + 1; });
        return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 40).map(x => x[0]);
      };
      const resume = q('.r').value.toLowerCase(), job = q('.j').value.toLowerCase();
      const jk = keys(q('.j').value);
      const matched = jk.filter(k => resume.includes(k));
      const missing = jk.filter(k => !resume.includes(k));
      const score = jk.length ? Math.round(matched.length / jk.length * 100) : 0;
      q('.stats').innerHTML = `<div class="stat big"><span>Match score</span><b>${score}%</b></div>
        <div class="stat"><span>Keywords found</span><b>${matched.length}</b></div><div class="stat"><span>Missing</span><b>${missing.length}</b></div>`;
      q('.out').innerHTML = `<div><span>Matched</span><code>${matched.length ? esc(matched.join(', ')) : '—'}</code></div>
        <div><span>Missing</span><code class="miss">${missing.length ? esc(missing.join(', ')) : '—'}</code></div>`;
    };
  }
});

/* ================= SOCIAL ================= */
socialSize('yt-banner', 'YouTube Channel Banner', 2560, 1440, 175, 'youtube channel banner header cover');
socialSize('linkedin-banner', 'LinkedIn Banner', 1584, 396, 176, 'linkedin banner profile cover header');
socialSize('fb-cover', 'Facebook Page Cover', 1640, 624, 177, 'facebook cover page photo');
socialSize('profile-pic', 'Profile Picture (800×800)', 800, 800, 178, 'profile picture avatar dp round');

T({
  id: 'ig-line-breaks', cat: 'social', popular: 179, isNew: true, textIn: true,
  name: 'Instagram Line Breaks', desc: 'Keep paragraph breaks in an Instagram caption.',
  kw: 'instagram line break paragraph caption blank line',
  render(root) {
    ioTool(root, {
      placeholder: 'First paragraph.\n\nSecond paragraph that should start on a new line.',
      buttons: [
        ['Dot break', s => s.replace(/\n{2,}/g, '\n.\n'), true],
        ['Space break', s => s.replace(/\n{2,}/g, '\n \n')],
        ['Remove blank lines', s => s.replace(/\n{2,}/g, '\n')],
        ['Add breaks every line', s => s.replace(/\n/g, '\n.\n')],
      ]
    });
  }
});

/* ================= TIME ================= */

T({
  id: 'pomodoro', cat: 'time', popular: 180, isNew: true,
  name: 'Pomodoro Timer', desc: 'Focus timer with work and break rounds, plus a session count.',
  kw: 'pomodoro focus timer study session break',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="controls"><div class="field"><label>Focus (min)</label><div class="inline"><input type="number" class="fw" value="25" min="1" max="120"></div></div>
        <div class="field"><label>Break (min)</label><div class="inline"><input type="number" class="bk" value="5" min="1" max="60"></div></div></div>
      <div class="stat big" style="text-align:center;margin:18px 0"><span class="mode">Focus</span><b class="clock" style="font-size:64px;letter-spacing:-.03em">25:00</b></div>
      <div class="actions" style="justify-content:center"><button class="btn primary start"><i data-lucide="play"></i> Start</button>
        <button class="btn pause"><i data-lucide="pause"></i> Pause</button><button class="btn reset"><i data-lucide="rotate-ccw"></i> Reset</button>
        <button class="btn skip"><i data-lucide="skip-forward"></i> Skip</button></div>
      <div class="stats" style="margin-top:16px"><div class="stat"><span>Rounds done</span><b class="rounds">0</b></div>
        <div class="stat"><span>Focus minutes</span><b class="mins">0</b></div></div></div>`;
    const q = s => root.querySelector(s);
    let left = 25 * 60, running = false, mode = 'focus', rounds = 0, totalMin = 0, timer = null;
    const paint = () => {
      q('.clock').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      q('.mode').textContent = mode === 'focus' ? 'Focus' : 'Break';
      q('.rounds').textContent = rounds; q('.mins').textContent = totalMin;
    };
    const setMode = m => { mode = m; left = (m === 'focus' ? +q('.fw').value || 25 : +q('.bk').value || 5) * 60; paint(); };
    const stop = () => { running = false; clearInterval(timer); timer = null; };
    const start = () => {
      if (running) return; running = true;
      timer = setInterval(() => {
        left--; if (left <= 0) {
          if (mode === 'focus') { rounds++; totalMin += (+q('.fw').value || 25); }
          setMode(mode === 'focus' ? 'break' : 'focus');
          toast(mode === 'focus' ? 'Break time' : 'Back to focus');
        }
        paint();
      }, 1000);
    };
    q('.start').onclick = start;
    q('.pause').onclick = () => { stop(); toast('Paused'); };
    q('.reset').onclick = () => { stop(); rounds = 0; totalMin = 0; setMode('focus'); };
    q('.skip').onclick = () => { setMode(mode === 'focus' ? 'break' : 'focus'); };
    paint();
  }
});

T({
  id: 'sleep-calculator', cat: 'time', popular: 181, isNew: true,
  name: 'Sleep Cycle Calculator', desc: 'Wake-up times that land at the end of a full sleep cycle.',
  kw: 'sleep cycles wake up alarm nap rest',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls"><div class="field"><label>I want to wake up at</label><input type="time" class="t" value="07:00"></div>
      <div class="field"><label>Cycle length</label><div class="inline"><input type="number" class="cy" value="90" min="60" max="120" step="5"><span>min</span></div></div></div>
      <div class="stats" style="margin-top:14px"></div>
      <p class="hint" style="margin-top:10px">Based on 90-minute cycles plus a short time to fall asleep.</p></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const [h, m] = (q('.t').value || '07:00').split(':').map(Number);
      const cyc = +q('.cy').value || 90, fall = 14;
      const wake = h * 60 + m;
      const rows = [];
      for (let c = 6; c >= 3; c--) {
        const t = wake - (c * cyc + fall);
        const norm = ((t % 1440) + 1440) % 1440;
        const d = new Date(); d.setHours(0, 0, 0, 0); d.setMinutes(norm - (norm > wake ? 1440 : 0));
        rows.push(`<div class="stat"><span>${c} cycles · ${(c * cyc / 60).toFixed(1)} h sleep</span><b>${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}</b></div>`);
      }
      q('.stats').innerHTML = rows.join('');
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'time-ago', cat: 'time', popular: 182, isNew: true,
  name: 'Time Ago', desc: 'Turn a timestamp into “3 hours ago” style wording.',
  kw: 'time ago relative timestamp humanize elapsed',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Date & time</label><input type="datetime-local" class="dt"></div>
      <div class="field"><label>Compare with</label><select class="mode"><option value="now">Now</option><option value="past">A moment ago</option></select></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const d = new Date(Date.now() - 3600000);
    q('.dt').value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const human = ms => {
      const s = Math.abs(ms) / 1000;
      if (s < 45) return 'just now';
      const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
      for (const [name, sec] of units) {
        const v = Math.floor(s / sec);
        if (v >= 1) return `${v} ${name}${v > 1 ? 's' : ''} ${ms >= 0 ? 'ago' : 'from now'}`;
      }
      return 'just now';
    };
    const go = () => {
      const t = new Date(q('.dt').value);
      if (isNaN(t)) { q('.stats').innerHTML = ''; return; }
      const now = q('.mode').value === 'now' ? Date.now() : Date.now() - 60000;
      const diff = now - t.getTime();
      q('.stats').innerHTML = `<div class="stat big"><span>${diff >= 0 ? 'Time since then' : 'Time until'}</span><b>${human(diff)}</b></div>
        <div class="stat"><span>Exact</span><b style="font-size:15px">${esc(t.toLocaleString('en-IN'))}</b></div>
        <div class="stat"><span>Difference</span><b>${Math.floor(Math.abs(diff) / 86400000)}d ${Math.floor(Math.abs(diff) % 86400000 / 3600000)}h ${Math.floor(Math.abs(diff) % 3600000 / 60000)}m</b></div>`;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'date-difference', cat: 'time', popular: 183, isNew: true,
  name: 'Date Difference', desc: 'Days, weeks, months and years between two dates.',
  kw: 'date difference days between two dates duration calendar',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>From</label><input type="date" class="a"></div>
      <div class="field"><label>To</label><input type="date" class="b"></div></div>
      <div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const today = new Date();
    q('.a').value = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
    q('.b').value = today.toISOString().slice(0, 10);
    const go = () => {
      let a = new Date(q('.a').value), b = new Date(q('.b').value);
      if (isNaN(a) || isNaN(b)) return;
      const sign = b < a ? -1 : 1;
      if (sign < 0) [a, b] = [b, a];
      const days = Math.round((b - a) / 86400000);
      let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), dd = b.getDate() - a.getDate();
      if (dd < 0) { m--; dd += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      q('.stats').innerHTML = `<div class="stat big"><span>Difference</span><b>${Math.abs(days).toLocaleString('en-IN')} days</b></div>
        <div class="stat"><span>Weeks</span><b>${(days / 7).toFixed(1)}</b></div>
        <div class="stat"><span>Months</span><b>${y * 12 + m}</b></div>
        <div class="stat"><span>Years</span><b>${y}</b></div>
        <div class="stat"><span>Exact</span><b>${y} y ${m} m ${dd} d</b></div>
        <div class="stat"><span>Hours</span><b>${Math.abs(days * 24).toLocaleString('en-IN')}</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

/* ================= HEALTH ================= */

T({
  id: 'water-intake', cat: 'health', popular: 184, isNew: true,
  name: 'Water Intake Calculator', desc: 'How much water you need per day, and when to drink it.',
  kw: 'water intake hydration litres health daily',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Weight (kg)</label><div class="inline"><input type="number" class="w" value="65" min="20" max="200"><span>kg</span></div></div>
      <div class="field"><label>Activity</label><select class="act"><option value="1.2">Sedentary</option><option value="1.375" selected>Lightly active</option><option value="1.55">Moderately active</option><option value="1.725">Very active</option></select></div>
      <div class="field"><label>Climate</label><select class="cli"><option value="0">Cool</option><option value="0.3" selected>Hot</option><option value="0.5">Very hot</option></select></div>
    </div><div class="stats" style="margin-top:14px"></div>
    <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Time</th><th>Glass (250 ml)</th></tr></thead><tbody class="sch"></tbody></table></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const w = +q('.w').value || 60, act = +q('.act').value || 1.375, cli = +q('.cli').value || 0;
      const ml = Math.round(w * 33 * act + cli * 1000);
      const glasses = Math.round(ml / 250);
      q('.stats').innerHTML = `<div class="stat big"><span>Daily target</span><b>${(ml / 1000).toFixed(1)} L</b></div>
        <div class="stat"><span>Glasses (250 ml)</span><b>${glasses}</b></div>
        <div class="stat"><span>Per hour (16 h)</span><b>${Math.round(ml / 16)} ml</b></div>
        <div class="stat"><span>Bottles (1 L)</span><b>${(ml / 1000).toFixed(1)}</b></div>`;
      const start = 7, hours = 13;
      let rows = '';
      for (let i = 0; i < hours; i++) {
        const h = start + i;
        rows += `<tr><td>${String(h).padStart(2, '0')}:00</td><td>${Math.max(1, Math.round(glasses / hours))} glasses</td></tr>`;
      }
      q('.sch').innerHTML = rows;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'body-fat', cat: 'health', popular: 185, isNew: true,
  name: 'Body Fat Estimator', desc: 'US Navy method estimate from waist, neck, height and sex.',
  kw: 'body fat percentage navy calculator health fitness',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Sex</label><select class="sex"><option value="m">Male</option><option value="f">Female</option></select></div>
      <div class="field"><label>Height (cm)</label><div class="inline"><input type="number" class="h" value="170" min="100" max="220"><span>cm</span></div></div>
      <div class="field"><label>Waist (cm)</label><div class="inline"><input type="number" class="w" value="82" min="40" max="160"><span>cm</span></div></div>
      <div class="field"><label>Neck (cm)</label><div class="inline"><input type="number" class="n" value="38" min="25" max="70"><span>cm</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const m = q('.sex').value === 'm';
      const h = +q('.h').value || 170, w = +q('.w').value || 82, n = +q('.n').value || 38;
      const bf = m ? 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450
        : 495 / (1.29579 - 0.35004 * Math.log10(w + h - n) + 0.22100 * Math.log10(h)) - 450;
      const pct = clamp(bf, 3, 70);
      const label = m ? (pct < 6 ? 'Essential fat' : pct < 14 ? 'Athletic' : pct < 18 ? 'Fitness' : pct < 25 ? 'Average' : 'Obese')
        : (pct < 14 ? 'Essential fat' : pct < 21 ? 'Athletic' : pct < 25 ? 'Fitness' : pct < 32 ? 'Average' : 'Obese');
      q('.stats').innerHTML = `<div class="stat big"><span>Body fat</span><b>${pct.toFixed(1)}%</b></div>
        <div class="stat"><span>Category</span><b>${label}</b></div>
        <div class="stat"><span>Lean mass (60 kg body)</span><b>${(60 * (1 - pct / 100)).toFixed(1)} kg</b></div>`;
    };
    $$('input,select', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'running-pace', cat: 'health', popular: 186, isNew: true,
  name: 'Running Pace Calculator', desc: 'Pace per km or mile, speed, and finish times for 5K, 10K and half.',
  kw: 'running pace speed per km half marathon finish time',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Distance</label><div class="inline"><input type="number" class="d" value="5" step="0.1" min="0.1"><span>km</span></div></div>
      <div class="field"><label>Time</label><div class="inline"><input type="number" class="mn" value="30" min="0"><span>min</span></div></div>
      <div class="field"><label>Seconds</label><div class="inline"><input type="number" class="sc" value="0" min="0" max="59"><span>s</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const fmt = sec => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
    const go = () => {
      const d = +q('.d').value || 0, t = (+q('.mn').value || 0) * 60 + (+q('.sc').value || 0);
      if (!d || !t) { q('.stats').innerHTML = ''; return; }
      const pace = t / d, speed = d / (t / 3600);
      q('.stats').innerHTML = `<div class="stat big"><span>Pace per km</span><b>${fmt(pace)}</b></div>
        <div class="stat"><span>Pace per mile</span><b>${fmt(pace * 1.60934)}</b></div>
        <div class="stat"><span>Speed</span><b>${speed.toFixed(2)} km/h</b></div>
        <div class="stat"><span>5 km time</span><b>${fmt(pace * 5)}</b></div>
        <div class="stat"><span>10 km time</span><b>${fmt(pace * 10)}</b></div>
        <div class="stat"><span>Half marathon</span><b>${fmt(pace * 21.0975)}</b></div>
        <div class="stat"><span>Marathon</span><b>${fmt(pace * 42.195)}</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

T({
  id: 'macro-split', cat: 'health', popular: 187, isNew: true,
  name: 'Macro Split Calculator', desc: 'Protein, fat and carbs in grams for a daily calorie target.',
  kw: 'macros protein carbs fat calories diet grams',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="controls">
      <div class="field"><label>Calories</label><div class="inline"><input type="number" class="cal" value="2000" step="50"><span>kcal</span></div></div>
      <div class="field"><label>Protein</label><div class="inline"><input type="number" class="p" value="30" min="10" max="60"><span>%</span></div></div>
      <div class="field"><label>Fat</label><div class="inline"><input type="number" class="f" value="30" min="10" max="60"><span>%</span></div></div>
      <div class="field"><label>Carbs</label><div class="inline"><input type="number" class="c" value="40" min="10" max="80"><span>%</span></div></div>
    </div><div class="stats" style="margin-top:14px"></div></div>`;
    const q = s => root.querySelector(s);
    const go = () => {
      const cal = +q('.cal').value || 0, p = +q('.p').value || 0, f = +q('.f').value || 0, c = +q('.c').value || 0;
      const pg = Math.round(cal * p / 100 / 4), fg = Math.round(cal * f / 100 / 9), cg = Math.round(cal * c / 100 / 4);
      q('.stats').innerHTML = `<div class="stat big"><span>Total macros</span><b>${pg + fg + cg} g</b></div>
        <div class="stat"><span>Protein</span><b>${pg} g</b></div>
        <div class="stat"><span>Fat</span><b>${fg} g</b></div>
        <div class="stat"><span>Carbs</span><b>${cg} g</b></div>
        <div class="stat"><span>Split total</span><b>${p + f + c}%</b></div>`;
    };
    $$('input', root).forEach(i => i.oninput = go); go();
  }
});

/* ================= FILES ================= */

async function sha256(file) {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}
T({
  id: 'file-hash', cat: 'files', popular: 188, isNew: true, accepts: '*/*',
  name: 'File Hash Checker', desc: 'SHA-256, SHA-1 and SHA-384 fingerprints of any file.',
  kw: 'file hash checksum sha256 sha1 md5 verify integrity',
  render(root) {
    singleFile(root, {
      accept: '*/*', hint: 'Any file',
      async onFile(file, body) {
        body.innerHTML = `<div class="stat big"><span>Hashing…</span><b class="st">…</b></div><div class="kv" style="margin-top:12px"></div>`;
        const q = s => body.querySelector(s);
        const out = [];
        for (const algo of ['SHA-256', 'SHA-1', 'SHA-384']) {
          const buf = await file.arrayBuffer();
          const h = await crypto.subtle.digest(algo, buf);
          const hex = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
          out.push({ algo, hex });
        }
        q('.st').textContent = file.name;
        q('.kv').innerHTML = out.map(o => `<div><span>${o.algo}</span><code style="word-break:break-all">${o.hex}</code></div>`).join('')
          + `<div style="grid-column:1/-1"><span>File</span><code>${esc(file.name)} · ${fmtBytes(file.size)} · ${esc(file.type || 'unknown type')}</code></div>`;
        body.insertAdjacentHTML('beforeend', '<div class="actions"><button class="btn sm cp"><i data-lucide="copy"></i> Copy SHA-256</button></div>');
        body.querySelector('.cp').onclick = () => copyText(out[0].hex, 'SHA-256 copied');
      }
    });
  }
});

T({
  id: 'file-split', cat: 'files', popular: 189, isNew: true, accepts: '*/*',
  name: 'File Splitter', desc: 'Cut a big file into equal parts you can send separately.',
  kw: 'split file parts chunk transfer large',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div>
      <div class="controls"><div class="field"><label>Part size</label><div class="inline"><input type="number" class="sz" value="10" min="1" max="500"><span>MB</span></div></div></div>
      <div class="actions" style="margin-top:12px"><button class="btn primary run" disabled><i data-lucide="scissors"></i> Split file</button><span class="result-line res"></span></div></div>`;
    const q = s => root.querySelector(s);
    let file = null;
    q('.slot').append(dropzone({
      accept: '*/*', label: 'Drop a file here or <u>browse</u>',
      onFiles(fs) { file = fs[0]; q('.run').disabled = false; q('.res').textContent = `${file.name} · ${fmtBytes(file.size)}`; }
    }));
    q('.run').onclick = async () => {
      const btn = q('.run'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Splitting…';
      try {
        const JSZip = await jszip(), zip = new JSZip();
        const partSize = (+q('.sz').value || 10) * 1024 * 1024;
        const buf = await file.arrayBuffer();
        const parts = [];
        for (let i = 0, n = 0; i < buf.byteLength; i += partSize, n++) {
          const chunk = buf.slice(i, Math.min(i + partSize, buf.byteLength));
          parts.push({ blob: new Blob([chunk]), name: `${baseName(file.name)}.part${String(n + 1).padStart(3, '0')}` });
        }
        parts.forEach(p => zip.file(p.name, p.blob));
        const blob = await zip.generateAsync({ type: 'blob' });
        offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-parts.zip` });
        q('.res').innerHTML = `<b class="ok">✓ ${parts.length} parts</b>`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      btn.disabled = false; btn.innerHTML = '<i data-lucide="scissors"></i> Split file';
    };
  }
});

T({
  id: 'file-join', cat: 'files', popular: 190, isNew: true, accepts: '*/*',
  name: 'File Joiner', desc: 'Put split parts back together into the original file.',
  kw: 'join merge parts combine files restore',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div>
      <div class="actions" style="margin-top:12px"><button class="btn primary run" disabled><i data-lucide="combine"></i> Join parts</button><span class="result-line res"></span></div></div>`;
    const q = s => root.querySelector(s);
    const parts = [];
    q('.slot').append(dropzone({
      accept: '*/*', multiple: true, label: 'Drop the parts here or <u>browse</u>', hint: 'They are joined in name order',
      onFiles(fs) {
        parts.push(...fs);
        parts.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        q('.run').disabled = !parts.length;
        q('.res').textContent = `${parts.length} part(s) · ${fmtBytes(parts.reduce((s, f) => s + f.size, 0))}`;
      }
    }));
    q('.run').onclick = async () => {
      const btn = q('.run'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Joining…';
      try {
        const blobs = await Promise.all(parts.map(f => f.arrayBuffer()));
        const blob = new Blob(blobs, { type: parts[0].type || 'application/octet-stream' });
        const name = parts[0].name.replace(/\.part\d+$/i, '');
        offerDownload(q('.res'), { blob, name });
        q('.res').innerHTML = `<b class="ok">✓ Joined ${parts.length} parts</b> · ${fmtBytes(blob.size)}`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      btn.disabled = false; btn.innerHTML = '<i data-lucide="combine"></i> Join parts';
    };
  }
});

T({
  id: 'duplicate-finder', cat: 'files', popular: 191, isNew: true, accepts: '*/*',
  name: 'Duplicate File Finder', desc: 'Spot identical files by hashing them — all in your browser.',
  kw: 'duplicate files identical find remove dedupe',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div>
      <div class="actions" style="margin-top:12px"><button class="btn primary run" disabled><i data-lucide="copy-check"></i> Find duplicates</button><span class="result-line res"></span></div>
      <div class="list" style="margin-top:12px"></div></div>`;
    const q = s => root.querySelector(s);
    const files = [];
    q('.slot').append(dropzone({
      accept: '*/*', multiple: true, label: 'Drop several files here or <u>browse</u>',
      onFiles(fs) { files.push(...fs); q('.run').disabled = !files.length; q('.res').textContent = `${files.length} file(s)`; }
    }));
    q('.run').onclick = async () => {
      const btn = q('.run'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Hashing…';
      try {
        const groups = new Map();
        for (const f of files) {
          const h = await sha256(f);
          if (!groups.has(h)) groups.set(h, []);
          groups.get(h).push(f);
        }
        const dups = [...groups.values()].filter(g => g.length > 1);
        q('.list').innerHTML = dups.length ? dups.map((g, i) => `<div class="lrow"><div class="thumb"><i data-lucide="copy"></i></div>
          <div class="ln"><b>${g.length} identical files</b><small>${esc(g.map(f => f.name).join(', '))}</small></div>
          <span class="badge">${fmtBytes(g[0].size)} each</span></div>`).join('') : `<div class="msg good">No duplicates found in ${files.length} file(s).</div>`;
        q('.res').innerHTML = `<b class="ok">✓ Checked ${files.length} files</b> · ${dups.length} duplicate group(s)`;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      btn.disabled = false; btn.innerHTML = '<i data-lucide="copy-check"></i> Find duplicates';
    };
  }
});
