// Video -> TI-Nspire .tns im Browser. Gemeinsam fuer index.html (Artifact) und web/index.html (Webseite).
// Gleiches Format wie video2tns.py + make_tns.py; Player = player.lua.
(() => {
const SW = 318, SH = 212, MAX_PX = 30000;
const ALPHA = []; for (let c = 35; c <= 102; c++) if (c !== 93) ALPHA.push(c);   // 67 Zeichen wie player.lua
const SKIP = 64, SKIPL = 65, RUN = 66;
const hex = s => Uint8Array.from(s.match(/../g), h => parseInt(h, 16));
const HDR = hex('0fced8d28106865b99dda23dd9e94bd431bb50b64db32924706049381c30f899004b9264e458e6bc');
const DOC = hex('0fced8d28106865b4a4ac5cea916f2d51da82f6e0022f2f0c1a606774d7ea6c03af05c74baaa4460cd58e670d740f69c17dcf09477bfcadef70209c962b15def22fa5137a0819148e1834dad08312dd0d3e32d60ab13c2982bed395b092439922f0c7a4c9574913b0cf460cc7327cb077e7fa91787e2aca23bcca0c4e38e89f0c0519fc2bece2845c3d41190a6ec53a0fb5b466b41ade953bb97dbb1d268e2f6360f2636759be91f48ade92967005819c3c01276a04a73f3b1d30918d606dd9724533e22a4fb82507b7c12884e7d4180fe72922987e85c5672ff29168c425b8b9ba7d2086dd398ff91a99ef393a82e1cb2a96b6adff6ce2d1517ce6ec04f9a9c0edf198d2dfa699f11d22012e07914044e628f0a2a18725a8b80b33c9bd567594b514de0c33828c3dccd3922128c4055');
const LUAH = hex('54495843303130302d312e303f3e3c70726f6220786d6c6e733d2275726e3a54492e50a85f5b1f0a22207665723d22312e30222070626e616d653d22223e3c73796d3e0e013c6361726420636c61793d2230222068313d22f10000ff222068323d22f10000ff222077313d22f10000ff222077323d22f10000ff223e3c697344756d6d79436172643e300e033c666c61673e300e043c7764677420786d6c6e733a73633d2275726e3a54492e53ac84f22a4170702220747970653d2254492e53ac84f22a41707022207665723d22312e30223e3c73633a6d466c6167733e300e063c73633a76616c75653e2d310e073c73633a7363726970742076657273696f6e3d22353132222069643d2230223e3c215b43444154415b');
const LUAF = hex('5d5d3e0e080e050e020e00');

/* ---------- DES / TI-Dokumentverschluesselung (wie make_tns.py) ---------- */
const IP=[58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];
const FP=[40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];
const E=[32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,24,25,26,27,28,29,28,29,30,31,32,1];
const P=[16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];
const PC1=[57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];
const PC2=[14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];
const ROT=[1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
const S=[
[14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7,0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8,4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0,15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13],
[15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10,3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5,0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15,13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9],
[10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8,13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1,13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7,1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12],
[7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15,13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9,10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4,3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14],
[2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9,14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6,4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14,11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3],
[12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11,10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8,9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6,4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13],
[4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1,13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6,1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2,6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12],
[13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7,1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2,7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8,2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]];
const bitsOf = by => { const b = []; for (const x of by) for (let i = 7; i >= 0; i--) b.push(x >> i & 1); return b; };
const bytesOf = bi => { const o = new Uint8Array(bi.length / 8); bi.forEach((v, i) => o[i >> 3] |= v << (7 - (i & 7))); return o; };
function subkeys(key) {
  const kb = bitsOf(key), k = PC1.map(t => kb[t - 1]); let C = k.slice(0, 28), D = k.slice(28); const ks = [];
  for (const s of ROT) { C = C.slice(s).concat(C.slice(0, s)); D = D.slice(s).concat(D.slice(0, s)); const CD = C.concat(D); ks.push(PC2.map(t => CD[t - 1])); }
  return ks;
}
function des(block, ks) {
  const b = bitsOf(block), v = IP.map(t => b[t - 1]); let L = v.slice(0, 32), R = v.slice(32);
  for (const k of ks) {
    const x = E.map((t, i) => R[t - 1] ^ k[i]), o = [];
    for (let i = 0; i < 8; i++) {
      const s = x.slice(6 * i, 6 * i + 6), val = S[i][(s[0] * 2 + s[5]) * 16 + s[1] * 8 + s[2] * 4 + s[3] * 2 + s[4]];
      o.push(val >> 3 & 1, val >> 2 & 1, val >> 1 & 1, val & 1);
    }
    const f = P.map(t => o[t - 1]); [L, R] = [R, L.map((q, i) => q ^ f[i])];
  }
  const RL = R.concat(L); return bytesOf(FP.map(t => RL[t - 1]));
}
const toHex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
if (toHex(des(hex('0123456789ABCDEF'), subkeys(hex('133457799BBCDFF1')))) !== '85e813540f0ab405') throw new Error('DES kaputt');
let KS = null;
function keystream() {   // wiederholt sich nach 1024 Bloecken = 8 KB
  if (KS) return KS;
  const K1 = subkeys(hex('16A7A73268A7BA73')), K2 = subkeys(hex('D9A886A434459410')).reverse(), K3 = subkeys(hex('3D808CB5DFB3806B'));
  KS = new Uint8Array(8192);
  for (let i = 0; i < 1024; i++) {
    const iv = new Uint8Array(8); new DataView(iv.buffer).setUint32(4, (0x6FE21307 + i) >>> 0, true);
    KS.set(des(des(des(iv, K1), K2), K3), i * 8);
  }
  return KS;
}
function doccrypt(buf) { const ks = keystream(), o = new Uint8Array(buf); for (let i = 0; i < o.length; i++) o[i] ^= ks[i & 8191]; return o; }
async function deflateRaw(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (const b of u8) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function le(fmt, ...vals) {   // H = 2 Byte, I = 4 Byte, little endian
  const o = new Uint8Array([...fmt].reduce((s, f) => s + (f === 'H' ? 2 : 4), 0)), d = new DataView(o.buffer); let p = 0;
  [...fmt].forEach((f, i) => { if (f === 'H') { d.setUint16(p, vals[i], true); p += 2; } else { d.setUint32(p, vals[i] >>> 0, true); p += 4; } });
  return o;
}
const enc = new TextEncoder();
function tiZip(entries) {   // wie make_tns.build: Methode 0xD = gespeichert
  const out = [], cd = []; let off = 0;
  entries.forEach(([name, data], i) => {
    const nb = enc.encode(name), crc = crc32(data);
    const magic = i === 0 ? enc.encode('*TIMLP0500') : hex('504b0304');
    const part = cat(magic, le('HHHIIIIHH', 20, 0, 0xD, 0, crc, data.length, data.length, nb.length, 0), nb, data);
    cd.push(cat(hex('504b0102'), le('HHHHIIIIHHHHHII', 0, 20, 0, 0xD, 0, crc, data.length, data.length, nb.length, 0, 0, 0, 0, 0, off), nb));
    out.push(part); off += part.length;
  });
  const cdb = cat(...cd);
  return cat(...out, cdb, enc.encode('TIPD'), le('HHHHIIH', 0, 0, entries.length, entries.length, cdb.length, off, 0));
}
async function makeTns(lua) {
  const src = enc.encode(lua.replaceAll(']]>', ']]]]><![CDATA[>'));
  const prob = cat(HDR, doccrypt(await deflateRaw(cat(LUAH, src, LUAF))));
  return tiZip([['Document.xml', DOC], ['Problem1.xml', prob]]);
}
function plainZip(name, data) {   // normales ZIP, ungepackt, fuer den Download
  const nb = enc.encode(name), crc = crc32(data);
  const lh = cat(hex('504b0304'), le('HHHHHIIIHH', 20, 0x800, 0, 0, 0x21, crc, data.length, data.length, nb.length, 0), nb);
  const cd = cat(hex('504b0102'), le('HHHHHHIIIHHHHHII', 20, 20, 0x800, 0, 0, 0x21, crc, data.length, data.length, nb.length, 0, 0, 0, 0, 0, 0), nb);
  return cat(lh, data, cd, hex('504b0506'), le('HHHHIIH', 0, 0, 1, 1, cd.length, lh.length + data.length, 0));
}

/* ---------- Video -> Codes (wie video2tns.py) ---------- */
function fit(w, h, coarser) {
  const size = z => { const f = Math.min(SW / (z * w), SH / (z * h)); return [Math.max(2, Math.floor(w * f)), Math.max(2, Math.floor(h * f))]; };
  let z = [1, 2, 3, 4, 5].find(z => { const [a, b] = size(z); return a * b <= MAX_PX || z === 5; });
  if (coarser) z = Math.min(z + 1, 6);
  return [...size(z), z];
}
function palette(frames, k) {   // Median-Cut ueber Stichproben, dann 5-Bit-Farben + Nachschlagetabelle
  const pick = [], nF = Math.min(frames.length, 60);
  for (let i = 0; i < nF; i++) {
    const f = frames[Math.floor(i * (frames.length - 1) / Math.max(1, nF - 1))], step = Math.max(1, Math.floor(f.length / 3 / 2000));
    for (let p = 0; p < f.length; p += 3 * step) pick.push([f[p], f[p + 1], f[p + 2]]);
  }
  let boxes = [pick];
  while (boxes.length < k) {
    let best = -1, bi = -1, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { lo = Math.min(lo, p[c]); hi = Math.max(hi, p[c]); } if (hi - lo > best) { best = hi - lo; bi = i; bc = c; } } });
    if (best <= 0) break;
    const b = boxes[bi].sort((x, y) => x[bc] - y[bc]), m = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  const seen = new Set(), pal = [];
  for (const b of boxes) {
    const c = [0, 1, 2].map(i => { const v = Math.round(b.reduce((s, p) => s + p[i], 0) / b.length); return (v >> 3) << 3 | v >> 5; });
    const key = c.join(); if (!seen.has(key)) { seen.add(key); pal.push(c); }
  }
  const lut = new Uint8Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    let bd = 1e9, bj = 0;
    pal.forEach((c, j) => { const d = (r * 8 + 4 - c[0]) ** 2 + (g * 8 + 4 - c[1]) ** 2 + (b * 8 + 4 - c[2]) ** 2; if (d < bd) { bd = d; bj = j; } });
    lut[r * 1024 + g * 32 + b] = bj;
  }
  return [pal, lut];
}
function runlen(a, p, v) { let n = 0; while (p + n < a.length && a[p + n] === v) n++; return n; }
function encodeFrame(cur, t) {
  const out = []; let p = 0, last = 0; const N = t.length;
  while (p < N) {
    let k;
    if (cur[p] === t[p]) {
      let s = 0; while (p + s < N && cur[p + s] === t[p + s]) s++;
      const r = runlen(t, p, last);
      if (r >= 2 && r >= s) k = r;
      else if (p + s === N) break;
      else { while (s > 0) { const m = Math.min(s, 4096); if (m <= 64) out.push(SKIP, m - 1); else out.push(SKIPL, (m - 1) >> 6, (m - 1) & 63); s -= m; p += m; } continue; }
    } else {
      k = t[p] === last ? runlen(t, p, last) : 0;
      if (k < 2) { out.push(t[p]); last = t[p]; cur[p] = t[p]; p++; continue; }
    }
    while (k >= 2) { const m = Math.min(k, 65); out.push(RUN, m - 2); cur.fill(last, p, p + m); k -= m; p += m; }
    if (k === 1) { out.push(last); cur[p] = last; p++; }
  }
  let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.slice(i, i + 8192).map(c => ALPHA[c]));
  return s;
}
function encodeVideo(frames, W, H, z, fps, k, name) {
  const [pal, lut] = palette(frames, k), cur = new Uint8Array(W * H), codes = [], ruhe = 12;
  for (const f of frames) {
    const t = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < t.length; i++, p += 3) {
      const r = f[p], g = f[p + 1], b = f[p + 2], n = lut[(r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3)], o = cur[i];
      const en = Math.hypot(r - pal[n][0], g - pal[n][1], b - pal[n][2]), eo = Math.hypot(r - pal[o][0], g - pal[o][1], b - pal[o][2]);
      t[i] = eo <= en + ruhe ? o : n;   // kleines Flimmern weglassen
    }
    codes.push(encodeFrame(cur, t));
  }
  return { W, H, z, fps, pal, codes, name };
}
const vals = pal => pal.map(([r, g, b]) => 0x8000 | (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3));
function luaDoc(vs, player) {
  return "platform.apiLevel = '2.2' -- image.new(string) gibt es nur bis 2.2\nV = {\n" +
    vs.map(v => `{W=${v.W}, H=${v.H}, S=${v.z}, FPS=${v.fps}, PAL={${vals(v.pal).join(',')}}, F={\n` + v.codes.map(c => `[==[${c}]==],\n`).join('') + '}},\n').join('') +
    '}\n' + player;
}

