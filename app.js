"use strict";
// Dengê Kurdî (دەنگی کوردی): hold the button and speak; lift the finger; fix the text; send.
// The microphone stays open while the page is in view, so the recording starts the moment the finger touches the
// button (plus the 0.4 s just before it, for words started with the touch); after the finger is lifted it listens
// 0.2 s more. Our model on the server
// writes the text; only recordings the speaker sends (with consent) are kept.
(() => {
  const APP_VERSION = "web-2026.12.10";
  const SR = 16000, MAX_S = 30, MIN_S = 0.4, GRACE_MS = 200, PREROLL_S = 0.4;
  const LANGS = ["ckb", "kmr", "bad", "sdh", "hac"];
  const NAMES = { ckb: "سۆرانی", kmr: "Kurmancî", bad: "بادینی", sdh: "کوردیی باشووری", hac: "هەورامی" };
  const HINTS = { ckb: "Soranî", kmr: "کورمانجی", bad: "Behdînî", sdh: "فەیلی، کەڵهوڕی، لەکی · Kurdiya Başûr",
                  hac: "Hewramî" };
  const AGES = [["18-29", "18–29"], ["30-49", "30–49"], ["50+", "50+"]];
  const GENDERS = [["female", "ئافرەت · Jin"], ["male", "پیاو · Mêr"]];

  // every word on screen: [Sorani, Kurmanji]
  const W = {
    title: ["دەنگی کوردی", "Dengê Kurdî"],
    waking: ["سێرڤەرەکە ئامادە دەکرێت… تکایە چاوەڕێ بکە", "Server tê amadekirin… ji kerema xwe li bendê be"],
    stopped: ["سێرڤەرەکە ئێستا ڕاوەستاوە. کاتێک دەگەڕێتەوە، ئەم پەڕەیە خۆی ئامادە دەبێت",
              "Server niha sekiniye. Dema ku vegere, ev rûpel bi xwe amade dibe"],
    serverDown: ["سێرڤەرەکە وەڵام ناداتەوە: ", "Server bersiv nade: "],
    pickDialect: ["سەرەتا شێوەزارەکەت هەڵبژێرە", "Pêşî zaravayê xwe hilbijêre"],
    hold: ["پەنجەت لەسەر دوگمەکە ڕابگرە و قسە بکە", "Tiliya xwe li ser bişkokê bihêle û biaxive"],
    speaking: ["قسە بکە… بۆ تەواوبوون پەنجەت هەڵبگرە", "Biaxive… ji bo qedandinê tiliya xwe rake"],
    working: ["دەنووسرێت…", "Tê nivîsandin…"],
    tooShort: ["زۆر کورت بوو. تا قسەکەت تەواو دەبێت پەنجەت لەسەری ڕابگرە",
               "Pir kurt bû. Heta axaftina te biqede tiliya xwe li ser bihêle"],
    maxReached: ["گەیشتە 30 چرکە و تۆمارکردن وەستا", "Gihîşt 30 çirkeyan û tomarkirin sekinî"],
    fixHint: ["ئەگەر نووسینەکە هەڵەیە ڕاستی بکەرەوە، پاشان بینێرە", "Heke nivîs şaş be rast bike, paşê bişîne"],
    fixHintTry: ["ئەمە ئەو شتەیە کە مۆدێلەکە بیستی", "Ev e ya ku model bihîst"],
    emptyHint: ["هیچ نەنووسرا. ئەوەی گوتت خۆت بینووسە", "Tiştek nehat nivîsandin. Ya ku te got tu binivîse"],
    serverError: ["نووسین سەرکەوتوو نەبوو. ئەوەی گوتت خۆت بینووسە یان دووبارە تۆمار بکە",
                  "Nivîsandin bi ser neket. Ya ku te got tu binivîse an dîsa tomar bike"],
    send: ["ناردن", "Bişîne"],
    discard: ["سڕینەوە", "Jê bibe"],
    thanks: ["سوپاس! زیادکرا", "Spas! Hat zêdekirin"],
    queued: ["سوپاس! کاتێک ئینتەرنێت هەبێت دەنێردرێت", "Spas! Dema înternet hebe tê şandin"],
    refused: ["سێرڤەرەکە وەری نەگرت: ", "Server qebûl nekir: "],
    micNeeded: ["بۆ تۆمارکردن ڕێگە بە مایکرۆفۆن بدە", "Ji bo tomarkirinê destûrê bide mîkrofonê"],
    micAllow: ["ڕێگەدان بە مایکرۆفۆن", "Destûra mîkrofonê bide"],
    micDenied: ["ڕێگە بە مایکرۆفۆن نەدرا. لە ڕێکخستنەکانی وێبگەڕەکە ڕێگەی پێ بدە",
                "Destûra mîkrofonê nehat dayîn. Di mîhengên gerokê de destûrê bide"],
    micBusy: ["مایکرۆفۆنەکە کار ناکات (ئەپێکی تر بەکاری دەهێنێت؟)", "Mîkrofon naxebite (sepaneke din bi kar tîne?)"],
    noMic: ["ئەم وێبگەڕە ناتوانێت دەنگ تۆمار بکات. Chrome یان Safari ی نوێ بەکاربهێنە",
            "Ev gerok nikare deng tomar bike. Chrome an Safari ya nû bi kar bîne"],
    tryOnly: ["تەنها تاقیکردنەوە: هیچ شتێک هەڵناگیرێت. بۆ بەشداریکردن لێرە کرتە بکە",
              "Tenê ceribandin: tiştek nayê hilanîn. Ji bo beşdarbûnê li vir bitikîne"],
    keyHint: ["لەسەر کۆمپیوتەر دەتوانیت دوگمەی Space ڕابگریت", "Li ser komputerê dikarî bişkoka Space bihêlî"],
    sent: ["نێردرا", "Hat şandin"],
    minutes: ["خولەک", "deqîqe"],
    waiting: ["چاوەڕێ", "Li bendê"],
    waitingNet: ["کاتێک ئینتەرنێت هەبێت دەنێردرێت", "Dema înternet hebe tê şandin"],
    copied: ["کۆپی کرا", "Hat kopîkirin"],
  };

  const CONSENT = [
    ["rtl", "ئەم ماڵپەڕە قسەکانت دەکاتە نووسین. بۆ ئەمە تۆمارەکەت دەچێت بۆ سێرڤەرەکەمان، بەڵام تەنها ئەو تۆمارانە " +
      "هەڵدەگیرێن کە خۆت دەینێریت.\nئەگەر ڕازی بیت، ئەو تۆمارانەی دەینێریت (دەنگ و نووسینەکەی) بۆ دروستکردنی " +
      "داتایەکی کراوەی دەنگی کوردی بەکاردێن، بە مۆڵەتی CC0: هەموو کەسێک دەتوانێت بە ئازادی بەکاریان بهێنێت، " +
      "تەنانەت بۆ کاری بازرگانیش.\nناو، ژمارەی مۆبایل، شوێن و ناونیشانی IP ت هەڵناگیرێت؛ تەنها ژمارەیەکی هەڕەمەکی " +
      "بۆ ئەم وێبگەڕە، شێوەزارەکەت، و ئەگەر بتەوێت تەمەن و ڕەگەز.\nدەنگی کەسی تر بێ ڕەزامەندی خۆی تۆمار مەکە. " +
      "ئەگەر تەمەنت لە 18 کەمترە، سەرەتا ڕەزامەندی دایک یان باوکت وەربگرە.\nدەتوانیت بێ ناردنیش بەکاری بهێنیت."],
    ["ltr", "Ev malper axaftina te dike nivîs. Ji bo vê tomara te diçe servera me, lê tenê ew tomar tên hilanîn " +
      "ku tu bi xwe dişînî.\nHeke tu razî bî, ew tomarên ku tu dişînî (deng û nivîsa wan) ji bo avakirina " +
      "daneyeke vekirî ya dengê kurdî tên bikaranîn, bi lîsansa CC0: her kes dikare wan bi azadî bi kar bîne, " +
      "ji bo karê bazirganî jî.\nNav, hejmara telefonê, cih û navnîşana IP ya te nayên hilanîn; tenê hejmareke " +
      "rasthatî ji bo vê gerokê, zaravayê te, û heke tu bixwazî temen û zayend.\nDengê kesên din bêyî destûra " +
      "wan tomar neke. Heke tu di bin 18 saliyê de yî, pêşî destûra dê an bavê xwe bistîne.\nTu dikarî bêyî " +
      "şandinê jî bi kar bînî."],
    ["ltr", "This website turns your speech into text. To do that your recording goes to our server, but only " +
      "the recordings you choose to send are kept.\nIf you agree, the recordings you send (the audio and its " +
      "text) are used to build an open Kurdish speech dataset under CC0: anyone may use them freely, including " +
      "commercially.\nWe do not keep your name, phone number, location or IP address; only a random ID for this " +
      "browser, your dialect and, if you want, your age group and gender.\nDo not record other people without " +
      "their permission. If you are under 18, ask a parent first.\nYou can also use the site without sending " +
      "anything."],
  ];
  const ID_NOTE = "بۆ سڕینەوەی تۆمارەکانت، ئەم ID یە بنێرە بۆ ئەو کەسەی بەستەری ئەم ماڵپەڕەی بۆ ناردیت.\n" +
                  "Ji bo jêbirina tomarên xwe, vê ID-yê bişîne kesê ku lînka vê malperê ji te re şand.";

  // ---------------------------------------------------------------- small helpers
  const $ = (id) => document.getElementById(id);
  const latin = (code) => code === "kmr";
  let lang = null;
  const ui = () => (latin(lang) ? 1 : 0);
  const t = (key) => W[key][ui()];
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const store = {
    get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* private mode: forget */ } },
  };
  const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const h = hex(16).split("");
    h[12] = "4";
    h[16] = "89ab"[parseInt(h[16], 16) & 3];
    const s = h.join("");
    return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
  }
  function newId(d = new Date()) {     // yyyyMMdd-HHmmss-SSS-xxxxxx, as the app
    const p = (n, w = 2) => String(n).padStart(w, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}` +
           `${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}-${hex(3)}`;
  }

  // ---------------------------------------------------------------- audio: resample, 16-bit, WAV
  // Band-limited resampling (the microphone gives 44.1 or 48 kHz; the model wants 16 kHz), the same in every
  // browser: a Kaiser-windowed sinc low-pass at 0.95 x the new Nyquist (7.6 kHz for 16 kHz), 800 Hz transition,
  // about 60 dB stopband (about 218 taps at 48 kHz); 512 precomputed fractional phases, each summing to 1.
  const PHASES = 512, kernels = new Map();
  function kernel(from, to) {
    const key = `${from}>${to}`;
    if (kernels.has(key)) return kernels.get(key);
    const ratio = to / from, fc = 0.5 * Math.min(1, ratio) * 0.95;            // cycles per input sample
    const df = 800 / from, atten = 60, beta = 0.1102 * (atten - 8.7);
    const half = Math.ceil((atten - 8) / (2.285 * 2 * Math.PI * df) / 2), width = 2 * half;
    const i0 = (v) => { let s = 1, term = 1; for (let k = 1; k < 40; k++) { term *= (v / (2 * k)) ** 2; s += term; } return s; };
    const i0b = i0(beta), table = new Float32Array((PHASES + 1) * width);
    for (let p = 0; p <= PHASES; p++) {
      const frac = p / PHASES;
      let sum = 0;
      for (let j = 0; j < width; j++) {
        const d = frac + (half - 1 - j);                                      // output position minus input sample
        const r = d / half;
        const win = Math.abs(r) >= 1 ? 0 : i0(beta * Math.sqrt(1 - r * r)) / i0b;
        const a = 2 * Math.PI * fc * d;
        const h = (d === 0 ? 1 : Math.sin(a) / a) * win;
        table[p * width + j] = h;
        sum += h;
      }
      for (let j = 0; j < width; j++) table[p * width + j] /= sum;            // gain 1 at 0 Hz
    }
    const k = { table, half, width };
    kernels.set(key, k);
    return k;
  }
  function resample(x, from, to) {
    if (from === to) return x;
    const { table, half, width } = kernel(from, to);
    const ratio = to / from, n = Math.floor(x.length * ratio), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const c = i / ratio, kf = Math.floor(c), base = Math.round((c - kf) * PHASES) * width, k0 = kf - half + 1;
      let acc = 0;
      if (k0 >= 0 && k0 + width <= x.length) {
        for (let j = 0; j < width; j++) acc += x[k0 + j] * table[base + j];
      } else {
        for (let j = 0; j < width; j++) { const k = k0 + j; if (k >= 0 && k < x.length) acc += x[k] * table[base + j]; }
      }
      out[i] = acc;
    }
    return out;
  }
  function toInt16(x) {
    const o = new Int16Array(x.length);
    for (let i = 0; i < x.length; i++) {
      const v = Math.round(x[i] * 32768);
      o[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v;
    }
    return o;
  }
  function wavBytes(pcm) {             // Int16Array, 16 kHz mono -> WAV file bytes
    const b = new ArrayBuffer(44 + 2 * pcm.length), v = new DataView(b);
    const s = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    s(0, "RIFF"); v.setUint32(4, 36 + 2 * pcm.length, true); s(8, "WAVE"); s(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, SR, true); v.setUint32(28, 2 * SR, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    s(36, "data"); v.setUint32(40, 2 * pcm.length, true);
    for (let i = 0; i < pcm.length; i++) v.setInt16(44 + 2 * i, pcm[i], true);
    return new Uint8Array(b);
  }
  function readWav16(buf) {            // for the test hook: a 16 kHz mono 16-bit WAV -> Int16Array
    const v = new DataView(buf);
    let o = 12;
    while (o + 8 <= v.byteLength) {
      const id = String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
      const size = v.getUint32(o + 4, true);
      if (id === "data") return new Int16Array(buf.slice(o + 8, o + 8 + size));
      o += 8 + size + (size & 1);
    }
    throw new Error("no data chunk");
  }
  function b64(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  // ---------------------------------------------------------------- the microphone (push to talk)
  const mic = { state: "none", ctx: null, stream: null, src: null, node: null, sink: null, rate: 48000,
                ring: null, ringPos: 0, ringFull: false, on: false, chunks: [], n: 0, stopAt: 0, level: 0 };

  function ringPush(f) {
    const r = mic.ring;
    if (!r) return;
    for (let i = 0; i < f.length; i++) {
      r[mic.ringPos++] = f[i];
      if (mic.ringPos === r.length) { mic.ringPos = 0; mic.ringFull = true; }
    }
  }
  function ringTake() {                // the last PREROLL_S seconds before the touch, oldest first
    const r = mic.ring;
    if (!r) return new Float32Array(0);
    let out;
    if (mic.ringFull) {
      out = new Float32Array(r.length);
      out.set(r.subarray(mic.ringPos));
      out.set(r.subarray(0, mic.ringPos), r.length - mic.ringPos);
    } else {
      out = r.slice(0, mic.ringPos);
    }
    mic.ringPos = 0;
    mic.ringFull = false;
    return out;
  }
  function onFrames(f) {
    let s = 0;
    for (let i = 0; i < f.length; i++) s += f[i] * f[i];
    mic.level = Math.max(0, Math.min(1, (10 * Math.log10(s / Math.max(1, f.length) + 1e-10) + 60) / 50));
    if (!mic.on) { ringPush(f); return; }
    mic.chunks.push(f);
    mic.n += f.length;
    if (mic.stopAt) { if (performance.now() >= mic.stopAt) finishCapture(false); }
    else if (mic.n >= MAX_S * mic.rate) finishCapture(true);
  }
  function resumeAudio() { if (mic.ctx && mic.ctx.state !== "running") mic.ctx.resume().catch(() => {}); }
  const micLive = () => mic.fake || !!(mic.stream && mic.stream.active && mic.ctx && mic.ctx.state !== "closed");
  function closeMic() {
    try { if (mic.stream) mic.stream.getTracks().forEach((tr) => tr.stop()); } catch (e) { /* gone */ }
    try { if (mic.ctx) mic.ctx.close(); } catch (e) { /* gone */ }
    Object.assign(mic, { ctx: null, stream: null, src: null, node: null, sink: null, ring: null, on: false,
                         chunks: [], n: 0, stopAt: 0, fake: false });
    if (mic.state === "on") mic.state = "none";
  }
  async function buildGraph(ctx, source) {   // source -> tap (worklet) -> silent sink; the tap feeds onFrames
    mic.ctx = ctx;
    mic.rate = ctx.sampleRate;
    mic.ring = new Float32Array(Math.round(PREROLL_S * mic.rate));
    mic.ringPos = 0;
    mic.ringFull = false;
    mic.src = source;
    mic.sink = ctx.createGain();
    mic.sink.gain.value = 0;                                     // silent: the tap only has to be pulled
    mic.sink.connect(ctx.destination);
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      await ctx.audioWorklet.addModule("mic-worklet.js");
      mic.node = new AudioWorkletNode(ctx, "dengi-tap", { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1,
                                                          channelCountMode: "explicit", channelInterpretation: "speakers" });
      mic.node.port.onmessage = (e) => onFrames(e.data);
    } else {
      mic.node = ctx.createScriptProcessor(2048, 1, 1);
      mic.node.onaudioprocess = (e) => onFrames(new Float32Array(e.inputBuffer.getChannelData(0)));
    }
    source.connect(mic.node);
    mic.node.connect(mic.sink);
  }
  async function openMic(fromGesture) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
        !(window.AudioContext || window.webkitAudioContext)) { mic.state = "unsupported"; refresh(); return false; }
    if (micLive()) {
      if (fromGesture) resumeAudio();
      return true;
    }
    if (mic.state === "asking") return false;                    // already being opened
    closeMic();
    mic.state = "asking";
    refresh();
    try {
      mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false,
                                                                        noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      mic.state = e && (e.name === "NotAllowedError" || e.name === "SecurityError") ? "denied" : "busy";
      refresh();
      return false;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      await buildGraph(ctx, ctx.createMediaStreamSource(mic.stream));
      mic.stream.getAudioTracks().forEach((tr) => tr.addEventListener("ended", () => {
        if (mic.on) finishCapture(false);
        closeMic();
        mic.state = "busy";
        refresh();
      }));
      if (fromGesture) resumeAudio();
      mic.state = "on";
      store.set("mic_ok", "1");
      refresh();
      return true;
    } catch (e) {
      closeMic();
      mic.state = "busy";
      refresh();
      return false;
    }
  }
  function startCapture() {
    const pre = ringTake();
    mic.chunks = pre.length ? [pre] : [];
    mic.n = pre.length;
    mic.stopAt = 0;
    mic.on = true;
  }
  function stopCapture() {
    if (mic.on && !mic.stopAt) mic.stopAt = performance.now() + GRACE_MS;
    setTimeout(() => { if (mic.on) finishCapture(false); }, GRACE_MS + 700);   // frames stopped coming
  }
  function finishCapture(hitMax) {
    if (!mic.on) return;
    mic.on = false;
    mic.stopAt = 0;
    const chunks = mic.chunks, n = mic.n, rate = mic.rate;
    mic.chunks = [];
    mic.n = 0;
    onCaptured(chunks, n, rate, hitMax);
  }

  // ---------------------------------------------------------------- the server
  // The page may be on another site than the server (GitHub Pages + the server behind a tunnel): config.json next to
  // the page gives the server's address, and is read again when the server stops answering (the address can move).
  let API = "", configAt = 0;
  async function loadConfig(force) {
    if (!force && Date.now() - configAt < 20000) return;
    configAt = Date.now();
    try {
      const r = await fetch(`config.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;                                          // no config: the server is this site
      const c = await r.json();
      if (c && typeof c.api === "string" && /^https:\/\/[^\s/]+$/.test(c.api.replace(/\/+$/, ""))) API = c.api.replace(/\/+$/, "");
    } catch (e) { /* no config: same site */ }
  }
  async function api(path, opts = {}, ms = 30000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    const url = API ? `${API}/${path}` : path;
    try {
      const r = await fetch(url, Object.assign({}, opts, { signal: ctl.signal, cache: "no-store" }));
      let data = null;
      try { data = await r.json(); } catch (e) { /* not JSON */ }
      if (!r.ok && r.status >= 502 && path !== "api/health") checkSoon(1000);   // is the server still there?
      return { ok: r.ok, status: r.status, data, error: data && data.error ? String(data.error) : r.ok ? null : `HTTP ${r.status}` };
    } catch (e) {
      if (navigator.onLine !== false) loadConfig(false);           // the server may have a new address
      if (path !== "api/health") checkSoon(1000);
      return { ok: false, status: 0, data: null,
               error: navigator.onLine === false ? "offline" : e && e.name === "AbortError" ? "timeout" : "network" };
    } finally {
      clearTimeout(timer);
    }
  }

  // recordings the speaker sent, waiting for the internet (they stay in this browser until they are delivered)
  const outbox = {
    db: null,
    open() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) { reject(new Error("no IndexedDB")); return; }
        const r = indexedDB.open("dengi-kurdi", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("outbox", { keyPath: "id" });
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    },
    async run(mode, fn) {
      if (!this.db) this.db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction("outbox", mode);
        const req = fn(tx.objectStore("outbox"));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    },
    put(p) { return this.run("readwrite", (s) => s.put(p)); },
    del(id) { return this.run("readwrite", (s) => s.delete(id)); },
    all() { return this.run("readonly", (s) => s.getAll()); },
    count() { return this.run("readonly", (s) => s.count()); },
    clear() { return this.run("readwrite", (s) => s.clear()); },
  };

  // ---------------------------------------------------------------- state
  let state = "ready";                 // ready | rec | busy
  let reviewing = false, recLang = null, pcm16 = null, modelText = "", hitMax = false, notice = null;
  let serverReady = false, serverInfo = null, serverErr = null, waiting = 0, timing = null;
  let pressAt = 0, smooth = 0, flushing = false, flushTimer = null;
  const el = {};

  // ---------------------------------------------------------------- push to talk
  async function pressed() {
    if (state !== "ready") return;
    notice = null;
    if (!serverReady) { refresh(); return; }
    if (!lang) { chooseLang(await askDialect()); return; }
    if (mic.state !== "on" || !micLive()) { await openMic(true); return; }
    resumeAudio();
    reviewing = false;                 // a new recording replaces one that was not sent
    pcm16 = null;
    modelText = "";
    el.transcript.value = "";
    el.transcript.blur();
    recLang = lang;
    hitMax = false;
    pressAt = performance.now();
    startCapture();
    state = "rec";
    if (navigator.vibrate) navigator.vibrate(15);
    tick();
    refresh();
  }
  function released() {
    if (state !== "rec") return;
    if (navigator.vibrate) navigator.vibrate(10);
    stopCapture();
    state = "busy";
    refresh();
  }
  function tick() {
    if (state !== "rec") { el.timer.textContent = ""; el.mic.style.setProperty("--level", "0"); return; }
    const ms = performance.now() - pressAt;
    el.timer.textContent = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")} / 0:${MAX_S}`;
    smooth += (mic.level - smooth) * 0.4;
    el.mic.style.setProperty("--level", smooth.toFixed(3));
    requestAnimationFrame(tick);
  }
  async function onCaptured(chunks, n, rate, max) {
    state = "busy";
    refresh();
    const x = new Float32Array(n);
    let o = 0;
    for (const c of chunks) { x.set(c, o); o += c.length; }
    if (window.dengiTest) window.dengiTest.lastRaw = { x, rate };          // test mode only: the raw capture
    const y = resample(x, rate, SR);
    if (y.length < MIN_S * SR) { state = "ready"; notice = t("tooShort"); refresh(); return; }
    hitMax = max;
    if (max) toast(t("maxReached"));
    await review(toInt16(y));
  }
  async function review(pcm) {
    pcm16 = pcm;
    state = "busy";
    refresh();
    const t0 = performance.now();
    const r = await api(`api/transcribe?lang=${encodeURIComponent(recLang)}`,
                        { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wavBytes(pcm) }, 90000);
    modelText = r.ok && r.data ? norm(r.data.text) : "";
    timing = { seconds: pcm.length / SR, ms: Math.round(performance.now() - t0), server_ms: r.ok && r.data ? r.data.ms : null };
    state = "ready";
    reviewing = true;
    notice = r.ok ? null : `${t("serverError")} (${r.error})`;
    el.transcript.value = modelText;
    refresh();
  }

  // ---------------------------------------------------------------- send / discard / deliver
  function clearReview() {
    reviewing = false;
    pcm16 = null;
    modelText = "";
    notice = null;
    el.transcript.value = "";
    el.transcript.blur();
  }
  async function send() {
    if (!reviewing || !pcm16 || store.get("consent") !== "yes") return;
    const text = norm(el.transcript.value);
    if (!text) return;
    const p = { id: newId(), device: store.get("device"), lang: recLang, text, model_text: modelText,
                edited: text !== modelText, consent: "CC0-1.0", consent_version: 1, age_group: store.get("age", ""),
                gender: store.get("gender", ""), app_version: APP_VERSION, hit_30s_limit: hitMax,
                seconds: pcm16.length / SR, audio_b64: b64(wavBytes(pcm16)) };
    const l = latin(recLang) ? 1 : 0;
    clearReview();
    refresh();
    const r = await deliver(p);
    toast(r === "sent" ? W.thanks[l] : r === "queued" ? W.queued[l] : W.refused[l] + r);
  }
  async function deliver(p) {
    const r = await api("api/submit", { method: "POST", headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify(p) }, 60000);
    if (r.ok) {
      store.set("sent", Number(store.get("sent", "0")) + 1);
      store.set("sent_s", Number(store.get("sent_s", "0")) + (p.seconds || 0));
      await outbox.del(p.id).catch(() => {});
      await refreshWaiting();
      return "sent";
    }
    if (r.status >= 400 && r.status < 500 && ![408, 425, 429].includes(r.status)) {   // refused: never retried
      await outbox.del(p.id).catch(() => {});
      await refreshWaiting();
      return r.error || `HTTP ${r.status}`;
    }
    try { await outbox.put(p); } catch (e) { return r.error || "network"; }
    await refreshWaiting();
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 60000);
    return "queued";
  }
  async function flush() {
    if (flushing || !serverReady || store.get("consent") !== "yes") return;
    flushing = true;
    try {
      const items = (await outbox.all()).sort((a, b) => (a.id < b.id ? -1 : 1));
      for (const p of items) if ((await deliver(p)) === "queued") break;
    } catch (e) {
      /* no IndexedDB */
    } finally {
      flushing = false;
      await refreshWaiting();
    }
  }
  async function refreshWaiting() {
    try { waiting = await outbox.count(); } catch (e) { waiting = 0; }
    refreshFooter();
  }

  // ---------------------------------------------------------------- dialogs
  function modal(id, setup, cancelable) {
    return new Promise((resolve) => {
      const d = $(id);
      const close = (v) => {
        if (typeof d.close === "function" && d.open) d.close(); else d.removeAttribute("open");
        resolve(v);
      };
      setup(close, d);
      d.oncancel = (e) => { if (cancelable) close(null); else e.preventDefault(); };
      if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
      d.tabIndex = -1;                                  // start at the top (the text), not on the first button
      d.focus({ preventScroll: true });
      d.scrollTop = 0;
    });
  }
  const anyDialogOpen = () => document.querySelector("dialog[open]") !== null;
  function askConsent() {
    return modal("dlg-consent", (close) => {
      const box = $("consent-text");
      box.textContent = "";
      for (const [dir, text] of CONSENT) {
        const p = document.createElement("p");
        p.dir = dir;
        p.textContent = text;
        box.append(p);
      }
      $("consent-yes").onclick = () => close(true);
      $("consent-no").onclick = () => close(false);
    }, false);
  }
  function askDialect() {
    return modal("dlg-dialect", (close) => {
      const list = $("dialect-list");
      list.textContent = "";
      for (const code of LANGS) {
        const b = document.createElement("button");
        b.type = "button";
        b.dir = latin(code) ? "ltr" : "rtl";
        b.textContent = NAMES[code];
        const small = document.createElement("small");
        small.textContent = HINTS[code];
        b.append(small);
        b.onclick = () => close(code);
        list.append(b);
      }
    }, !!lang);
  }
  function askAbout() {
    let age = store.get("age", ""), gender = store.get("gender", "");
    return modal("dlg-about", (close) => {
      const fill = (boxId, items, get, set) => {
        const box = $(boxId);
        box.textContent = "";
        for (const [code, label] of items) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chip";
          b.textContent = label;
          if (/^[0-9]/.test(label)) b.dir = "ltr";            // "18–29" stays 18–29 in right-to-left text
          b.setAttribute("aria-pressed", String(get() === code));
          b.onclick = () => {
            set(get() === code ? "" : code);
            for (const c of box.children) c.setAttribute("aria-pressed", String(c === b && get() === code));
          };
          box.append(b);
        }
      };
      fill("ages", AGES, () => age, (v) => { age = v; });
      fill("genders", GENDERS, () => gender, (v) => { gender = v; });
      $("about-done").onclick = () => { store.set("age", age); store.set("gender", gender); store.set("asked_about", "1"); close(true); };
      $("about-skip").onclick = () => { store.set("asked_about", "1"); close(false); };
    }, false);
  }
  function showInfo() {
    const l = ui(), consent = store.get("consent") === "yes", device = store.get("device", "");
    const lines = [consent ? "✓ CC0" : "✗ " + t("tryOnly"), footerText()];
    if (device) lines.push("", "ID: " + device, ID_NOTE);
    const m = serverInfo || {};
    lines.push("", `model ${m.model || "?"} · sherpa-onnx ${m.sherpa_onnx || "?"} · server ${m.server || "?"} · ${APP_VERSION}`);
    return modal("dlg-info", (close) => {
      $("info-text").textContent = lines.join("\n");
      $("info-text").dir = l ? "ltr" : "rtl";
      $("info-copy").hidden = !device;
      $("info-copy").onclick = async () => {
        try { await navigator.clipboard.writeText(device); toast(t("copied")); } catch (e) { /* no clipboard */ }
      };
      $("info-consent").onclick = async () => { close(null); agree(await askConsent()); };
      $("info-close").onclick = () => close(null);
    }, true);
  }
  function agree(yes) {
    const was = store.get("consent") === "yes";
    store.set("consent", yes ? "yes" : "no");
    store.set("consent_at", new Date().toISOString());
    if (yes && !store.get("device")) store.set("device", uuid());
    if (!yes && was) outbox.clear().catch(() => {}).then(refreshWaiting);   // taken back: unsent ones are deleted
    refresh();
    if (yes) flush();
  }
  function chooseLang(code) {
    if (!LANGS.includes(code) || state !== "ready") return;
    lang = code;
    store.set("lang", code);
    notice = null;
    refresh();
  }

  // ---------------------------------------------------------------- what the screen shows
  function footerText() {
    const l = ui(), min = (Number(store.get("sent_s", "0")) / 60).toFixed(1);
    let s = `${W.sent[l]}: ${store.get("sent", "0")} (${min} ${W.minutes[l]})`;
    if (waiting > 0) s += ` · ${W.waiting[l]}: ${waiting}\n${W.waitingNet[l]}`;
    return s;
  }
  function refreshFooter() { if (el.footer) el.footer.textContent = footerText(); }
  function refresh() {
    const l = ui(), consent = store.get("consent") === "yes", r = document.documentElement;
    r.lang = l ? "ku" : "ckb";
    r.dir = l ? "ltr" : "rtl";
    el.title.textContent = W.title[l];
    el.subtitle.textContent = W.title[1 - l];
    for (const b of el.chips.children) b.setAttribute("aria-pressed", String(b.dataset.code === lang));
    let mode, hint;
    if (state === "rec") { mode = "rec"; hint = t("speaking"); }
    else if (state === "busy") { mode = "busy"; hint = t("working"); }
    else if (!serverReady) { mode = "off"; hint = serverErr ? t("serverDown") + serverErr : longDown() ? t("stopped") : t("waking"); }
    else if (!lang) { mode = "off"; hint = t("pickDialect"); }
    else if (mic.state === "unsupported") { mode = "off"; hint = t("noMic"); }
    else if (mic.state === "denied") { mode = "off"; hint = t("micDenied"); }
    else if (mic.state === "busy") { mode = "off"; hint = t("micBusy"); }
    else if (mic.state !== "on" && !reviewing) { mode = "off"; hint = t("micNeeded"); }
    else if (reviewing) {
      mode = mic.state === "on" ? "idle" : "off";
      hint = notice || (!norm(el.transcript.value) ? t("emptyHint") : consent ? t("fixHint") : t("fixHintTry"));
    } else { mode = "idle"; hint = notice || t("hold"); }
    el.mic.className = `mic ${mode}`;
    el.status.textContent = hint;
    el.allow.hidden = !(serverReady && lang && state === "ready" && mic.state !== "on" && mic.state !== "unsupported");
    el.allow.textContent = t("micAllow");
    el.transcript.readOnly = !reviewing;
    el.transcript.dir = latin(reviewing ? recLang : lang) ? "ltr" : "rtl";
    el.review.hidden = !reviewing;
    const rl = latin(recLang || lang) ? 1 : 0;
    el.send.textContent = W.send[rl];
    el.discard.textContent = W.discard[rl];
    el.send.hidden = !consent;
    el.send.disabled = !norm(el.transcript.value);
    el.tryonly.hidden = store.get("consent") !== "no";
    el.tryonly.textContent = t("tryOnly");
    el.keyhint.textContent = matchMedia("(hover: hover) and (pointer: fine)").matches ? t("keyHint") : "";
    refreshFooter();
    if (timing) {
      const m = serverInfo || {};
      el.details.textContent = `${timing.seconds.toFixed(1)} s · ${timing.ms} ms (server ${timing.server_ms ?? "?"} ms) · ` +
        `mic ${Math.round(mic.rate)} Hz · ${m.model || "?"} · sherpa-onnx ${m.sherpa_onnx || "?"} · ${APP_VERSION}`;
    }
  }
  let toastTimer = null;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2800);
  }

  // The server (our laptop) is checked every minute while it answers, so a power or internet cut there is noticed;
  // every 3 s while it is starting; and every 15 s once it has been away for 45 s ("stopped now"). It comes back by
  // itself: no reload needed.
  let healthTimer = null, downSince = 0;
  function checkSoon(ms) { clearTimeout(healthTimer); healthTimer = setTimeout(health, ms); }
  const longDown = () => !serverReady && downSince > 0 && Date.now() - downSince > 45000;
  async function health() {
    clearTimeout(healthTimer);
    if (!serverReady) await loadConfig(false);
    const r = await api("api/health", {}, 15000);
    if (r.ok && r.data && r.data.ready) {
      const was = serverReady;
      serverReady = true;
      serverInfo = r.data;
      serverErr = null;
      downSince = 0;
      refresh();
      if (!was) flush();
      checkSoon(60000);
      return;
    }
    serverReady = false;
    if (!downSince) downSince = Date.now();
    // no answer or a gateway error (5xx) is "starting / away"; our own error message is shown as it is
    const away = !r.ok && (r.status === 0 || r.status >= 502);
    serverErr = r.ok && r.data && r.data.error ? r.data.error : r.ok || away ? null : r.error;
    refresh();
    checkSoon(serverErr ? 10000 : longDown() ? 15000 : 3000);
  }

  // ---------------------------------------------------------------- start
  async function start() {
    for (const id of ["title", "subtitle", "chips", "status", "transcript", "review", "send", "discard", "mic", "timer",
                      "allow", "keyhint", "tryonly", "footer", "details", "toast"]) el[id] = $(id);
    lang = LANGS.includes(store.get("lang")) ? store.get("lang") : null;
    for (const code of LANGS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = NAMES[code];
      b.dataset.code = code;
      b.onclick = () => chooseLang(code);
      el.chips.append(b);
    }
    el.title.onclick = showInfo;
    el.footer.onclick = () => { el.details.hidden = !el.details.hidden; };
    el.tryonly.onclick = async () => agree(await askConsent());
    el.allow.onclick = () => openMic(true);
    el.send.onclick = send;
    el.discard.onclick = () => { clearReview(); refresh(); };
    el.transcript.addEventListener("input", refresh);

    const m = el.mic;
    m.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      try { m.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
      pressed();
    });
    m.addEventListener("pointerup", (e) => { e.preventDefault(); released(); });
    m.addEventListener("pointercancel", released);
    m.addEventListener("lostpointercapture", released);
    m.addEventListener("contextmenu", (e) => e.preventDefault());
    m.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.repeat) { e.preventDefault(); pressed(); } });
    m.addEventListener("keyup", (e) => { if (e.key === "Enter") { e.preventDefault(); released(); } });
    document.addEventListener("keydown", (e) => {
      if (e.code !== "Space" || e.repeat || anyDialogOpen() || document.activeElement === el.transcript) return;
      e.preventDefault();
      pressed();
    });
    document.addEventListener("keyup", (e) => {
      if (e.code !== "Space" || document.activeElement === el.transcript) return;
      e.preventDefault();
      released();
    });
    document.addEventListener("pointerdown", resumeAudio, true);   // any tap wakes the audio (iPhone)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (state === "rec") released();
        closeMic();                                                 // the microphone is free while away
      } else if (store.get("mic_ok")) {
        openMic(false);
      }
      refresh();
    });
    window.addEventListener("online", flush);

    refresh();
    await loadConfig(true);
    health();
    refreshWaiting();
    if (store.get("consent") === null) agree(await askConsent());
    if (!lang) chooseLang(await askDialect());
    if (store.get("consent") === "yes" && !store.get("asked_about")) await askAbout();
    let granted = !!store.get("mic_ok");
    try {
      if (navigator.permissions) granted = granted || (await navigator.permissions.query({ name: "microphone" })).state === "granted";
    } catch (e) { /* Firefox has no "microphone" permission name */ }
    if (granted) openMic(false);
    refresh();

    if (new URLSearchParams(location.search).has("test")) {      // for our own tests: a WAV file instead of the mic
      window.dengiTest = {
        async feed(url) {
          if (state !== "ready" || !lang) throw new Error(`not ready (${state}, ${lang})`);
          const pcm = readWav16(await (await fetch(url)).arrayBuffer());
          reviewing = false;
          recLang = lang;
          hitMax = false;
          await review(pcm);
          return { text: modelText, notice };
        },
        // the whole recording path with a WAV playing into the microphone's graph: press after pressMs, lift at the end
        async captureFrom(url, pressMs = 300) {
          if (state !== "ready" || !lang) throw new Error(`not ready (${state}, ${lang})`);
          closeMic();
          const AC = window.AudioContext || window.webkitAudioContext;
          const ctx = new AC();
          await ctx.resume();
          const buf = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
          const src = ctx.createBufferSource();
          src.buffer = buf;
          await buildGraph(ctx, src);
          mic.fake = true;
          mic.state = "on";
          refresh();
          src.start();
          const started = performance.now();
          await new Promise((r) => setTimeout(r, pressMs));
          const pressedAt = performance.now() - started;
          await pressed();
          await new Promise((r) => setTimeout(r, Math.max(0, 1000 * buf.duration - (performance.now() - started))));
          const releasedAt = performance.now() - started;
          released();
          while (state !== "ready") await new Promise((r) => setTimeout(r, 50));
          return { text: modelText, notice, captured_s: pcm16 ? pcm16.length / SR : 0, clip_s: buf.duration,
                   pressed_s: pressedAt / 1000, released_s: releasedAt / 1000, rate: mic.rate, ctx: ctx.state };
        },
        info: () => ({ state, reviewing, lang, recLang, consent: store.get("consent"), device: store.get("device"),
                       waiting, sent: store.get("sent", "0"), serverReady, mic: mic.state, text: el.transcript.value }),
        resample, toInt16, wavBytes, readWav16, newId, uuid, flush,
      };
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
