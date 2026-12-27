// Rechenkino: .tns direkt per USB (WebUSB) auf einen TI-Nspire CX II schicken.
// Protokoll nach Hackspire (NavNet) und libnspire (NNSE-Huelle des CX II), selbst umgesetzt.
// Aufbau: WebUSB -> NNSE-Pakete (12-Byte-Kopf) -> darin NavNet-Pakete (16-Byte-Kopf) -> Dateidienst 0x4060.
(function (root) {
'use strict';
const VID = 0x0451, PID_CX2 = 0xE022, PID_OLD = 0xE012;

// NNSE: 16-Bit-Summe (Big Endian) mit Uebertrag; ein gueltiges Paket summiert zu 0xFFFF.
function sum16(b, n) {
  let a = 0;
  for (let i = 0; i + 1 < n; i += 2) a += (b[i] << 8) | b[i + 1];
  if (n & 1) a += b[n - 1] << 8;
  while (a > 0xFFFF) a = (a >>> 16) + (a & 0xFFFF);
  return a;
}
// NavNet: Daten-Pruefsumme (CRC-artig, Hackspire).
function navCrc(b) {
  let c = 0;
  for (let i = 0; i < b.length; i++) {
    const t1 = ((b[i] << 8) | (c >> 8)) & 0xFFFF;
    c &= 0xFF;
    const t2 = ((((c & 0xF) << 4) ^ c) << 8) & 0xFFFF, t3 = t2 >> 5;
    c = ((t3 >> 7) ^ t1 ^ t2 ^ t3) & 0xFFFF;
  }
  return c;
}
const be16 = (b, o) => (b[o] << 8) | b[o + 1];
const ERR = { 0x09: 'Ordner auf dem Rechner fehlt', 0x0A: 'Datei/Ordner nicht gefunden', 0x14: 'ungültiger Dateiname', 0x15: 'Dateiname muss auf .tns enden' };

// ---------- NNSE-Schicht (nur CX II) ----------
function NNSE(io, timeoutMs) {
  const ME = 0xFE, CALC = 0x01, MAX = 12 + 1472;
  let seq = 0, ready = false;
  const inbox = []; // Stream-Daten, die ankommen, waehrend wir noch auf ein Ack warten
  const withTimeout = p => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error('Der Rechner antwortet nicht.')), timeoutMs))]);
  async function read() {
    let pkt = await withTimeout(io.in(MAX));
    if (pkt.length < 12) throw new Error('Kaputtes USB-Paket');
    const len = be16(pkt, 6);
    if (len < 12 || len > MAX) throw new Error('Kaputtes USB-Paket');
    while (pkt.length < len) { const more = await withTimeout(io.in(len - pkt.length)); const n = new Uint8Array(pkt.length + more.length); n.set(pkt); n.set(more, pkt.length); pkt = n; }
    pkt = pkt.subarray(0, len);
    if (sum16(pkt, len) !== 0xFFFF) throw new Error('USB-Prüfsumme falsch');
    return pkt;
  }
  function frame(service, data, reqAck, src, dst, keepSeq, misc, unk) {
    const p = new Uint8Array(12 + data.length);
    p[0] = misc || 0; p[1] = service; p[2] = src ?? ME; p[3] = dst ?? CALC; p[4] = unk || 0; p[5] = reqAck;
    p[6] = p.length >> 8; p[7] = p.length & 255;
    const s = keepSeq ?? (seq++ & 0xFFFF); p[8] = s >> 8; p[9] = s & 255;
    p.set(data, 12);
    const c = sum16(p, p.length) ^ 0xFFFF; p[10] = c >> 8; p[11] = c & 255;
    return p;
  }
  // Ein Paket vom Rechner verarbeiten. Gibt Nutzdaten zurueck, wenn es ein Stream-Paket war.
  async function handle(m) {
    const svc = m[1], dest = m[3];
    if (dest !== ME && dest !== 0xFF) return { };
    if (svc & 0x80) return { ack: be16(m, 8) };
    if (m[5] & 1) await io.out(frame(svc | 0x80, [], m[5] & ~1, dest, m[2], be16(m, 8), m[0], m[4]));
    const d = m.subarray(12);
    switch (svc) {
      case 0x01: // Adress-Anfrage: zweimal antworten, der Rechner ignoriert nach dem Anstecken manchmal das erste
        if (d[0] === 0) { const r = frame(0x01, [0x80], 0); await io.out(r); await io.out(frame(0x01, [0x80], 0)); }
        break;
      case 0x02: { // Uhrzeit-Anfrage, danach ist der Handshake fertig
        if (d[0] !== 0) break;
        const t = Math.floor(Date.now() / 1000), r = new Uint8Array(17);
        r[0] = 0x80; r[1] = t >>> 24; r[2] = (t >>> 16) & 255; r[3] = (t >>> 8) & 255; r[4] = t & 255;
        await io.out(frame(0x02, r, 0)); ready = true; break;
      }
      case 0x08: if (d.length === 1 && d[0] === 1) await io.out(frame(0x08, [0x81, 0x03], 0)); break;
      case 0x04: return { data: d.slice() };
    }
    return {};
  }
  async function ensureReady() {
    for (let i = 0; i < 12 && !ready; i++) await handle(await read());
    if (!ready) throw new Error('Kein Handshake mit dem Rechner.');
  }
  return {
    async send(data) {
      await ensureReady();
      const p = frame(0x04, data, 1), s = be16(p, 8);
      await io.out(p);
      for (let i = 0; i < 12; i++) { const r = await handle(await read()); if (r.data) inbox.push(r.data); if (r.ack === s) return; }
      throw new Error('Rechner hat ein Paket nicht bestätigt.');
    },
    async recv() {
      await ensureReady();
      if (inbox.length) return inbox.shift();
      for (let i = 0; i < 12; i++) { const r = await handle(await read()); if (r.data) return r.data; }
      throw new Error('Keine Antwort vom Rechner.');
    }
  };
}

