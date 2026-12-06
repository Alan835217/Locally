/* ================= MEDIA ================= */
function encodeWav(channels, sampleRate) {
  const len = channels[0].length, ch = channels.length;
  const buf = new ArrayBuffer(44 + len * ch * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len * ch * 2, true);
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const s = Math.max(-1, Math.min(1, channels[c][i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}
function drawWave(canvas, data, a = 0, b = 1) {
  const w = canvas.width = canvas.clientWidth || 640, h = canvas.height = canvas.clientHeight || 80;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--surface-2') || '#eee';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'color-mix(in srgb, #ff5a1f 28%, transparent)';
  ctx.fillRect(a * w, 0, Math.max(1, (b - a) * w), h);
  ctx.beginPath(); ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = 1.5;
  const step = Math.max(1, Math.floor(data.length / w));
  for (let x = 0; x < w; x++) {
    let min = 1, max = -1;
    const i0 = Math.floor(x / w * data.length);
    for (let i = i0; i < i0 + step && i < data.length; i++) { const v = data[i]; if (v < min) min = v; if (v > max) max = v; }
    ctx.moveTo(x, (1 - max) * 0.5 * h); ctx.lineTo(x, (1 - min) * 0.5 * h);
  }
  ctx.stroke();
}
function fmtTime(s) {
  s = Math.max(0, s); const m = Math.floor(s / 60), sec = s % 60;
  return m + ':' + sec.toFixed(2).padStart(5, '0');
}
function captureBlockedMessage(err) {
  const msg = String(err && (err.message || err.name) || err);
  if (/display-capture|permissions policy|disallowed by permissions/i.test(msg)) {
    return 'Screen capture is blocked in this embedded preview (the host page’s permissions policy). Open this project as a normal page — download the files and open index.html, or use a full browser tab — to record your screen. You can still record from your camera or microphone here.';
  }
  if (err?.name === 'NotAllowedError' || /denied|notallowed/i.test(msg)) return 'Permission was denied or the prompt was cancelled.';
  if (err?.name === 'NotFoundError') return 'No camera or microphone was found.';
  return msg || 'Could not start capture.';
}

T({
  id: 'audio-trimmer', cat: 'media', popular: 18.5, accepts: 'audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac', isNew: true,
  name: 'Audio Trimmer', desc: 'Cut a clip from any audio file, with fade in/out. Saves WAV.',
  kw: 'audio trim cut clip mp3 wav fade song voice',
  render(root) {
    singleFile(root, {
      accept: 'audio/*,.mp3,.wav,.ogg,.m4a,.flac', hint: 'MP3, WAV, OGG, M4A…',
      async onFile(file, body) {
        body.innerHTML = `<div class="msg info"><span class="spin"></span> Decoding audio…</div>`;
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        let ab;
        try { ab = await ctx.decodeAudioData((await readBuf(file)).slice(0)); }
        catch { body.innerHTML = '<div class="msg bad">This browser couldn’t decode that audio file. Try WAV or MP3.</div>'; return; }
        const dur = ab.duration, ch0 = ab.getChannelData(0);
        const peaks = new Float32Array(Math.min(4000, ch0.length));
        const step = Math.floor(ch0.length / peaks.length);
        for (let i = 0; i < peaks.length; i++) {
          let m = 0; for (let j = 0; j < step; j++) m = Math.max(m, Math.abs(ch0[i * step + j] || 0)); peaks[i] = m * (i % 2 ? 1 : -1);
        }
        body.innerHTML = `<div class="stack">
          <audio class="aud" controls src="${URL.createObjectURL(file)}" style="width:100%"></audio>
          <canvas class="wave" height="88"></canvas>
          <div class="controls">
            <div class="field"><label>Start <b class="st">0:00.00</b></label><input type="range" class="a" min="0" max="${dur}" step="0.01" value="0"></div>
            <div class="field"><label>End <b class="en">${fmtTime(dur)}</b></label><input type="range" class="b" min="0" max="${dur}" step="0.01" value="${dur}"></div>
            <div class="field"><label>Fade in <b class="fi">0.00s</b></label><input type="range" class="fin" min="0" max="5" step="0.05" value="0"></div>
            <div class="field"><label>Fade out <b class="fo">0.00s</b></label><input type="range" class="fout" min="0" max="5" step="0.05" value="0"></div>
          </div>
          <div class="stats"><div class="stat"><span>Clip length</span><b class="cl"></b></div><div class="stat"><span>Channels</span><b>${ab.numberOfChannels}</b></div><div class="stat"><span>Sample rate</span><b>${ab.sampleRate} Hz</b></div></div>
          <div class="actions"><button class="btn play"><i data-lucide="play"></i> Preview clip</button><button class="btn primary dl"><i data-lucide="download"></i> Download WAV</button><span class="result-line res"></span></div>
        </div>`;
        const q = s => body.querySelector(s), canvas = q('.wave');
        const range = () => { let a = +q('.a').value, b = +q('.b').value; if (b <= a) b = Math.min(dur, a + 0.05); return [a, b]; };
        const upd = () => {
          const [a, b] = range();
          q('.st').textContent = fmtTime(a); q('.en').textContent = fmtTime(b);
          q('.fi').textContent = (+q('.fin').value).toFixed(2) + 's'; q('.fo').textContent = (+q('.fout').value).toFixed(2) + 's';
          q('.cl').textContent = fmtTime(b - a);
          drawWave(canvas, peaks, a / dur, b / dur);
        };
        $$('input', body).forEach(i => i.oninput = upd);
        q('.play').onclick = () => { const [a, b] = range(); const el = q('.aud'); el.currentTime = a; el.play(); const stop = () => { if (el.currentTime >= b) { el.pause(); el.removeEventListener('timeupdate', stop); } }; el.addEventListener('timeupdate', stop); };
        q('.dl').onclick = async () => {
          q('.res').innerHTML = '<span class="spin"></span> Rendering…';
          const [a, b] = range(), sr = ab.sampleRate;
          const i0 = Math.floor(a * sr), i1 = Math.floor(b * sr), n = Math.max(1, i1 - i0);
          const fi = Math.min(n, Math.floor(+q('.fin').value * sr)), fo = Math.min(n, Math.floor(+q('.fout').value * sr));
          const chans = [];
          for (let c = 0; c < ab.numberOfChannels; c++) {
            const src = ab.getChannelData(c), out = new Float32Array(n);
            for (let i = 0; i < n; i++) {
              let g = 1; if (fi && i < fi) g *= i / fi; if (fo && i > n - fo) g *= Math.max(0, (n - i) / fo);
              out[i] = (src[i0 + i] || 0) * g;
            }
            chans.push(out);
          }
          const blob = encodeWav(chans, sr);
          q('.res').innerHTML = `<b class="ok">✓ ${fmtBytes(blob.size)}</b>`;
          offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-clip.wav` });
        };
        new ResizeObserver(upd).observe(canvas); upd();
      }
    });
  }
});

T({
  id: 'video-frame-grabber', cat: 'media', popular: 22.5, accepts: 'video/*,.mp4,.webm,.mov,.mkv', isNew: true,
  name: 'Video Frame Grabber', desc: 'Scrub a video and save any frame as PNG, or grab frames on a timer.',
  kw: 'video frame grab screenshot thumbnail png mp4 capture still',
  render(root) {
    singleFile(root, {
      accept: 'video/*,.mp4,.webm,.mov', hint: 'MP4, WebM, MOV',
      async onFile(file, body) {
        const url = URL.createObjectURL(file);
        body.innerHTML = `<div class="stack media-stage">
          <video class="vid" src="${url}" controls playsinline style="width:100%;max-height:420px;background:#000;border-radius:14px"></video>
          <div class="field"><label>Time <b class="tm">0:00.00</b></label><input type="range" class="sk" min="0" max="1" step="0.01" value="0"></div>
          <div class="controls">
            <div class="field"><label>Every N seconds (batch)</label><input type="number" class="every" value="1" min="0.1" step="0.1"></div>
            <div class="field"><label>Max frames</label><input type="number" class="mx" value="30" min="1" max="200"></div>
          </div>
          <canvas class="fr" hidden></canvas>
          <div class="actions"><button class="btn primary one"><i data-lucide="camera"></i> Save this frame</button>
            <button class="btn many"><i data-lucide="images"></i> Grab frames as ZIP</button>
            <span class="result-line res"></span></div>
        </div>`;
        const q = s => body.querySelector(s), v = q('.vid');
        await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Couldn’t read this video.')); });
        q('.sk').max = v.duration || 1;
        const stamp = () => { q('.tm').textContent = fmtTime(v.currentTime) + ' / ' + fmtTime(v.duration || 0); q('.sk').value = v.currentTime; };
        v.ontimeupdate = stamp; q('.sk').oninput = () => { v.currentTime = +q('.sk').value; stamp(); };
        const frameBlob = () => {
          const c = q('.fr'); c.width = v.videoWidth; c.height = v.videoHeight;
          c.getContext('2d').drawImage(v, 0, 0);
          return canvasBlob(c, 'image/png');
        };
        q('.one').onclick = async () => {
          const b = await frameBlob();
          q('.res').innerHTML = `<b class="ok">✓</b> ${v.videoWidth}×${v.videoHeight} · ${fmtBytes(b.size)}`;
          offerDownload(q('.res'), { blob: b, name: `${baseName(file.name)}-${Math.round(v.currentTime * 100) / 100}s.png` });
        };
        q('.many').onclick = async () => {
          const every = Math.max(0.1, +q('.every').value || 1), max = clamp(+q('.mx').value || 30, 1, 200);
          const JSZip = await jszip(), zip = new JSZip();
          let n = 0;
          for (let t = 0; t < v.duration && n < max; t += every, n++) {
            q('.res').innerHTML = `<span class="spin"></span> Frame ${n + 1}…`;
            await new Promise(r => { const done = () => { v.removeEventListener('seeked', done); r(); }; v.addEventListener('seeked', done); v.currentTime = t; });
            zip.file(`frame-${String(n + 1).padStart(3, '0')}.png`, await frameBlob());
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          q('.res').innerHTML = `<b class="ok">✓ ${n} frames</b> · ${fmtBytes(blob.size)}`;
          offerDownload(q('.res'), { blob, name: `${baseName(file.name)}-frames.zip` });
        };
      }
    });
  }
});

T({
  id: 'screen-recorder', cat: 'media', popular: 19, isNew: true,
  name: 'Screen Recorder', desc: 'Record your screen or camera in the browser and save a WebM. Nothing is uploaded.',
  kw: 'screen record capture display share video webm camera microphone',
  render(root) {
    const policyBlocks = (() => {
      try {
        const p = document.featurePolicy || document.permissionsPolicy;
        if (p?.allowsFeature && !p.allowsFeature('display-capture')) return true;
      } catch {}
      return false;
    })();
    root.innerHTML = `<div class="stack">
      <div class="msg ${policyBlocks ? 'bad' : 'info'} pol">
        ${policyBlocks
          ? '<b>Screen capture is blocked in this embedded preview.</b> The host page disallows <code>display-capture</code>. Download these files and open <code>index.html</code> in a normal browser tab to record your screen. Camera recording still works here if the browser allows it.'
          : 'Recording stays on this device. Browsers will ask you which window or tab to share. Mic is optional.'}
      </div>
      <div class="controls">
        <div class="field"><label>Source</label><div class="seg src"><button data-v="screen" class="on">Screen</button><button data-v="camera">Camera</button></div></div>
        <div class="field"><label>Microphone</label><div class="seg mic"><button data-v="off" class="on">Off</button><button data-v="on">On</button></div></div>
      </div>
      <div class="rec-live"><span class="rec-dot" hidden></span><b class="clock">00:00</b></div>
      <video class="prev" muted autoplay playsinline style="width:100%;max-height:360px;background:#111;border-radius:14px"></video>
      <div class="actions">
        <button class="btn primary start"><i data-lucide="circle"></i> Start recording</button>
        <button class="btn stop" disabled><i data-lucide="square"></i> Stop</button>
        <button class="btn dl" hidden><i data-lucide="download"></i> Download WebM</button>
        <span class="result-line res"></span>
      </div>
    </div>`;
    const q = s => root.querySelector(s);
    const source = seg(q('.src'), () => {});
    const mic = seg(q('.mic'), () => {});
    let rec, stream, chunks = [], blob, timer, t0;
    const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); q('.clock').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    const stopTracks = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; q('.prev').srcObject = null; };
    q('.start').onclick = async () => {
      q('.res').textContent = ''; q('.dl').hidden = true; blob = null; chunks = [];
      try {
        const wantMic = mic() === 'on';
        if (source() === 'screen') {
          if (!navigator.mediaDevices?.getDisplayMedia) throw new Error('Screen capture is not supported in this browser.');
          stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: wantMic });
        } else {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: wantMic });
        }
        if (wantMic && source() === 'screen' && !stream.getAudioTracks().length) {
          try {
            const a = await navigator.mediaDevices.getUserMedia({ audio: true });
            a.getAudioTracks().forEach(t => stream.addTrack(t));
          } catch {}
        }
        q('.prev').srcObject = stream;
        const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
        rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
          q('.dl').hidden = false; q('.res').innerHTML = `<b class="ok">✓ ${fmtBytes(blob.size)}</b>`;
          q('.rec-dot').hidden = true; clearInterval(timer);
          q('.start').disabled = false; q('.stop').disabled = true;
          stopTracks();
        };
        stream.getVideoTracks()[0].onended = () => { if (rec.state === 'recording') rec.stop(); };
        rec.start(250); t0 = Date.now(); timer = setInterval(tick, 250); tick();
        q('.rec-dot').hidden = false; q('.start').disabled = true; q('.stop').disabled = false;
      } catch (e) {
        stopTracks();
        q('.res').innerHTML = `<span class="err">${esc(captureBlockedMessage(e))}</span>`;
        q('.pol').className = 'msg bad pol';
        q('.pol').innerHTML = esc(captureBlockedMessage(e));
      }
    };
    q('.stop').onclick = () => { if (rec && rec.state === 'recording') rec.stop(); };
    q('.dl').onclick = () => blob && download(blob, 'recording.webm');
  }
});

T({
  id: 'voice-recorder', cat: 'media', popular: 21.5, isNew: true,
  name: 'Voice Recorder', desc: 'Record from your microphone and save a WebM or WAV clip.',
  kw: 'voice record microphone audio dictation memo webm wav',
  render(root) {
    root.innerHTML = `<div class="stack">
      <div class="msg info">The browser will ask for microphone access. Audio never leaves this tab.</div>
      <canvas class="wave" height="96"></canvas>
      <div class="rec-live"><span class="rec-dot" hidden></span><b class="clock">00:00</b></div>
      <div class="actions">
        <button class="btn primary start"><i data-lucide="mic"></i> Record</button>
        <button class="btn stop" disabled><i data-lucide="square"></i> Stop</button>
        <button class="btn dl" hidden><i data-lucide="download"></i> Download WebM</button>
        <span class="result-line res"></span>
      </div>
      <audio class="play" controls hidden style="width:100%"></audio>
    </div>`;
    const q = s => root.querySelector(s), canvas = q('.wave');
    let rec, stream, chunks = [], blob, timer, t0, raf, analyser, data;
    const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); q('.clock').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    const loop = () => {
      if (!analyser) return;
      analyser.getByteTimeDomainData(data);
      const f = new Float32Array(data.length); for (let i = 0; i < data.length; i++) f[i] = (data[i] - 128) / 128;
      drawWave(canvas, f, 0, 1);
      raf = requestAnimationFrame(loop);
    };
    q('.start').onclick = async () => {
      q('.res').textContent = ''; q('.dl').hidden = true; q('.play').hidden = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const actx = new (window.AudioContext || window.webkitAudioContext)();
        const src = actx.createMediaStreamSource(stream);
        analyser = actx.createAnalyser(); analyser.fftSize = 1024; src.connect(analyser);
        data = new Uint8Array(analyser.fftSize); loop();
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
        rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        chunks = [];
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          q('.dl').hidden = false; q('.play').hidden = false; q('.play').src = URL.createObjectURL(blob);
          q('.res').innerHTML = `<b class="ok">✓ ${fmtBytes(blob.size)}</b>`;
          q('.rec-dot').hidden = true; q('.start').disabled = false; q('.stop').disabled = true;
          cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop()); analyser = null;
        };
        rec.start(); t0 = Date.now(); timer = setInterval(tick, 250); tick();
        q('.rec-dot').hidden = false; q('.start').disabled = true; q('.stop').disabled = false;
      } catch (e) { q('.res').innerHTML = `<span class="err">${esc(captureBlockedMessage(e))}</span>`; }
    };
    q('.stop').onclick = () => { clearInterval(timer); if (rec && rec.state === 'recording') rec.stop(); };
    q('.dl').onclick = () => blob && download(blob, 'voice.webm');
  }
});
