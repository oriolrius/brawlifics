// Shared helpers for every page: MQTT URL, transparent human check, help link.
// @ts-check

const Brawlifics = (() => {
  /** WebSocket URL of the broker: explicit config, or the page's own origin. */
  function mqttUrl(config) {
    if (config && config.MQTT_URL) return config.MQTT_URL;
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const path = (config && config.MQTT_WS_PATH) || "/mqtt";
    return `${proto}//${location.host}${path}`;
  }

  // --- SHA-256 -------------------------------------------------------------
  // WebCrypto when the page is a secure context (https, localhost); a small
  // pure-JS fallback for plain http on the LAN.
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  function sha256Fallback(bytes) {
    const len = bytes.length;
    const total = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(total - 4, len * 8);
    const h = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] += a; h[1] += b; h[2] += c; h[3] += d;
      h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
    }
    return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
  }

  const encoder = new TextEncoder();
  const subtle = window.crypto && window.crypto.subtle;

  async function sha256Hex(text) {
    const bytes = encoder.encode(text);
    if (!subtle) return sha256Fallback(bytes);
    const digest = await subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, "0")).join("");
  }

  // --- Human check (ALTCHA-compatible proof-of-work) ------------------------
  // The browser finds a secret number in the background. The player sees
  // nothing. Each solution is good for one request only.
  async function solveHumanCheck() {
    const response = await fetch("/api/human-check", { cache: "no-store" });
    if (!response.ok) throw new Error(`human-check: HTTP ${response.status}`);
    const ch = await response.json();
    for (let n = 0; n <= ch.maxnumber; n++) {
      if ((await sha256Hex(ch.salt + n)) === ch.challenge) {
        return btoa(JSON.stringify({
          algorithm: ch.algorithm,
          challenge: ch.challenge,
          number: n,
          salt: ch.salt,
          signature: ch.signature,
        }));
      }
    }
    throw new Error("human-check: no solution");
  }

  /** @type {Promise<string|null> | null} */
  let pending = null;

  /** Start solving now, so the answer is ready when the player needs it. */
  function prepareHumanCheck() {
    if (!pending) {
      pending = solveHumanCheck().catch((err) => {
        console.error(err);
        return null;
      });
    }
    return pending;
  }

  /** Get one solution, and start the next one in the background. */
  async function takeHumanCheck() {
    const solution = await prepareHumanCheck();
    pending = null;
    prepareHumanCheck();
    return solution;
  }

  // --- Challenges -------------------------------------------------------------
  const OP_CLASS = { "+": "add", "-": "sub", "*": "mul", "/": "div", "u": "unit" };
  const OP_SIGN = { "+": "+", "-": "−", "*": "×", "/": "÷", "u": "⇄" };
  const UNIT_RE = /^(\d+(?:,\d+)?) ([a-z]+) = \? ([a-z]+)$/;
  const ARITH_RE = /^\d+ [-+*/] \d+$/;

  /**
   * Answer of a challenge, like the backend (challenges.solve):
   * "12 * 3" -> 36, "2,5 km = ? m" -> 2500. units = catalog.units from /api/challenges.
   */
  function solveChallenge(text, units) {
    const m = UNIT_RE.exec(text);
    if (m) {
      const src = units && units[m[2]], dst = units && units[m[3]];
      if (!src || !dst || src.magnitude !== dst.magnitude) return NaN;
      const value = parseFloat(m[1].replace(",", "."));
      return Math.round(value * src.factor / dst.factor * 1000) / 1000;
    }
    if (!ARITH_RE.test(text)) return NaN;
    const [a, op, b] = text.split(" ");
    const x = Number(a), y = Number(b);
    return { "+": x + y, "-": x - y, "*": x * y, "/": x / y }[op];
  }

  /** "12 * 3" -> "12 × 3" (the backend sends ASCII operators). */
  function prettyChallenge(text) {
    let out = String(text).replace(/ ([-+*/]) /g, (_, op) => ` ${OP_SIGN[op]} `);
    // The backend writes decimals with a comma (2,5 km); English uses a point.
    if (typeof I18N !== "undefined" && I18N.lang === "en") out = out.replace(/(\d),(\d)/g, "$1.$2");
    return out;
  }

  /** Text of a key in the page language (I18N), or the fallback. */
  function tr(key, vars, fallback) {
    return typeof I18N !== "undefined" ? I18N.t(key, vars) : fallback;
  }

  /** HTML chips for the room settings: coloured operation signs, stars, race length. */
  function settingsChips(game) {
    if (!game || !game.settings) return "";
    const s = game.settings;
    const ops = s.operations.map(op => `<span class="op-dot op-${OP_CLASS[op]}">${OP_SIGN[op]}</span>`).join("");
    const stars = "★".repeat(s.level) + `<span class="star-off">${"★".repeat(5 - s.level)}</span>`;
    const length = Math.floor(game.track_length);
    return `<span class="room-chip">${ops}</span>` +
      `<span class="room-chip" title="${tr("common.level_n", { n: s.level }, `Nivell ${s.level}`)}">${stars}</span>` +
      `<span class="room-chip" title="${tr("common.answers_to_win", null, "Respostes per guanyar")}">${length} <i class="fa-solid fa-flag-checkered"></i></span>`;
  }

  // --- Top bar: language switcher + help link ---------------------------------
  function addHelpLink() {
    if (document.getElementById("help-link")) return;
    const bar = document.createElement("div");
    bar.className = "top-bar";
    if (typeof I18N !== "undefined" && !document.body.dataset.noLangSwitch) {
      bar.appendChild(I18N.switcher());
    }
    const lang = typeof I18N !== "undefined" ? I18N.lang : "ca";
    const a = document.createElement("a");
    a.id = "help-link";
    a.className = "help-link";
    a.href = `/help?lang=${lang}`;
    a.target = "_blank";
    a.rel = "noopener";
    a.title = tr("common.help_title", null, "Com es juga?");
    a.innerHTML = `<i class='fa-solid fa-circle-question'></i> ${tr("common.help", null, "Ajuda")}`;
    bar.appendChild(a);
    document.body.appendChild(bar);
  }

  document.addEventListener("DOMContentLoaded", addHelpLink);

  return { mqttUrl, sha256Hex, prepareHumanCheck, takeHumanCheck, prettyChallenge, settingsChips, solveChallenge };
})();