// ---------- NavNet-Schicht ----------
function NavNet(link) {
  const HOST = 0x6400, DEV = 0x6401;
  let hostSid = 0x4003, devSid = 0x4003;
  function pkt(srcSid, dstSid, data, ack = 0, seq = 0) {
    let full = data;
    if (data.length >= 255) { full = new Uint8Array(data.length + 4); const n = data.length; full[0] = n >>> 24; full[1] = (n >>> 16) & 255; full[2] = (n >>> 8) & 255; full[3] = n & 255; full.set(data, 4); }
    const p = new Uint8Array(16 + full.length), c = navCrc(full);
    const w = (o, v) => { p[o] = v >> 8; p[o + 1] = v & 255; };
    w(0, 0x54FD); w(2, HOST); w(4, srcSid); w(6, DEV); w(8, dstSid); w(10, c);
    p[12] = data.length >= 255 ? 0xFF : data.length; p[13] = ack; p[14] = seq;
    let h = 0; for (let i = 0; i < 15; i++) h += p[i]; p[15] = h & 255;
    p.set(full, 16);
    return p;
  }
  function parse(b) {
    if (b.length < 16 || be16(b, 0) !== 0x54FD) throw new Error('Unbekanntes Paket vom Rechner');
    let h = 0; for (let i = 0; i < 15; i++) h += b[i];
    if ((h & 255) !== b[15]) throw new Error('Paketkopf-Prüfsumme falsch');
    const big = b[12] === 0xFF, full = b.subarray(16, 16 + (big ? 4 + ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0 : b[12]));
    if (navCrc(full) !== be16(b, 10)) throw new Error('Daten-Prüfsumme falsch');
    return { srcSid: be16(b, 4), dstSid: be16(b, 8), seq: b[14], data: big ? full.subarray(4) : full };
  }
  async function read() {
    for (;;) {
      const p = parse(await link.recv());
      if (p.dstSid === hostSid) return p.data;
      // Fremde Anfragen: Trennung bestaetigen, alles andere ablehnen
      await link.send(pkt(p.dstSid === 0x40DE ? (p.seq ? 0xFF : 0xFE) : 0xD3, p.srcSid, [p.dstSid >> 8, p.dstSid & 255], 0x0A, p.seq));
    }
  }
  return {
    async init() { await link.send(pkt(hostSid, devSid, [0x64, 0x01, 0xFF, 0x00])); hostSid = 0x8000; },
    async putFile(path, bytes, onp) {
      devSid = 0x4060;
      const enc = new TextEncoder().encode(path), name = new Uint8Array(Math.max(enc.length, 8) + 1); name.set(enc);
      const n = bytes.length, head = new Uint8Array(2 + name.length + 4);
      head.set([0x03, 0x01]); head.set(name, 2); head.set([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], 2 + name.length);
      try {
        await link.send(pkt(hostSid, devSid, head));
        let r = await read();
        if (r[0] !== 0x04) throw new Error('Rechner lehnt ab: ' + (ERR[r[1]] || 'Fehler ' + [...r.subarray(0, 2)].map(x => x.toString(16)).join(' ')));
        const CH = 1439; // 1440 Nutzbytes pro Paket beim CX II, 1 davon ist der Befehl 0x05
        for (let o = 0; o < n; o += CH) {
          const part = bytes.subarray(o, Math.min(n, o + CH)), d = new Uint8Array(part.length + 1);
          d[0] = 0x05; d.set(part, 1);
          await link.send(pkt(hostSid, devSid, d));
          onp && onp(Math.min(n, o + CH) / n);
        }
        r = await read();
        if (r[0] !== 0xFF || r[1] !== 0x00) throw new Error('Speichern fehlgeschlagen: ' + (ERR[r[1]] || 'Fehler ' + r[1]));
      } finally {
        try { await link.send(pkt(0x40DE, devSid, [hostSid >> 8, hostSid & 255])); } catch {}
        hostSid++;
      }
    }
  };
}

