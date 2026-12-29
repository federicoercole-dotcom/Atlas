/* Atlas · l'orecchio: analisi del suono dal microfono, tutta sul telefono.
   Nessun audio viene registrato, salvato o inviato: si analizzano i campioni in memoria e si buttano.
   API: Ear.start(onFrame) / Ear.stop() ; onFrame riceve {t, rms, f0, midi, cents, chroma, onset}. */
window.Ear = (() => {
  const NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  let ctx = null, stream = null, src = null, an = null, raf = 0, buf = null, fbuf = null, prevRms = 0, lastOnset = -1, onFrame = null;
  const midiOf = f => 69 + 12 * Math.log2(f / 440);
  const nameOf = m => { const r = Math.round(m); return NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1) };
  const pcOf = m => ((Math.round(m) % 12) + 12) % 12;
  /* altezza: autocorrelazione normalizzata (metodo di McLeod semplificato) con interpolazione parabolica */
  function pitch(x, sr) {
    const n = x.length; let rms = 0; for (let i = 0; i < n; i++) rms += x[i] * x[i]; rms = Math.sqrt(rms / n);
    if (rms < 0.012) return { rms, f0: 0, clar: 0 };
    const minLag = Math.floor(sr / 1400), maxLag = Math.floor(sr / 60), nsdf = new Float32Array(maxLag + 1);
    for (let lag = minLag; lag <= maxLag; lag++) { let ac = 0, m = 0; for (let i = 0; i < n - lag; i++) { ac += x[i] * x[i + lag]; m += x[i] * x[i] + x[i + lag] * x[i + lag] } nsdf[lag] = m ? 2 * ac / m : 0 }
    let best = -1, bestV = 0, peaks = [];
    for (let lag = minLag + 1; lag < maxLag; lag++) if (nsdf[lag] > 0 && nsdf[lag] > nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) peaks.push(lag);
    const top = Math.max(0, ...peaks.map(l => nsdf[l])); for (const l of peaks) if (nsdf[l] >= 0.9 * top) { best = l; bestV = nsdf[l]; break }
    if (best < 0 || bestV < 0.6) return { rms, f0: 0, clar: bestV };
    const a = nsdf[best - 1], b = nsdf[best], c = nsdf[best + 1], sh = (a - c) / (2 * (a - 2 * b + c) || 1);
    return { rms, f0: sr / (best + sh), clar: bestV };
  }
  /* cromagramma: energia per ciascuna delle 12 note, da 70 Hz a 2 kHz */
  function chroma(spec, sr, size) {
    const ch = new Float32Array(12), binHz = sr / size;
    for (let k = Math.ceil(70 / binHz); k < Math.min(spec.length, 2000 / binHz); k++) { const mag = Math.pow(10, spec[k] / 20); if (mag < 1e-4) continue; ch[pcOf(midiOf(k * binHz))] += mag * mag }
    const s = Math.hypot(...ch) || 1; for (let i = 0; i < 12; i++) ch[i] /= s; return ch;
  }
  function loop() {
    an.getFloatTimeDomainData(buf); an.getFloatFrequencyData(fbuf);
    const p = pitch(buf, ctx.sampleRate), t = ctx.currentTime;
    // attacco: salto improvviso di energia (con 120 ms di pausa minima tra due attacchi)
    const onset = p.rms > 0.03 && p.rms > prevRms * 1.8 && t - lastOnset > 0.12; if (onset) lastOnset = t; prevRms = prevRms * 0.6 + p.rms * 0.4;
    const midi = p.f0 ? midiOf(p.f0) : null;
    onFrame && onFrame({ t, rms: p.rms, f0: p.f0, midi, name: midi != null ? nameOf(midi) : null, pc: midi != null ? pcOf(midi) : null, cents: midi != null ? Math.round((midi - Math.round(midi)) * 100) : 0, chroma: chroma(fbuf, ctx.sampleRate, an.fftSize), onset });
    raf = requestAnimationFrame(loop);
  }
  /* contesto audio nuovo a ogni ascolto: su iPhone quello già usato può restare muto o fermo dopo che il microfono si spegne.
     Va creato subito, dentro il tocco. resume() a volte non risponde mai: si aspetta al massimo un secondo. */
  let turn = 0;
  const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]);
  async function start(cb) {
    stop(); const mine = ++turn; onFrame = cb;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Il microfono non è disponibile su questo dispositivo');
    const c = ctx = new (window.AudioContext || window.webkitAudioContext)(); wait(c.resume(), 0);
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }) } catch (e) { if (mine === turn) stop(); throw e }
    if (mine !== turn) { s.getTracks().forEach(tr => tr.stop()); return null } // fermato mentre il telefono chiedeva il permesso
    stream = s; if (c.state !== 'running') await wait(c.resume(), 1000); if (mine !== turn) return null;
    src = ctx.createMediaStreamSource(stream); an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0.2; src.connect(an);
    buf = new Float32Array(2048); fbuf = new Float32Array(an.frequencyBinCount); prevRms = 0; lastOnset = -1; loop();
    return ctx;
  }
  function stop() { turn++; cancelAnimationFrame(raf); raf = 0; onFrame = null; try { src && src.disconnect() } catch (e) {} if (stream) stream.getTracks().forEach(tr => tr.stop()); stream = null; src = null; if (ctx) { try { ctx.close().catch(() => {}) } catch (e) {} ctx = null } }
  /* accordi: somiglianza tra il cromagramma e l'impronta di una triade */
  const TRIAD = { maj: [0, 4, 7], min: [0, 3, 7] };
  function chordScore(ch, rootPc, kind) { const tpl = new Float32Array(12); TRIAD[kind].forEach((iv, i) => tpl[(rootPc + iv) % 12] = i === 0 ? 1.2 : 1); const n = Math.hypot(...tpl); let s = 0; for (let i = 0; i < 12; i++) s += ch[i] * tpl[i] / n; return s }
  function bestChord(ch, candidates) { let best = null; for (const c of candidates) { const s = chordScore(ch, c.root, c.kind); if (!best || s > best.s) best = { ...c, s } } return best }
  return { start, stop, nameOf, pcOf, midiOf, bestChord, chordScore, NAMES, get ctx() { return ctx }, _pitch: pitch, _chroma: chroma };
})();