/* ---------- Video lesen: Bild fuer Bild ueber <video> + Canvas ---------- */
async function grab(file, { fps, start = 0, maxSec, coarser = false, onp = () => {} }) {
  const url = URL.createObjectURL(file), vid = document.createElement('video');
  vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.src = url;
  try {
    await new Promise((res, rej) => { vid.onloadeddata = res; vid.onerror = () => rej(new Error('Dieses Video kann der Browser nicht lesen')); });
    if (!isFinite(vid.duration)) { vid.currentTime = 1e7; await new Promise(r => { vid.onseeked = r; setTimeout(r, 3000); }); }
    const total = isFinite(vid.duration) ? vid.duration : start + maxSec;
    start = Math.min(Math.max(0, start), Math.max(0, total - 0.2));
    const dur = Math.min(total - start, maxSec);
    const [W, H, z] = fit(vid.videoWidth, vid.videoHeight, coarser);
    const n = Math.max(1, Math.floor(dur * fps + 1e-6)), cv = new OffscreenCanvas(W, H), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    const frames = [];
    for (let i = 0; i < n; i++) {
      await new Promise(r => { const tm = setTimeout(r, 4000); vid.onseeked = () => { clearTimeout(tm); r(); }; vid.currentTime = Math.min(start + i / fps + 0.001, Math.max(0, total - 0.001)); });
      ctx.drawImage(vid, 0, 0, W, H);
      const d = ctx.getImageData(0, 0, W, H).data, rgb = new Uint8Array(W * H * 3);
      for (let p = 0, q = 0; p < d.length; p += 4, q += 3) { rgb[q] = d[p]; rgb[q + 1] = d[p + 1]; rgb[q + 2] = d[p + 2]; }
      frames.push(rgb); onp((i + 1) / n);
    }
    return { frames, W, H, z, dur, total };
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Abspielen am PC: dekodiert die Codes genau wie player.lua ---------- */
const DEC = new Int16Array(128).fill(-1); ALPHA.forEach((c, i) => DEC[c] = i);
function decode(px, s) {
  let p = 0, i = 0, last = 0;
  while (i < s.length) {
    const c = DEC[s.charCodeAt(i)];
    if (c < 64) { last = c; px[p++] = c; i++; }
    else if (c === 64) { p += DEC[s.charCodeAt(i + 1)] + 1; i += 2; }
    else if (c === 65) { p += DEC[s.charCodeAt(i + 1)] * 64 + DEC[s.charCodeAt(i + 2)] + 1; i += 3; }
    else { const m = DEC[s.charCodeAt(i + 1)] + 2; px.fill(last, p, p + m); p += m; i += 2; }
  }
}
// Spieler fuer ein 318x212-Canvas: wie am Rechner (schwarz, mittig, vergroessert, "2 / 5"-Anzeige)
function Player(canvas, opts = {}) {
  const ctx = canvas.getContext('2d'), frame = document.createElement('canvas');
  let list = [], vi = 0, fi = 0, px = null, img = null, playing = true, info = 0, tick = null;
  const st = { onchange: opts.onchange || (() => {}) };
  function draw() {
    const v = list[vi]; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SW, SH);
    if (v) {
      for (let i = 0; i < px.length; i++) { const c = v.pal[px[i]], q = i * 4; img.data[q] = c[0]; img.data[q + 1] = c[1]; img.data[q + 2] = c[2]; img.data[q + 3] = 255; }
      frame.getContext('2d').putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, Math.floor((SW - v.W * v.z) / 2), Math.floor((SH - v.H * v.z) / 2), v.W * v.z, v.H * v.z);
    }
    ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textBaseline = 'top';
    if (!playing) ctx.fillText('Pause  (enter = weiter)', 4, 2);
    else if (info > 0 && list.length > 1) ctx.fillText(`${vi + 1} / ${list.length}   (Pfeil hoch/runter)`, 4, 2);
  }
  function step() {
    const v = list[vi]; if (!v) return;
    if (fi >= v.codes.length) { px.fill(0); fi = 0; }
    decode(px, v.codes[fi++]); if (info > 0) info--; draw();
  }
  function load(i) {
    if (!list.length) return;
    vi = ((i % list.length) + list.length) % list.length; const v = list[vi];
    px = new Uint8Array(v.W * v.H); frame.width = v.W; frame.height = v.H; img = new ImageData(v.W, v.H);
    fi = 0; info = v.fps * 2; playing = true;
    clearInterval(tick); step(); tick = setInterval(() => playing && step(), 1000 / v.fps);
    st.onchange(vi, list.length, v);
  }
  return Object.assign(st, {
    set(vs, start = 0) { list = vs; load(start); },
    up: () => load(vi - 1), down: () => load(vi + 1), go: i => load(i),
    enter: () => { playing = !playing; draw(); }, esc: () => { if (!px) return; px.fill(0); fi = 0; playing = true; step(); },
    get index() { return vi; }, get count() { return list.length; }
  });
}

window.V2T = { SW, SH, fit, palette, encodeVideo, luaDoc, makeTns, plainZip, grab, decode, Player, keystream, toHex };
})();