// ---------- WebUSB ----------
function support() {
  if (!root.navigator || !navigator.usb) return 'browser';
  try { if (document.featurePolicy && !document.featurePolicy.allowsFeature('usb')) return 'blocked'; } catch {}
  return 'ok';
}
async function sendFile(fileName, bytes, onp, log) {
  const say = log || (() => {});
  const dev = await navigator.usb.requestDevice({ filters: [{ vendorId: VID, productId: PID_CX2 }, { vendorId: VID, productId: PID_OLD }] });
  if (dev.productId !== PID_CX2) throw new Error('Direkt senden geht nur mit dem TI-Nspire CX II. Bitte die Datei herunterladen.');
  say('Verbinde …');
  await dev.open();
  try {
    if (!dev.configuration || dev.configuration.configurationValue !== 1) await dev.selectConfiguration(1);
    try { await dev.reset(); } catch {} // libnspire setzt auch zurueck, damit der Rechner den Handshake neu beginnt
    await dev.claimInterface(0);
    const eps = dev.configuration.interfaces[0].alternate.endpoints;
    const inEp = (eps.find(e => e.direction === 'in' && e.type === 'bulk') || { endpointNumber: 1 }).endpointNumber;
    const outEp = (eps.find(e => e.direction === 'out' && e.type === 'bulk') || { endpointNumber: 1 }).endpointNumber;
    const io = {
      out: b => dev.transferOut(outEp, b),
      in: async n => { const r = await dev.transferIn(inEp, n); return new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength); }
    };
    const nav = NavNet(NNSE(io, 8000));
    await nav.init();
    say('Sende …');
    await nav.putFile('/' + fileName, bytes, onp);
  } finally {
    try { await dev.close(); } catch {}
  }
}

root.NspireUSB = { support, sendFile, _test: { sum16, navCrc, NNSE, NavNet } };
})(typeof window !== 'undefined' ? window : globalThis);
