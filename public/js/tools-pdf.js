/* ================= PDF TOOLS (pdf-lib, loaded on demand) ================= */
const PDF_ACCEPT = 'application/pdf,.pdf';
async function pdfLib() { await loadScript(PDFLIB); return window.PDFLib; }
async function openPdf(file) {
  const { PDFDocument } = await pdfLib();
  try { return await PDFDocument.load(await readBuf(file), { ignoreEncryption: true }); }
  catch { throw new Error(`“${file.name}” couldn’t be opened. It may be damaged or password-protected.`); }
}
const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });

/* reorderable file list */
function fileList(container, items, onChange) {
  const draw = () => {
    container.innerHTML = '';
    items.forEach((it, i) => {
      const row = el('div', 'lrow', `<div class="thumb">${it.thumb ? `<img src="${it.thumb}" style="width:44px;height:44px;object-fit:cover;border-radius:8px">` : '<i data-lucide="file-text"></i>'}</div>
      <div class="ln"><b>${i + 1}. ${esc(it.file.name)}</b><small>${fmtBytes(it.file.size)}${it.info ? ' · ' + it.info : ''}</small></div>
      <button class="btn sm ghost" data-m="-1" ${i ? '' : 'disabled'} aria-label="Move up"><i data-lucide="chevron-up"></i></button>
      <button class="btn sm ghost" data-m="1" ${i < items.length - 1 ? '' : 'disabled'} aria-label="Move down"><i data-lucide="chevron-down"></i></button>
      <button class="btn sm ghost" data-x aria-label="Remove"><i data-lucide="trash-2"></i></button>`);
      $$('[data-m]', row).forEach(b => b.onclick = () => { const j = i + +b.dataset.m; [items[i], items[j]] = [items[j], items[i]]; draw(); });
      row.querySelector('[data-x]').onclick = () => { items.splice(i, 1); draw(); };
      container.append(row);
    });
    onChange && onChange();
  };
  return draw;
}

T({
  id: 'merge-pdf', cat: 'pdf', popular: 4, accepts: PDF_ACCEPT,
  name: 'Merge PDF', desc: 'Join several PDFs into one, in the order you choose.',
  kw: 'merge combine join pdf files together append',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div><div class="list"></div>
      <div class="actions go" hidden><button class="btn primary run"><i data-lucide="merge"></i> Merge PDFs</button><span class="result-line res"></span></div></div>`;
    const q = s => root.querySelector(s), items = [];
    const draw = fileList(q('.list'), items, () => { q('.go').hidden = !items.length; q('.run').disabled = items.length < 2; q('.res').textContent = items.length < 2 ? 'Add at least two PDFs' : `${items.length} files ready`; });
    q('.slot').append(dropzone({
      accept: PDF_ACCEPT, multiple: true, label: 'Drop PDFs here or <u>browse</u>', hint: 'Pick several at once',
      async onFiles(files) {
        for (const f of files) { const it = { file: f, info: 'reading…' }; items.push(it); draw(); try { it.doc = await openPdf(f); it.info = it.doc.getPageCount() + ' pages'; } catch (e) { it.info = '<span class="err">can’t open</span>'; } draw(); }
      }
    }));
    q('.run').onclick = async () => {
      const b = q('.run'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Merging…';
      try {
        const { PDFDocument } = await pdfLib(), out = await PDFDocument.create();
        for (const it of items) { if (!it.doc) continue; const pages = await out.copyPages(it.doc, it.doc.getPageIndices()); pages.forEach(p => out.addPage(p)); }
        const blob = pdfBlob(await out.save());
        q('.res').innerHTML = `<b class="ok">✓ Merged</b> · ${out.getPageCount()} pages · ${fmtBytes(blob.size)}`;
        offerDownload(q('.res'), { blob, name: 'merged.pdf' });
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      b.disabled = false; b.innerHTML = '<i data-lucide="merge"></i> Merge PDFs';
    };
  }
});

T({
  id: 'split-pdf', cat: 'pdf', popular: 8, accepts: PDF_ACCEPT,
  name: 'Split PDF', desc: 'Pull out pages by range, or split into every page or every N pages.',
  kw: 'split extract pages pdf separate range cut',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'Any PDF',
      async onFile(file, body) {
        const doc = await openPdf(file), n = doc.getPageCount();
        body.innerHTML = `<div class="msg info">This PDF has <b>${n}</b> page${n > 1 ? 's' : ''}.</div>
        <div class="field"><label>Mode</label><div class="seg m"><button data-v="range" class="on">Extract pages</button><button data-v="each">Every page</button><button data-v="n">Every N pages</button></div></div>
        <div class="field f-range"><label>Pages to keep</label><input type="text" class="rg" value="1-${Math.min(n, 3)}" placeholder="e.g. 1-3, 5, 8-"></div>
        <div class="field f-n" hidden><label>Pages per file</label><input type="number" class="nn" value="2" min="1" max="${n}"></div>
        <div class="actions"><button class="btn primary run"><i data-lucide="scissors"></i> Split</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s);
        const mode = seg(q('.m'), v => { q('.f-range').hidden = v !== 'range'; q('.f-n').hidden = v !== 'n'; });
        const make = async idx => { const { PDFDocument } = await pdfLib(), out = await PDFDocument.create(); (await out.copyPages(doc, idx)).forEach(p => out.addPage(p)); return pdfBlob(await out.save()); };
        q('.run').onclick = async () => {
          const res = q('.res');
          try {
            const m = mode(), base = baseName(file.name);
            if (m === 'range') { const idx = parseRanges(q('.rg').value, n); if (!idx.length) throw new Error('No pages selected.'); const b = await make(idx); res.innerHTML = `<b class="ok">✓</b> ${idx.length} pages · ${fmtBytes(b.size)}`; offerDownload(res, { blob: b, name: `${base}-pages.pdf` }); }
            else {
              const size = m === 'each' ? 1 : Math.max(1, +q('.nn').value || 1), groups = [];
              for (let i = 0; i < n; i += size) groups.push([...Array(Math.min(size, n - i)).keys()].map(k => k + i));
              const outs = [];
              for (const [gi, g] of groups.entries()) { res.innerHTML = `<span class="spin"></span> File ${gi + 1} of ${groups.length}…`; outs.push({ blob: await make(g), name: `${base}-part${gi + 1}.pdf` }); }
              res.innerHTML = `<b class="ok">✓</b> Split into ${groups.length} files`; offerDownload(res, outs);
            }
          } catch (e) { res.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
        };
      }
    });
  }
});

