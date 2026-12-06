/* ================= FILES: zip, unzip, inspect ================= */
const ZIP_ACCEPT = '.zip,application/zip,application/x-zip-compressed';
const isZipName = n => /\.zip$/i.test(n);

function zipEntries(zip) {
  const list = [];
  zip.forEach((path, entry) => list.push({ path, entry, dir: entry.dir, date: entry.date, name: path.split('/').pop() || path }));
  list.sort((a, b) => a.path.localeCompare(b.path));
  return list;
}
function zipKind(path, dir) {
  if (dir) return 'folder';
  const e = path.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg|bmp|ico)$/.test(e)) return 'image';
  if (/\.(txt|md|json|csv|tsv|xml|html|css|js|ts|py|c|h|java|go|rs|yml|yaml|log|ini|env|svg)$/.test(e)) return 'text';
  if (/\.(pdf)$/.test(e)) return 'pdf';
  if (/\.(mp3|wav|ogg|m4a|flac)$/.test(e)) return 'audio';
  if (/\.(mp4|webm|mov)$/.test(e)) return 'video';
  return 'bin';
}

T({
  id: 'zip-creator', cat: 'files', popular: 14.5, accepts: '*/*', isNew: true,
  name: 'ZIP Creator', desc: 'Bundle files into a ZIP on your device. Nothing is uploaded.',
  kw: 'zip create archive compress folder bundle pack files',
  render(root) {
    root.innerHTML = `<div class="stack"><div class="slot"></div><div class="list"></div>
      <div class="opts stack" hidden>
        <div class="controls">
          <div class="field"><label>Archive name</label><input type="text" class="zn" value="archive.zip"></div>
          <div class="field"><label>Compression</label><select class="lv"><option value="6">Normal (deflate)</option><option value="9">Smallest</option><option value="1">Fastest</option><option value="0">Store (no compression)</option></select></div>
        </div>
        <div class="actions"><button class="btn primary run"><i data-lucide="package"></i> Create ZIP</button><span class="result-line res"></span></div>
      </div></div>`;
    const q = s => root.querySelector(s), items = [];
    const draw = fileList(q('.list'), items, () => {
      q('.opts').hidden = !items.length;
      q('.res').textContent = items.length ? `${items.length} file${items.length > 1 ? 's' : ''} · ${fmtBytes(items.reduce((s, it) => s + it.file.size, 0))}` : '';
    });
    q('.slot').append(dropzone({
      accept: '*/*', multiple: true, label: 'Drop files here or <u>browse</u>', hint: 'Any type · add as many as you like',
      onFiles(files) { files.forEach(f => items.push({ file: f, info: fmtBytes(f.size) })); draw(); }
    }));
    q('.run').onclick = async () => {
      const b = q('.run'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Zipping…';
      try {
        const JSZip = await jszip(), zip = new JSZip();
        const used = {};
        for (const it of items) {
          let n = it.file.name || 'file';
          if (used[n]) { const i = n.lastIndexOf('.'); n = (i > 0 ? n.slice(0, i) : n) + '-' + (++used[n]) + (i > 0 ? n.slice(i) : ''); }
          else used[n] = 1;
          zip.file(n, it.file);
        }
        const level = +q('.lv').value;
        const blob = await zip.generateAsync({
          type: 'blob',
          compression: level ? 'DEFLATE' : 'STORE',
          compressionOptions: { level: level || 1 },
        });
        let name = q('.zn').value.trim() || 'archive.zip';
        if (!/\.zip$/i.test(name)) name += '.zip';
        q('.res').innerHTML = `<b class="ok">✓ ${fmtBytes(blob.size)}</b> · ${items.length} files`;
        offerDownload(q('.res'), { blob, name });
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
      b.disabled = false; b.innerHTML = '<i data-lucide="package"></i> Create ZIP';
    };
  }
});

function zipWorkbench(root, { title, inspect }) {
  singleFile(root, {
    accept: ZIP_ACCEPT, hint: 'Any .zip file',
    async onFile(file, body) {
      const JSZip = await jszip();
      let zip;
      try { zip = await JSZip.loadAsync(await readBuf(file), { checkCRC32: true }); }
      catch { throw new Error('Couldn’t open this ZIP. It may be damaged or use an unsupported method (e.g. encrypted).'); }
      const entries = zipEntries(zip);
      const files = entries.filter(e => !e.dir);
      const folders = entries.filter(e => e.dir);
      const uncompressed = files.reduce((s, e) => s + (e.entry._data?.uncompressedSize || 0), 0);
      body.innerHTML = `<div class="stats">
        <div class="stat"><span>Files</span><b>${files.length}</b></div>
        <div class="stat"><span>Folders</span><b>${folders.length}</b></div>
        <div class="stat"><span>Archive</span><b>${fmtBytes(file.size)}</b></div>
        <div class="stat"><span>Uncompressed</span><b>${uncompressed ? fmtBytes(uncompressed) : '—'}</b></div>
      </div>
      ${inspect ? '<p class="hint">Click a file to inspect it. Nothing is uploaded.</p>' : '<p class="hint">Preview a file, save one, or extract everything as a new ZIP of the selected items.</p>'}
      <div class="field"><label>Contents</label>
        <div class="inline" style="margin-bottom:8px"><input type="search" class="qfind" placeholder="Filter by name…" style="height:36px"><label class="check"><input type="checkbox" class="all" checked> Select all</label></div>
        <div class="list zlist"></div>
      </div>
      <div class="pvz" hidden></div>
      <div class="actions go">
        ${inspect ? '' : '<button class="btn primary ex"><i data-lucide="download"></i> Extract selected</button><button class="btn one"><i data-lucide="file"></i> Save preview</button>'}
        <span class="result-line res"></span>
      </div>`;
      const q = s => body.querySelector(s);
      let previewEntry = null, previewBlob = null;
      const draw = () => {
        const f = q('.qfind').value.toLowerCase();
        q('.zlist').innerHTML = entries.filter(e => e.path.toLowerCase().includes(f)).map((e, i) => {
          const sz = e.dir ? '' : (e.entry._data ? fmtBytes(e.entry._data.uncompressedSize || 0) : '');
          const when = e.date ? e.date.toLocaleString() : '';
          return `<div class="lrow" data-p="${esc(e.path)}">
            ${e.dir ? '' : `<input type="checkbox" class="ck" data-p="${esc(e.path)}" checked>`}
            <div class="thumb"><i data-lucide="${e.dir ? 'folder' : zipKind(e.path) === 'image' ? 'image' : 'file'}"></i></div>
            <div class="ln"><b>${esc(e.path)}</b><small>${e.dir ? 'folder' : `${zipKind(e.path)} · ${sz}${when ? ' · ' + when : ''}`}</small></div>
            ${e.dir ? '' : `<button class="btn sm ghost pv" data-p="${esc(e.path)}">Preview</button>`}
          </div>`;
        }).join('') || '<div class="hint">No matching files</div>';
        $$('.pv', body).forEach(b => b.onclick = () => preview(b.dataset.p));
      };
      const preview = async path => {
        const e = entries.find(x => x.path === path); if (!e || e.dir) return;
        previewEntry = e;
        q('.pvz').hidden = false;
        q('.pvz').innerHTML = '<div class="msg info"><span class="spin"></span> Reading…</div>';
        try {
          const kind = zipKind(path);
          if (kind === 'image') {
            previewBlob = await e.entry.async('blob');
            const url = URL.createObjectURL(previewBlob);
            q('.pvz').innerHTML = `<figure class="preview"><div><img class="zip-preview" src="${url}" alt=""></div><figcaption>${esc(path)}</figcaption></figure>`;
          } else if (kind === 'text') {
            const t = await e.entry.async('string');
            previewBlob = new Blob([t], { type: 'text/plain' });
            q('.pvz').innerHTML = `<div class="field"><label>${esc(path)}</label><textarea class="mono out-t" readonly style="min-height:200px">${esc(t.slice(0, 200000))}</textarea></div>`;
          } else {
            const buf = await e.entry.async('uint8array');
            previewBlob = new Blob([buf]);
            q('.pvz').innerHTML = `<div class="msg info"><b>${esc(path)}</b> · ${fmtBytes(buf.length)} · binary. Save it to open in another app.</div>
              <div class="out hex">${esc(hexDump(buf, 512))}</div>`;
          }
        } catch (err) { q('.pvz').innerHTML = `<div class="msg bad">${esc(err.message)}</div>`; }
      };
      q('.qfind').oninput = draw;
      q('.all').onchange = () => $$('.ck', body).forEach(c => c.checked = q('.all').checked);
      if (!inspect) {
        q('.ex').onclick = async () => {
          const sel = $$('.ck', body).filter(c => c.checked).map(c => c.dataset.p);
          if (!sel.length) { toast('Select at least one file'); return; }
          const out = new (await jszip())();
          for (const p of sel) {
            const e = entries.find(x => x.path === p);
            if (!e || e.dir) continue;
            out.file(p, await e.entry.async('uint8array'));
          }
          if (sel.length === 1) {
            const e = entries.find(x => x.path === sel[0]);
            const sb = await e.entry.async('blob');
            q('.res').innerHTML = `<b class="ok">✓ Extracted</b> ${esc(e.name)}`;
            offerDownload(q('.res'), { blob: sb, name: e.name || 'file' });
          } else {
            const blob = await out.generateAsync({ type: 'blob', compression: 'DEFLATE' });
            q('.res').innerHTML = `<b class="ok">✓ ${sel.length} files</b> · ${fmtBytes(blob.size)}`;
            offerDownload(q('.res'), { blob, name: baseName(file.name) + '-extracted.zip' });
          }
        };
        q('.one').onclick = () => {
          if (!previewEntry || !previewBlob) { toast('Preview a file first'); return; }
          download(previewBlob, previewEntry.name || 'file');
        };
      }
      draw();
    }
  });
}

function hexDump(bytes, n = 256) {
  const len = Math.min(bytes.length, n);
  let out = '';
  for (let i = 0; i < len; i += 16) {
    const slice = bytes.subarray(i, Math.min(i + 16, len));
    const hex = [...slice].map(b => b.toString(16).padStart(2, '0')).join(' ').padEnd(47);
    const ascii = [...slice].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
    out += i.toString(16).padStart(8, '0') + '  ' + hex + '  ' + ascii + '\n';
  }
  if (bytes.length > n) out += `… ${bytes.length - n} more bytes\n`;
  return out;
}

T({
  id: 'zip-extractor', cat: 'files', popular: 15, accepts: ZIP_ACCEPT, isNew: true,
  name: 'ZIP Extractor', desc: 'Open a ZIP, preview its files and save the ones you need.',
  kw: 'zip unzip extract decompress unarchive open preview',
  render(root) { zipWorkbench(root, { inspect: false }); }
});

T({
  id: 'zip-inspector', cat: 'files', popular: 27.5, accepts: ZIP_ACCEPT, isNew: true,
  name: 'ZIP Inspector', desc: 'List every path, size and date inside a ZIP without extracting it.',
  kw: 'zip inspect list contents peek archive files tree crc',
  render(root) { zipWorkbench(root, { inspect: true }); }
});

const MAGIC = [
  [[0x50, 0x4B, 0x03, 0x04], 'ZIP archive'],
  [[0x50, 0x4B, 0x05, 0x06], 'ZIP archive (empty)'],
  [[0x25, 0x50, 0x44, 0x46], 'PDF document'],
  [[0xFF, 0xD8, 0xFF], 'JPEG image'],
  [[0x89, 0x50, 0x4E, 0x47], 'PNG image'],
  [[0x47, 0x49, 0x46, 0x38], 'GIF image'],
  [[0x52, 0x49, 0x46, 0x46], 'RIFF (WAV/WebP/AVI)'],
  [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A], 'PNG image'],
  [[0x1A, 0x45, 0xDF, 0xA3], 'Matroska / WebM'],
  [[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70], 'MP4 / QuickTime'],
  [[0x49, 0x44, 0x33], 'MP3 with ID3'],
  [[0x7F, 0x45, 0x4C, 0x46], 'ELF binary'],
  [[0x23, 0x21], 'Unix script (shebang)'],
  [[0x3C, 0x3F, 0x78, 0x6D, 0x6C], 'XML'],
  [[0x7B], 'Maybe JSON object'],
  [[0x5B], 'Maybe JSON array'],
];

T({
  id: 'file-inspector', cat: 'files', popular: 28, accepts: '*/*',
  name: 'File Inspector', desc: 'Name, size, type, magic bytes, hashes and a hex dump — for any file.',
  kw: 'file inspect hex dump magic bytes mime type sha256 checksum metadata zip pdf',
  render(root) {
    singleFile(root, {
      accept: '*/*', hint: 'Any file type',
      async onFile(file, body) {
        const buf = new Uint8Array(await readBuf(file));
        const head = buf.subarray(0, 32);
        const sig = MAGIC.find(([bytes]) => bytes.every((b, i) => head[i] === b));
        const hex = [...head].map(b => b.toString(16).padStart(2, '0')).join(' ');
        const ascii = [...head].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
        body.innerHTML = `<div class="stats">
          <div class="stat"><span>Size</span><b>${fmtBytes(file.size)}</b></div>
          <div class="stat"><span>MIME</span><b style="font-size:16px">${esc(file.type || 'unknown')}</b></div>
          <div class="stat"><span>Modified</span><b style="font-size:16px">${file.lastModified ? new Date(file.lastModified).toLocaleString() : '—'}</b></div>
          <div class="stat"><span>Signature</span><b style="font-size:16px">${esc(sig ? sig[1] : 'Unknown / raw')}</b></div>
        </div>
        <div class="kv">
          <div><span>Name</span><code>${esc(file.name)}</code></div>
          <div><span>Bytes</span><code>${file.size.toLocaleString('en-IN')}</code></div>
          <div><span>Magic</span><code>${hex}</code></div>
          <div><span>ASCII</span><code>${esc(ascii)}</code></div>
          <div><span>SHA-256</span><code class="h256">hashing…</code></div>
          <div><span>SHA-1</span><code class="h1">…</code></div>
        </div>
        <div class="extra stack" style="margin-top:8px"></div>
        <div class="field"><label>Hex dump (first 1 KB)</label><div class="out hex">${esc(hexDump(buf, 1024))}</div></div>`;
        const q = s => body.querySelector(s);
        const hexOf = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
        crypto.subtle.digest('SHA-256', buf).then(h => q('.h256').textContent = hexOf(h));
        crypto.subtle.digest('SHA-1', buf).then(h => q('.h1').textContent = hexOf(h));
        const extra = q('.extra');
        if (file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(file.name)) {
          try {
            const img = await loadImage(file);
            extra.innerHTML = `<div class="stats"><div class="stat"><span>Width</span><b>${img.naturalWidth} px</b></div><div class="stat"><span>Height</span><b>${img.naturalHeight} px</b></div><div class="stat"><span>Megapixels</span><b>${(img.naturalWidth * img.naturalHeight / 1e6).toFixed(2)}</b></div></div>
              <figure class="preview" style="max-width:420px"><div><img src="${img.src}" alt=""></div></figure>`;
          } catch {}
        }
        if (isZipName(file.name) || sig?.[1]?.startsWith('ZIP')) {
          try {
            const zip = await (await jszip()).loadAsync(buf);
            const entries = zipEntries(zip).filter(e => !e.dir);
            extra.insertAdjacentHTML('beforeend', `<div class="msg info"><b>ZIP</b> · ${entries.length} files. <a href="#/tool/zip-extractor">Open in ZIP Extractor →</a></div>
              <div class="out" style="max-height:200px">${entries.slice(0, 80).map(e => esc(e.path)).join('\n')}${entries.length > 80 ? '\n…' : ''}</div>`);
          } catch {}
        }
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          extra.insertAdjacentHTML('beforeend', `<div class="msg info">Looks like a PDF. <a href="#/tool/split-pdf">Split</a> · <a href="#/tool/merge-pdf">Merge</a> · <a href="#/tool/pdf-to-images">Pages to images</a></div>`);
        }
      }
    });
  }
});