T({
  id: 'images-to-pdf', cat: 'pdf', popular: 7, accepts: 'image/*',
  name: 'Images to PDF', desc: 'Turn photos and scans into a single PDF, A4 or fitted to each image.',
  kw: 'jpg to pdf png to pdf images photos scan convert pdf combine pictures',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div><div class="list"></div>
      <div class="opts stack" hidden><div class="controls">
        <div class="field"><label>Page size</label><select class="ps"><option value="a4">A4 portrait</option><option value="a4l">A4 landscape</option><option value="letter">US Letter</option><option value="fit">Fit to image</option></select></div>
        <div class="field"><label>Margin</label><select class="mg"><option value="0">None</option><option value="20" selected>Small</option><option value="48">Large</option></select></div>
      </div><div class="actions"><button class="btn primary run"><i data-lucide="file-text"></i> Create PDF</button><span class="result-line res"></span></div></div></div>`;
    const q = s => root.querySelector(s), items = [];
    const draw = fileList(q('.list'), items, () => q('.opts').hidden = !items.length);
    q('.slot').append(dropzone({ accept: 'image/*', multiple: true, label: 'Drop images here or <u>browse</u>', hint: 'JPG, PNG, WebP', onFiles(files) { files.forEach(f => items.push({ file: f, thumb: URL.createObjectURL(f) })); draw(); } }));
    q('.run').onclick = async () => {
      const b = q('.run'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Building…';
      try {
        const { PDFDocument } = await pdfLib(), doc = await PDFDocument.create();
        const sizes = { a4: [595.28, 841.89], a4l: [841.89, 595.28], letter: [612, 792] }, m = +q('.mg').value, ps = q('.ps').value;
        for (const it of items) {
          const img = await loadImage(it.file), png = it.file.type === 'image/png';
          const c = drawToCanvas(img, img.naturalWidth, img.naturalHeight, { type: png ? 'image/png' : 'image/jpeg' });
          const bytes = await (await canvasBlob(c, png ? 'image/png' : 'image/jpeg', 0.9)).arrayBuffer();
          const em = png ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          const [pw, ph] = ps === 'fit' ? [em.width * 0.75 + m * 2, em.height * 0.75 + m * 2] : sizes[ps];
          const page = doc.addPage([pw, ph]), s = Math.min((pw - m * 2) / em.width, (ph - m * 2) / em.height);
          page.drawImage(em, { x: (pw - em.width * s) / 2, y: (ph - em.height * s) / 2, width: em.width * s, height: em.height * s });
        }
        const blob = pdfBlob(await doc.save());
        q('.res').innerHTML = `<b class="ok">✓</b> ${items.length} pages · ${fmtBytes(blob.size)}`;
        offerDownload(q('.res'), { blob, name: 'images.pdf' });
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      b.disabled = false; b.innerHTML = '<i data-lucide="file-text"></i> Create PDF';
    };
  }
});

T({
  id: 'pdf-page-numbers', cat: 'pdf', popular: 16, accepts: PDF_ACCEPT,
  name: 'Add Page Numbers', desc: 'Stamp page numbers on every page, with the position and style you want.',
  kw: 'page numbers number pdf footer pagination stamp',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'Any PDF',
      async onFile(file, body) {
        const doc = await openPdf(file), n = doc.getPageCount();
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Position</label><select class="pos"><option value="bc">Bottom centre</option><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tc">Top centre</option><option value="tr">Top right</option></select></div>
          <div class="field"><label>Style</label><select class="st"><option value="n">1</option><option value="of">Page 1 of ${n}</option><option value="sl">1 / ${n}</option><option value="dash">- 1 -</option></select></div>
          <div class="field"><label>Start at</label><input type="number" class="s0" value="1"></div>
          <div class="field"><label>Font size</label><input type="number" class="fs" value="11" min="6" max="40"></div>
          <div class="field"><label>Skip first</label><div class="inline"><input type="number" class="sk" value="0" min="0"><span>pages</span></div></div>
        </div><div class="actions"><button class="btn primary run"><i data-lucide="hash"></i> Add numbers</button><span class="result-line res">${n} pages</span></div>`;
        const q = s => body.querySelector(s);
        q('.run').onclick = async () => {
          const { PDFDocument, StandardFonts, rgb } = await pdfLib();
          const d = await PDFDocument.load(await readBuf(file), { ignoreEncryption: true });
          const font = await d.embedFont(StandardFonts.Helvetica), size = +q('.fs').value || 11, pos = q('.pos').value, st = q('.st').value, skip = +q('.sk').value || 0, s0 = +q('.s0').value || 1;
          d.getPages().forEach((p, i) => {
            if (i < skip) return;
            const k = i - skip + s0, total = n - skip + s0 - 1;
            const t = st === 'of' ? `Page ${k} of ${total}` : st === 'sl' ? `${k} / ${total}` : st === 'dash' ? `- ${k} -` : `${k}`;
            const { width, height } = p.getSize(), tw = font.widthOfTextAtSize(t, size), mg = 28;
            const x = pos.endsWith('c') ? (width - tw) / 2 : pos.endsWith('r') ? width - mg - tw : mg;
            const y = pos.startsWith('t') ? height - mg - size : mg;
            p.drawText(t, { x, y, size, font, color: rgb(0.2, 0.2, 0.2) });
          });
          const nb = pdfBlob(await d.save());
          q('.res').innerHTML = '<b class="ok">✓ Numbered</b>';
          offerDownload(q('.res'), { blob: nb, name: `${baseName(file.name)}-numbered.pdf` });
        };
      }
    });
  }
});

T({
  id: 'rotate-pdf', cat: 'pdf', popular: 24, accepts: PDF_ACCEPT,
  name: 'Rotate PDF', desc: 'Rotate all pages, odd/even pages or a custom range.',
  kw: 'rotate pdf pages turn landscape portrait sideways scan',
  render(root) {
    singleFile(root, {
      accept: PDF_ACCEPT, hint: 'Any PDF',
      async onFile(file, body) {
        const doc = await openPdf(file), n = doc.getPageCount();
        body.innerHTML = `<div class="controls">
          <div class="field"><label>Rotate by</label><div class="seg a"><button data-v="90" class="on">90° right</button><button data-v="180">180°</button><button data-v="270">90° left</button></div></div>
          <div class="field"><label>Which pages</label><select class="w"><option value="all">All ${n} pages</option><option value="odd">Odd pages</option><option value="even">Even pages</option><option value="custom">Custom…</option></select></div>
          <div class="field cu" hidden><label>Pages</label><input type="text" class="rg" placeholder="e.g. 2, 4-6"></div>
        </div><div class="actions"><button class="btn primary run"><i data-lucide="rotate-cw"></i> Rotate pages</button><span class="result-line res"></span></div>`;
        const q = s => body.querySelector(s), ang = seg(q('.a'), () => {});
        q('.w').onchange = () => q('.cu').hidden = q('.w').value !== 'custom';
        q('.run').onclick = async () => {
          try {
            const { degrees } = await pdfLib(), w = q('.w').value;
            const set = new Set(w === 'custom' ? parseRanges(q('.rg').value, n) : [...Array(n).keys()].filter(i => w === 'all' || (w === 'odd' ? i % 2 === 0 : i % 2 === 1)));
            const d = await openPdf(file);
            d.getPages().forEach((p, i) => { if (set.has(i)) p.setRotation(degrees((p.getRotation().angle + +ang()) % 360)); });
            const rb = pdfBlob(await d.save());
            q('.res').innerHTML = `<b class="ok">✓</b> rotated ${set.size} pages`;
            offerDownload(q('.res'), { blob: rb, name: `${baseName(file.name)}-rotated.pdf` });
          } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
        };
      }
    });
  }
});
