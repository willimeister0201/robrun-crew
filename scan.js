// Icon recognition for ROB RUN inventory screenshots. Plain JavaScript, no libraries, no AI service.
// Runs as a Web Worker in the browser (new Worker("scan.js")), so nothing leaves the PC and the page never freezes.
//   analyze(): finds the inventory grid in one screenshot, recognises the collection items and reads the stack numbers.
//   combine(): adds up several screenshots and counts an item once when the same storage is on more than one of them.
(function (root) {
  "use strict";
  // Tight crop of each reference icon inside icons.png: [x, y, w, h]
  var REF_BOX = {"eclipse":[16,8,29,53],"oldpocket":[84,6,24,55],"dashcam":[131,3,56,56],"wheel":[205,9,34,52],"carperf":[277,7,26,54],"keychain":[325,8,52,53],"hubrid":[389,19,51,38],"ztx":[465,10,30,51],"dsmax":[7,80,52,37],"penaraiw":[70,75,50,46],"refier":[131,73,56,52],"maffi":[203,75,39,46],"zipit":[263,77,49,44],"vial":[328,69,51,56],"gluco":[394,75,49,48],"stdgun":[455,73,51,50],"profclean":[8,144,49,45],"profgrease":[85,142,24,47],"ballistic":[145,141,39,48],"rcarab":[200,135,50,52],"redolive":[270,139,36,50],"cyber":[326,147,52,26],"pmulti":[387,136,56,50],"ct3":[467,134,29,54],"huba":[6,204,51,46],"mystic":[68,203,55,47],"deity":[140,202,36,51],"digsoul":[196,210,52,31],"lacrocas":[271,197,33,56],"krystal":[340,197,23,56],"compressor":[393,210,49,35],"pdashcam":[455,200,53,53],"emblem":[7,267,51,45],"pdlaptop":[71,278,52,25],"tuver":[133,266,56,51],"beathead":[198,274,53,33],"drone":[264,266,50,51],"pride":[332,266,47,48],"polex":[391,269,51,45],"penarai_n":[456,260,50,57],"amina":[9,333,50,42],"playgirl":[71,331,51,50],"ampule":[136,327,51,53],"loupes":[200,333,49,44],"refined":[263,331,51,49],"synth":[341,329,24,52],"binoc":[388,332,57,46],"tcarab":[454,326,52,55],"stove":[16,392,31,53],"skydragon":[74,390,34,55],"nightfall":[134,408,54,24],"cmulti":[196,393,55,52],"ctta":[271,393,33,52],"joker":[326,395,52,48],"eason":[389,395,55,45],"pitbull":[460,387,45,57],"mask":[4,464,54,35],"opaline":[69,468,53,33],"duchee":[139,455,44,52]};
  var EPIC = "eclipse oldpocket dashcam wheel carperf keychain hubrid ztx dsmax penaraiw refier maffi zipit vial gluco stdgun profclean profgrease ballistic rcarab redolive cyber pmulti ct3 huba mystic deity digsoul lacrocas".split(" ");
  var KEYS = Object.keys(REF_BOX);
  var CELL = 76;                          // every item is resized to this many pixels per grid square
  var SCALES = [0.5, 0.6, 0.68, 0.76, 0.84, 0.92];
  var MIN_SCORE = 0.68, MIN_MARGIN = 0.15, MAX_TINT = 0.11;
  // Digit shapes of the stack numbers, 6x9 brightness, 0-9
  var DIGITS = [[52,146,206,206,150,57,91,211,171,172,213,95,133,214,94,91,216,138,144,213,74,72,213,150,147,214,73,72,213,152,147,211,76,73,215,150,132,213,99,97,218,132,86,208,179,180,210,92,50,135,196,195,137,56],[19,54,116,185,136,37,29,152,207,230,150,38,37,106,121,212,151,40,44,45,74,211,150,41,47,41,75,212,149,41,47,44,76,211,150,40,47,45,76,210,150,37,47,43,75,214,154,39,47,44,77,195,143,43],[104,189,211,203,124,59,185,206,142,210,190,75,178,149,53,172,206,89,75,66,72,198,182,56,44,54,141,220,129,44,43,102,208,168,63,49,74,185,204,83,42,51,162,225,185,141,136,94,181,212,199,205,197,111],[61,157,207,205,157,63,120,217,164,166,217,105,112,150,77,116,215,128,57,87,144,189,198,88,44,75,169,216,192,80,56,64,70,128,213,128,115,162,76,83,212,146,130,223,176,174,214,107,73,161,204,201,147,64],[40,39,79,186,172,68,42,51,136,218,183,71,41,82,182,211,183,70,53,136,186,190,182,70,79,178,143,171,183,70,130,203,161,192,200,109,137,191,197,216,216,147,65,74,87,179,192,93,47,45,53,151,169,70],[73,186,209,206,191,90,80,201,167,126,121,67,90,202,150,102,59,42,100,214,206,206,156,58,77,145,126,162,210,102,53,56,39,99,211,135,107,147,72,105,212,129,111,209,167,178,208,93,65,145,197,193,138,57],[46,106,186,199,102,43,79,191,201,136,70,46,122,214,162,111,62,50,156,223,202,209,149,60,175,218,146,184,208,105,176,196,56,119,213,134,161,202,77,126,213,127,119,214,175,194,202,88,66,152,201,194,128,52],[106,203,213,214,221,196,79,119,125,145,212,183,54,43,42,108,210,132,47,47,54,160,205,87,46,47,75,205,172,52,49,49,107,226,131,41,48,56,163,217,91,47,57,74,208,182,65,49,59,109,207,125,55,51],[54,146,195,194,145,57,80,207,161,162,209,89,98,207,116,116,211,108,69,186,182,182,190,74,59,175,205,204,176,64,105,200,121,124,205,109,130,207,86,89,212,136,98,205,163,165,207,108,55,133,183,186,137,58],[60,143,198,195,130,52,98,208,169,179,206,87,134,212,92,104,214,117,141,212,87,98,218,133,112,217,165,166,225,129,69,160,201,204,219,112,47,64,107,172,203,85,50,84,151,201,154,59,50,114,192,152,76,49]];

  function rarityOf(k) { return EPIC.indexOf(k) >= 0 ? "E" : "L"; }
  function median(a) { a.sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : 0; }
  // Hue 0-180, saturation and value 0-255
  function hsv(r, g, b) {
    var v = Math.max(r, g, b), d = v - Math.min(r, g, b), h = 0;
    if (d) { if (v === r) h = 30 * (g - b) / d; else if (v === g) h = 60 + 30 * (b - r) / d; else h = 120 + 30 * (r - g) / d; if (h < 0) h += 180; }
    return [h, v ? 255 * d / v : 0, v];
  }

  // ---------- Finding the grid ----------
  function colourMasks(im) {
    var n = im.width * im.height, d = im.data, E = new Uint8Array(n), L = new Uint8Array(n), T = new Uint8Array(n), G = new Uint8Array(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) {
      var r = d[j], g = d[j + 1], b = d[j + 2], v = Math.max(r, g, b), df = v - Math.min(r, g, b);
      if (v < 51 || df * 255 < 61 * v) continue;
      var c = hsv(r, g, b), h = c[0], s = c[1];
      if (h >= 125 && h <= 160 && v <= 199) E[i] = 1;
      else if (h >= 18 && h <= 35 && s >= 91 && v >= 91 && v <= 219) L[i] = 1;
      else if (h >= 32 && h <= 44 && s > 200 && v > 215) T[i] = 1;
      else if (h >= 44 && h <= 76 && s >= 85 && v >= 58 && v <= 150) G[i] = 1;
    }
    return { E: open3(E, im.width, im.height), L: open3(L, im.width, im.height), T: T, G: open3(G, im.width, im.height) };
  }
  function open3(m, w, h) {
    function pass(a, want) { // separable 3x3: erode (want=0) or dilate (want=1)
      var t = new Uint8Array(a.length), o = new Uint8Array(a.length), x, y, i;
      for (y = 0; y < h; y++) for (x = 1, i = y * w + 1; x < w - 1; x++, i++) t[i] = want ? a[i - 1] | a[i] | a[i + 1] : a[i - 1] & a[i] & a[i + 1];
      for (y = 1; y < h - 1; y++) for (x = 0, i = y * w; x < w; x++, i++) o[i] = want ? t[i - w] | t[i] | t[i + w] : t[i - w] & t[i] & t[i + w];
      return o;
    }
    return pass(pass(m, 0), 1);
  }
  function blobs(m, w, h, minW, minH) {
    var seen = new Uint8Array(m.length), st = new Int32Array(m.length), out = [];
    for (var s = 0; s < m.length; s++) {
      if (!m[s] || seen[s]) continue;
      var n = 0, a = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[n++] = s; seen[s] = 1;
      while (n) {
        var i = st[--n], x = i % w, y = (i - x) / w; a++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var X = x + dx, Y = y + dy, k = Y * w + X;
          if (X >= 0 && Y >= 0 && X < w && Y < h && m[k] && !seen[k]) { seen[k] = 1; st[n++] = k; }
        }
      }
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (bw >= minW && bh >= minH && a / (bw * bh) > 0.25) out.push({ x: x0, y: y0, w: bw, h: bh, a: a });
    }
    return out;
  }
  // Grid square size in pixels: 76 on a 1920x1080 screenshot. It follows the screen height, and gets smaller on narrow screens (62 on 1440x1080).
  function findPitch(bl, W, H) {
    var d = bl.map(function (b) { return b.w + 2; }), best = [0, 0], p0 = H * 76 / 1080, p1 = p0 * Math.pow(W / H * 9 / 16, 0.703), p;
    function fit(p) { var s = 0; d.forEach(function (v) { var k = Math.round(v / p); if (k >= 1 && k <= 6 && Math.abs(v - k * p) < 0.03 * p) s += 1 / Math.sqrt(k); }); return s; }
    (Math.abs(p1 - p0) < 0.01 * p0 ? [p0] : [p1, p0]).forEach(function (q) { for (p = 0.96 * q; p <= 1.04 * q; p += 0.125) { var f = fit(p) - Math.abs(p - q) / q; if (f > best[0]) best = [f, p, q]; } });
    if (best[0] < 0.9) for (p = 0.5 * p0; p <= 1.6 * p0; p += 0.25) if (fit(p) * 0.6 > best[0]) best = [fit(p) * 0.6, p, 0];
    if (!best[1]) return 0;
    // Fine-tune: all items in one storage must sit on the same grid lines
    var ok = bl.filter(function (b) { var v = b.w + 2, k = Math.round(v / best[1]); return k >= 1 && k <= 6 && Math.abs(v - k * best[1]) < 0.045 * best[1]; }), top = [-1e9, best[1]], mid = best[2] || best[1], span = best[2] ? 0.006 : 0.03;
    for (p = mid * (1 - span); p <= mid * (1 + span); p += 0.02) {
      var sc = -Math.abs(p - mid) / mid * 10;
      for (var i = 0; i < ok.length; i++) for (var j = 0; j < i; j++) { var dx = ok[i].x - ok[j].x, dy = ok[i].y + ok[i].h - ok[j].y - ok[j].h; if (Math.abs(dx) < 6.2 * p && Math.abs(dy) < 12 * p && Math.abs(dx / mid - Math.round(dx / mid)) < 0.12 && Math.abs(dy / mid - Math.round(dy / mid)) < 0.12) sc += Math.cos(6.2832 * dx / p) + Math.cos(6.2832 * dy / p) - 1; }
      if (sc > top[0]) top = [sc, p];
    }
    return top[1];
  }
  function findGrids(bl, p) {
    var G = [];
    bl.slice().sort(function (a, b) { return b.w - a.w; }).forEach(function (b) {
      var k = Math.round((b.w + 2) / p); if (k < 1 || k > 6 || Math.abs(b.w + 2 - k * p) > 0.045 * p) return;
      var x = b.x, y = b.y + b.h + 1;
      for (var i = 0; i < G.length; i++) {
        var g = G[i], dx = (x - g.x) / p, dy = (y - g.y) / p;
        if (Math.abs(dx - Math.round(dx)) < 0.05 && Math.abs(dy - Math.round(dy)) < 0.05 && Math.abs(dx) < 6.2 && Math.abs(dy) < 12) { g.b.push(b); return; }
      }
      G.push({ x: x, y: y, b: [b] });
    });
    G.forEach(function (g) {
      var r = function (f, lo) { return g.b.map(f).reduce(function (a, b) { return lo ? Math.min(a, b) : Math.max(a, b); }); };
      g.c0 = Math.round((r(function (b) { return b.x; }, 1) - g.x) / p); g.c1 = Math.round((r(function (b) { return b.x + b.w; }) - g.x) / p);
      g.r0 = Math.floor((r(function (b) { return b.y; }, 1) - g.y) / p) - 1; g.r1 = Math.round((r(function (b) { return b.y + b.h; }) - g.y) / p);
    });
    return G;
  }

  // ---------- Items in the grid ----------
  function patch(im, x, y, w, h) {
    var R = [], Gn = [], B = [], W = im.width; x = Math.round(x); y = Math.round(y);
    for (var j = Math.max(0, y); j < Math.min(im.height, y + h); j++) for (var i = Math.max(0, x); i < Math.min(W, x + w); i++) { var k = (j * W + i) * 4; R.push(im.data[k]); Gn.push(im.data[k + 1]); B.push(im.data[k + 2]); }
    return [median(R), median(Gn), median(B)];
  }
  function classOf(c) {
    var q = hsv(c[0], c[1], c[2]);
    if (q[2] >= 45 && q[1] >= 50 && q[0] >= 125 && q[0] <= 162) return "E";
    if (q[2] >= 50 && q[1] >= 80 && q[0] >= 17 && q[0] <= 36) return "L";
    return null;
  }
  // Each item has one background that goes from dark at its top to bright at its bottom. That shows which squares belong together.
  function findItems(im, g, p) {
    var cells = {}, items = [], u = p / CELL, c, r;
    for (c = g.c0; c < g.c1; c++) for (r = g.r0; r < g.r1; r++) {
      var x = g.x + c * p, y = g.y + r * p; if (y < 0 || y + p > im.height || x < 0 || x + p > im.width) continue;
      var s = function (yy) { return [patch(im, x + 2 * u, yy, Math.ceil(4 * u), Math.ceil(5 * u)), patch(im, x + p - 8 * u, yy, Math.ceil(4 * u), Math.ceil(5 * u))]; };
      var bo = s(y + p - 9 * u), to = s(y + 3 * u), mx = function (a) { return Math.max(a[0], a[1], a[2]); }, k = [classOf(bo[0]), classOf(bo[1])].filter(Boolean);
      cells[c + "," + r] = { cls: k.length && k[0] === k[k.length - 1] ? k[0] : null, bot: Math.min(mx(bo[0]), mx(bo[1])), top: Math.min(mx(to[0]), mx(to[1])) };
    }
    var joins = function (up, lo) { return up && lo && up.cls && up.cls === lo.cls && lo.top > up.bot * 0.85 && lo.bot > lo.top + 8; };
    for (c = g.c0; c < g.c1; c++) for (r = g.r0; r < g.r1; r++) {
      var e = cells[c + "," + r]; if (!e || !e.cls || joins(e, cells[c + "," + (r + 1)])) continue;
      var tall = joins(cells[c + "," + (r - 1)], e) ? 2 : 1;
      items.push({ c: c, r: r - tall + 1, w: 1, h: tall, cls: e.cls });
    }
    return items;
  }
  // Copy a part of the screenshot, resized so one grid square is CELL pixels.
  function crop(im, x, y, w, h, ow, oh) {
    var o = new Float32Array(ow * oh * 3), W = im.width, H = im.height, sx = w / ow, sy = h / oh, d = im.data, n = Math.max(1, Math.round(sx));
    for (var j = 0; j < oh; j++) for (var i = 0; i < ow; i++) {
      var R = 0, G = 0, B = 0;
      for (var b = 0; b < n; b++) for (var a = 0; a < n; a++) {
        var fx = Math.min(W - 1.001, Math.max(0, x + (i + (a + 0.5) / n) * sx - 0.5)), fy = Math.min(H - 1.001, Math.max(0, y + (j + (b + 0.5) / n) * sy - 0.5));
        var ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, k = (iy * W + ix) * 4, l = k + W * 4, q = (1 - tx) * (1 - ty), s = tx * (1 - ty), t = (1 - tx) * ty, v = tx * ty;
        R += d[k] * q + d[k + 4] * s + d[l] * t + d[l + 4] * v; G += d[k + 1] * q + d[k + 5] * s + d[l + 1] * t + d[l + 5] * v; B += d[k + 2] * q + d[k + 6] * s + d[l + 2] * t + d[l + 6] * v;
      }
      var m = (j * ow + i) * 3, N = n * n; o[m] = R / N; o[m + 1] = G / N; o[m + 2] = B / N;
    }
    return { w: ow, h: oh, d: o };
  }

  // ---------- Every item in the storage and the bag, also those that are not collectibles ----------
  // The storage and the bag are 6 x 9 squares at a fixed distance from the right edge, on 16:9 and on 4:3 screens.
  var LAYOUT = { box: 17.25, bag: 10.575 };
  function medians(im, x0, x1, y0, y1) { return patch(im, x0, y0, Math.max(1, Math.round(x1 - x0)), Math.max(1, Math.round(y1 - y0))); }
  function apart(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
  // How clear the line between two squares is. (x, y) is the corner of the upper/left square.
  function border(im, x, y, p, vert) {
    var u = p / 62, res = 1e9, k = Math.max(3, Math.round(4 * u));
    [[3 * u, 9 * u], [p - 10 * u, p - 3 * u]].forEach(function (w) {
      var top = 0; for (var o = -2; o <= 1; o++) {
        var at = Math.round((vert ? x : y) + p) + o, f = function (q) { return vert ? medians(im, q, q + 1, y + w[0], y + w[1]) : medians(im, x + w[0], x + w[1], q, q + 1); }, g = f(at), a = f(at - k), b = f(at + k);
        top = Math.max(top, Math.min(apart(g, a), apart(g, b)), apart(a, b));
      }
      res = Math.min(res, top);
    });
    return res;
  }
  // An item that is two squares wide is drawn across the line between them. High value: something crosses the line.
  function crosses(im, x, y, p) {
    var res = 1e9; [-5, 4].forEach(function (o) {
      var X = Math.round(x + p + o * p / 62), a = Math.round(y + 0.15 * p), b = Math.round(y + 0.85 * p), v = [], d = [], i;
      for (i = a; i < b; i++) { var k = (i * im.width + X) * 4; v.push(im.data[k] + im.data[k + 1] + im.data[k + 2]); }
      var t = median(v.slice(0, 4)), e = median(v.slice(-4)); for (i = 0; i < v.length; i++) d.push(Math.abs(v[i] - t - (e - t) * i / (v.length - 1)));
      d.sort(function (p, q) { return p - q; }); res = Math.min(res, d[Math.floor(d.length * 0.85)]);
    });
    return res;
  }
  // The description box beside the mouse: [x0, y0, x1, y1]. Below its coloured title it always has the same flat grey and the same width.
  function tooltips(im, p) {
    var W = im.width, d = im.data, found = [];
    for (var y = Math.round(0.1 * im.height); y < 0.9 * im.height; y++) for (var x = 0, s = 0; x <= W; x++) {
      var k = (y * W + x) * 4; if (x < W && Math.abs(d[k] - 59) <= 9 && Math.abs(d[k + 1] - 60) <= 9 && Math.abs(d[k + 2] - 55) <= 9) continue;
      if (Math.abs((x - s) / p - 4.62) < 0.3) { var t = found.filter(function (f) { return Math.abs(f.x0 - s) < 0.2 * p; })[0]; if (!t) found.push(t = { x0: s, x1: x, y0: y, n: 0 }); t.n++; t.y1 = y; t.x0 = Math.min(t.x0, s); t.x1 = Math.max(t.x1, x); }
      s = x + 1;
    }
    return found.filter(function (t) { return t.n > 0.12 * p; }).map(function (t) { return [t.x0, t.y0 - Math.round(0.75 * p), t.x1, t.y1 + 2]; });
  }
  // A square you have not unlocked: a thin X in the middle and nothing around it. On a bright background it looks like an item.
  function locked(im, x, y, p) {
    var lum = function (a, b) { var k = (Math.round(b) * im.width + Math.round(a)) * 4; return im.data[k] + im.data[k + 1] + im.data[k + 2]; }, d = [], i, j;
    var top = function (a, b) { var m = 0; for (var g = -1; g < 2; g++) for (var h = -1; h < 2; h++) m = Math.max(m, lum(a + g, b + h)); return m; };
    for (j = Math.round(0.1 * p); j < 0.9 * p; j++) for (i = Math.round(0.1 * p); i < 0.9 * p; i++) if (i < 0.24 * p || i > 0.76 * p || j < 0.24 * p || j > 0.76 * p) d.push(Math.max(Math.abs(lum(x + i + 2, y + j) - lum(x + i, y + j)), Math.abs(lum(x + i, y + j + 2) - lum(x + i, y + j))));
    d.sort(function (a, b) { return a - b; }); if (d[Math.floor(d.length * 0.97)] > 14) return false;
    var cx = x + p / 2, cy = y + p / 2;
    return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(function (s) { return [0.08, 0.12, 0.16].every(function (r) { return top(cx + s[0] * r * p, cy + s[1] * r * p) - Math.max(top(cx + s[0] * r * p * 1.4, cy), top(cx, cy + s[1] * r * p * 1.4)) > -60; }); });
  }
  function findAll(im, side, bl, tips, p, lime) {
    var X = im.width - LAYOUT[side] * p, Y = 0.4947 * im.height - 4.5 * p, sx = 0, sy = 0, cy = 0, n = 0, c, r, k;
    bl.forEach(function (b) {
      var q = (b.x - X) / p, w = (b.w + 2) / p; if (q < -0.1 || q > 5.1 || Math.abs(q - Math.round(q)) > 0.09 || w > 4.1 || Math.abs(w - Math.round(w)) > 0.06 || b.y < Y - 0.1 * p || b.y + b.h > Y + 9.1 * p) return;
      var f = 6.2832 * (b.y + b.h + 1 - Y) / p; sx += (q - Math.round(q)) * p; sy += Math.sin(f); cy += Math.cos(f); n++;
    });
    if (!n || Math.sqrt(sx / n * sx / n) > 0.08 * p) return null;
    X += sx / n; Y += Math.atan2(sy, cy) / 6.2832 * p;
    var cells = {}, id = function (c, r) { return c + "," + r; }, lim = 0.4947 * im.height - 4.56 * p, end = 0.4947 * im.height + 4.56 * p, u = p / 62;
    for (r = -1; r < 10; r++) for (c = 0; c < 6; c++) {
      var x = X + c * p, y = Y + r * p; if (y < lim || y + p > end) continue;
      var v = [], x1 = Math.round(x + p - 6 * u), y1 = Math.round(y + p - 6 * u); for (var j = Math.round(y + 6 * u); j < y1; j++) for (var i = Math.round(x + 6 * u); i < x1; i++) { k = (j * im.width + i) * 4; v.push(im.data[k] + im.data[k + 1] + im.data[k + 2]); }
      v.sort(function (a, b) { return a - b; });
      var hid = tips.some(function (t) { return t[0] < x + 0.9 * p && t[2] > x + 0.1 * p && t[1] < y + 0.9 * p && t[3] > y + 0.1 * p; });
      cells[id(c, r)] = { c: c, r: r, x: x, y: y, on: !hid && v[Math.floor(v.length * 0.995)] - v[Math.floor(v.length * 0.005)] > 130 && !locked(im, x, y, p), hid: hid, g: 0 };
    }
    // The Trunk / Cargo buttons above a car's storage are not items. The chosen one is bright lime.
    for (r = -1; r < 10; r++) for (c = 0; c < 6; c++) {
      var e = cells[id(c, r)], t = 0; if (!e) continue;
      for (j = Math.round(e.y); j < e.y + p - 1; j++) for (i = Math.round(e.x); i < e.x + p - 1; i++) t += lime[j * im.width + i];
      if (t > 0.3 * p * p) for (k = 0; k < 6; k++) if (cells[id(k, r)]) cells[id(k, r)].on = false;
    }
    // Is the line between a square and its neighbour behind the description box, or does the item go on behind it?
    function cut(a, dc, dr) {
      var b = cells[id(a.c + dc, a.r + dr)]; if (!b || !b.hid) return false;
      var x = a.x + (dc > 0 ? p : 0), y = a.y + (dr > 0 ? p : 0), m = 7 * u, q = dc ? [x - m, a.y, x + m, a.y + p] : [a.x, y - m, a.x + p, y + m];
      if (tips.some(function (t) { return t[0] < q[2] && t[2] > q[0] && t[1] < q[3] && t[3] > q[1]; })) return true;
      var f = dc + dr > 0 ? a : b; return border(im, f.x, f.y, p, !!dc) < 24;
    }
    // Join the squares that belong to the same item
    var list = Object.keys(cells).map(function (q) { return cells[q]; }), par = list.map(function (_, i) { return i; }), bad = {};
    var root = function (i) { while (par[i] !== i) i = par[i]; return i; };
    list.forEach(function (a, i) { a.i = i; });
    list.forEach(function (a) {
      if (!a.on) return; var b = cells[id(a.c + 1, a.r)], d = cells[id(a.c, a.r + 1)];
      if (b && b.on) { var l = border(im, a.x, a.y, p, true); if (l < 24) { var s = crosses(im, a.x, a.y, p); if (s > 30) par[root(a.i)] = root(b.i); else if (l < 6) bad[a.i] = bad[b.i] = 1; } }
      if (d && d.on && border(im, a.x, a.y, p, false) < 24) par[root(a.i)] = root(d.i);
    });
    var groups = {}; list.forEach(function (a) { if (a.on) (groups[root(a.i)] = groups[root(a.i)] || []).push(a); });
    var out = [], hidden = 0;
    Object.keys(groups).forEach(function (g) {
      var m = groups[g], c0 = 99, c1 = -99, r0 = 99, r1 = -99; m.forEach(function (a) { c0 = Math.min(c0, a.c); c1 = Math.max(c1, a.c); r0 = Math.min(r0, a.r); r1 = Math.max(r1, a.r); });
      var w = c1 - c0 + 1, h = r1 - r0 + 1; if (w * h !== m.length || w > 5 || h > 3 || m.some(function (a) { return bad[a.i]; })) { hidden += m.length; return; }
      out.push({ c: c0, r: r0, w: w, h: h, x: X + c0 * p, y: Y + r0 * p, cut: m.some(function (a) { return cut(a, 1, 0) || cut(a, -1, 0) || cut(a, 0, 1) || cut(a, 0, -1); }) });
    });
    return { side: side, x: X, y: Y, items: out, hidden: hidden };
  }
  // A small picture of the item in numbers. Two pictures of the same item are almost equal, whatever the screen size.
  var SIG = 9, SAME = 0.86;
  // Money and ammunition are never on the sell list
  var LEAVE = ["1x1:2322322322322323332322322323322333332333439a99a9444232332232332765997ab9bba9a8343332443876ba8ecbcb98877754544548989a8887864ba87656653434547769a9776664a97654242342343555776776776443453454454342454aa9998999565aa9aaabba352353786676676565676676676","1x1:232232232232232232232232232332332332232333776776332232232232232554876ab9bca998343332333665db9ecacb8aa97763434547779a9998a86cba6643323425659999a9787665554342343342342555999776454343353453454342565888887aba675aa9aa9aaa352464675564565575675676676","1x1:232232232232232232232232232232232232232232454554232232332232332232454abaccbaa9343332333343665998aa8bba998343343555888aaaaa99987773432435559989a89985555553423423423424546656763433423433433433423424549999985649989989a9343343454887787565776787787","1x1:222222323223222223222222222333333333222433333333333333333333333332533543333333333333333333332543543333333333333333333332653765333333333333333322332543654333333333333332654654432653665333333333333332432543655a99999aaa333333333333333555777777777","1x1:222222222222222222222222322333333333333333333333333333333333333333332333333333333333333333333532543333333333333333332543632653333333333333333433753531643333333333333333333333332333333333333333333333333333333665999988333333333333333333555777777","1x1:333333333322332232232333333333333333333333322333333333333333333332432533543333333333333333432642642753333333333333333542864864864333333333333443642863853763333333333543532532752643543444444333333333333333666aaaaa9888333333333333333555776777666","1x1:332332332322322223232322332333333333333333333322333333333333333322432533543333333333333333332643643753333333333333333433863964864333333333333433542863863863333333333533642532752642642433333333333333333333544999a99bbb333333333333333554777777766"];
  function signature(im, x, y, w, h, p) {
    var u = p / 62, t = crop(im, x + 5 * u, y + 5 * u, w * p - 10 * u, h * p - 10 * u, SIG * 3, SIG * 3), o = [];
    for (var j = 0; j < SIG; j++) for (var i = 0; i < SIG; i++) for (var c = 0; c < 3; c++) { var s = 0; for (var b = 0; b < 3; b++) for (var a = 0; a < 3; a++) s += t.d[((j * 3 + b) * SIG * 3 + i * 3 + a) * 3 + c]; o.push(Math.min(15, Math.round(s / 9 / 16)).toString(16)); }
    return w + "x" + h + ":" + o.join("");
  }
  // 1 = same picture. The stack number (lower right) is left out, because it changes.
  function alike(a, b) {
    var p = a.indexOf(":") + 1; if (a.slice(0, p) !== b.slice(0, p) || a.length !== b.length) return 0;
    var m = [0, 0], n = 0, x = [], y = []; for (var j = 0; j < SIG; j++) for (var i = 0; i < SIG; i++) { if (j >= 6 && i >= 4) continue; for (var c = 0; c < 3; c++) { var k = p + (j * SIG + i) * 3 + c; x.push(parseInt(a[k], 16)); y.push(parseInt(b[k], 16)); } }
    n = x.length; for (i = 0; i < n; i++) { m[0] += x[i] / n; m[1] += y[i] / n; }
    var s = 0, v = 0, w = 0; for (i = 0; i < n; i++) { s += (x[i] - m[0]) * (y[i] - m[1]); v += (x[i] - m[0]) * (x[i] - m[0]); w += (y[i] - m[1]) * (y[i] - m[1]); }
    return v && w ? s / Math.sqrt(v * w) : 0;
  }

  function leave(sig) { return LEAVE.some(function (q) { return alike(q, sig) > 0.82; }); }

  function Scanner(icons) { this.icons = icons; this.cache = {}; this.fg = {}; }
  // Which pixels of the reference icon are the item itself (the rest is dark background)
  Scanner.prototype.foreground = function (key) {
    if (this.fg[key]) return this.fg[key];
    var b = REF_BOX[key], W = this.icons.width, d = this.icons.data, w = b[2], h = b[3], m = new Uint8Array(w * h), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var k = ((b[1] + y) * W + b[0] + x) * 4, v = Math.max(d[k], d[k + 1], d[k + 2]); m[y * w + x] = v - Math.min(d[k], d[k + 1], d[k + 2]) > 18 || v > 52 ? 1 : 0; }
    function morph(a, want) { var o = new Uint8Array(a.length); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var hit = !want; for (var j = -2; j <= 2; j++) for (var i = -2; i <= 2; i++) { var X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; if (!!a[Y * w + X] === want) hit = want; } o[y * w + x] = hit ? 1 : 0; } return o; }
    return (this.fg[key] = morph(morph(m, true), false));
  };
  Scanner.prototype.template = function (key, nw, nh) {
    var id = key + nw + "x" + nh; if (this.cache[id]) return this.cache[id];
    var b = REF_BOX[key], t = crop(this.icons, b[0], b[1], b[2], b[3], nw, nh).d, f = this.foreground(key), list = [];
    for (var y = 0; y < nh; y++) for (var x = 0; x < nw; x++) if (f[Math.min(b[3] - 1, Math.floor((y + 0.5) * b[3] / nh)) * b[2] + Math.min(b[2] - 1, Math.floor((x + 0.5) * b[2] / nw))]) list.push([x, y]);
    function pack(px) {
      var n = px.length, v = new Float32Array(n * 3), X = new Int16Array(n), Y = new Int16Array(n), m = [0, 0, 0], q = 0, i, c;
      px.forEach(function (p, i) { X[i] = p[0]; Y[i] = p[1]; for (c = 0; c < 3; c++) m[c] += (v[i * 3 + c] = t[(p[1] * nw + p[0]) * 3 + c]); });
      for (i = 0; i < n; i++) for (c = 0; c < 3; c++) { v[i * 3 + c] -= m[c] / n; q += v[i * 3 + c] * v[i * 3 + c]; }
      return { n: n, v: v, X: X, Y: Y, q: q };
    }
    return (this.cache[id] = { full: pack(list), few: pack(list.filter(function (p) { return p[0] % 3 === 1 && p[1] % 3 === 1; })) });
  };
  // Normalised colour correlation of a template at one position
  function ncc(roi, t, ox, oy) {
    var a = 0, b = 0, c = 0, s = 0, dot = 0, d = roi.d, w = roi.w;
    for (var i = 0, j = 0; i < t.n; i++, j += 3) {
      var k = ((oy + t.Y[i]) * w + ox + t.X[i]) * 3, r = d[k], g = d[k + 1], e = d[k + 2];
      a += r; b += g; c += e; s += r * r + g * g + e * e; dot += t.v[j] * r + t.v[j + 1] * g + t.v[j + 2] * e;
    }
    var va = s - (a * a + b * b + c * c) / t.n; return va > 1 && t.q > 1 ? dot / Math.sqrt(va * t.q) : -1;
  }
  Scanner.prototype.scoreKey = function (roi, key, few, scales) {
    var b = REF_BOX[key], fit = Math.min(roi.w / b[2], roi.h / b[3]), best = { s: -1 };
    for (var i = 0; i < scales.length; i++) {
      var nw = Math.round(b[2] * fit * scales[i]), nh = Math.round(b[3] * fit * scales[i]); if (nw < 8 || nh < 8 || nw > roi.w - 2 || nh > roi.h - 2) continue;
      var t = this.template(key, nw, nh)[few ? "few" : "full"], cx = (roi.w - nw) / 2, cy = (roi.h - nh) / 2, D = 8, st = few ? 2 : 1; if (t.n < 12) continue;
      for (var y = Math.max(0, Math.floor(cy - D)); y <= Math.min(roi.h - nh, cy + D); y += st) for (var x = Math.max(0, Math.floor(cx - D)); x <= Math.min(roi.w - nw, cx + D); x += st) { var v = ncc(roi, t, x, y); if (v > best.s) best = { s: v, scale: scales[i], x: x, y: y, w: nw, h: nh }; }
    }
    return best;
  };
  Scanner.prototype.identify = function (roi, cls, wide, tall) {
    var me = this, few = KEYS.filter(function (k) { var b = REF_BOX[k], q = b[2] / b[3]; return rarityOf(k) === cls && !(wide > tall && q < 0.95) && !(tall > wide && q > 1.05); })
      .map(function (k) { var r = me.scoreKey(roi, k, true, SCALES); return { k: k, s: r.s, scale: r.scale }; }).sort(function (a, b) { return b.s - a.s; });
    if (!few.length || few[0].s < 0.4) return null;
    var top = few.slice(0, 4).map(function (f) { var r = me.scoreKey(roi, f.k, false, [f.scale - 0.04, f.scale, f.scale + 0.04]); return { k: f.k, s: r.s, at: r }; }).sort(function (a, b) { return b.s - a.s; });
    return { key: top[0].k, score: top[0].s, margin: top[0].s - (top[1] ? top[1].s : 0), tint: this.tint(roi, top[0].k, top[0].at) };
  };

  // Difference in colour tone between the icon and what was found (0 = same). A pink bottle has the shape of a brown one, but not the tone.
  Scanner.prototype.tint = function (roi, key, at) {
    var t = this.template(key, at.w, at.h).full, b = REF_BOX[key], ref = crop(this.icons, b[0], b[1], b[2], b[3], at.w, at.h).d, p = [0, 0, 0], q = [0, 0, 0];
    for (var i = 0; i < t.n; i++) for (var c = 0; c < 3; c++) { p[c] += ref[(t.Y[i] * at.w + t.X[i]) * 3 + c]; q[c] += roi.d[((at.y + t.Y[i]) * roi.w + at.x + t.X[i]) * 3 + c]; }
    var sp = p[0] + p[1] + p[2], sq = q[0] + q[1] + q[2]; return Math.abs(p[0] / sp - q[0] / sq) + Math.abs(p[1] / sp - q[1] / sq) + Math.abs(p[2] / sp - q[2] / sq);
  };

  // ---------- Stack number in the lower right corner ----------
  function glyphs(roi, min) {
    var x0 = roi.w - 48, y0 = roi.h - 24, w = 46, h = 22, m = new Uint8Array(w * h), g = new Float32Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var k = ((y0 + y) * roi.w + x0 + x) * 3, v = Math.min(roi.d[k], roi.d[k + 1], roi.d[k + 2]); g[y * w + x] = v; m[y * w + x] = v > (min || 150) ? 1 : 0; }
    return blobs(m, w, h, 2, 8).filter(function (b) { return b.h >= 10 && b.h <= 16 && b.w <= 11 && b.y + b.h >= h - 8 && b.y + b.h <= h - 2; }).sort(function (a, b) { return b.x - a.x; }).map(function (b) {
      // 6x9 samples in a fixed 8 pixel wide box (so a narrow 1 stays narrow), tried at a few tiny offsets
      function look(dx, dy) { var o = [], W = 8, bx = b.x + b.w / 2 - W / 2 + dx; for (var j = 0; j < 9; j++) for (var i = 0; i < 6; i++) {
        var s = 0; for (var a = 0; a < 2; a++) for (var c = 0; c < 2; c++) { var X = Math.min(w - 1.01, Math.max(0, bx + (i + (a + 0.5) / 2) * W / 6 - 0.5)), Y = Math.min(h - 1.01, Math.max(0, b.y + dy + (j + (c + 0.5) / 2) * 11 / 9 - 0.5)), ix = X | 0, iy = Y | 0, tx = X - ix, ty = Y - iy, k = iy * w + ix; s += (g[k] * (1 - tx) + g[k + 1] * tx) * (1 - ty) + (g[k + w] * (1 - tx) + g[k + w + 1] * tx) * ty; }
        o.push(Math.round(s / 4)); } return o; }
      var o = look(0, 0), all = []; [-0.8, -0.4, 0, 0.4, 0.8].forEach(function (dx) { [-0.5, 0, 0.5, 1].forEach(function (dy) { all.push(look(dx, dy)); }); });
      return { x: b.x, w: b.w, y: b.y, h: b.h, v: o, all: all, right: w - b.x - b.w };
    });
  }
  function corr(a, b) { var n = a.length, ma = 0, mb = 0, i, s = 0, p = 0, q = 0; for (i = 0; i < n; i++) { ma += a[i] / n; mb += b[i] / n; } for (i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); p += (a[i] - ma) * (a[i] - ma); q += (b[i] - mb) * (b[i] - mb); } return p && q ? s / Math.sqrt(p * q) : 0; }
  // On small screens the numbers are blurred, so a lower brightness is tried when nothing was found.
  function readCount(roi) {
    for (var t = 0; t < 3; t++) { var n = readAt(roi, [150, 128, 110][t]); if (n) return n; }
    return 1;
  }
  function readAt(roi, min) {
    var gs = glyphs(roi, min), txt = "", edge = null;
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i]; if (edge === null ? g.right > 8 : edge - (g.x + g.w) > 4) break;
      var best = [0, ""]; DIGITS.forEach(function (d, n) { g.all.forEach(function (v) { var c = corr(v, d); if (c > best[0]) best = [c, String(n)]; }); });
      if (best[0] < 0.8) break; txt = best[1] + txt; edge = g.x;
    }
    var n = parseInt(txt, 10); return n >= 1 && n <= 99 ? n : 0;
  }

  // ---------- One screenshot ----------
  // Returns {grids:[{side, cells:{"col,row":look}}], items:[{key, count, score, grid, X, Y, rect}], desk}
  // X and Y are grid coordinates on the screen, so the same storage can be lined up between screenshots.
  Scanner.prototype.analyze = function (im) {
    var W = im.width, H = im.height, m = colourMasks(im), me = this, minW = 0.035 * H, minH = 0.014 * H;
    var bl = blobs(m.E, W, H, minW, minH).concat(blobs(m.L, W, H, minW, minH)), p = findPitch(bl, W, H), out = { grids: [], items: [], desk: false };
    // The Collections table shows what you still NEED (0/1), not what you own. Its selected tab is a small bright green button.
    out.desk = blobs(m.T, W, H, 0.07 * H, 0.03 * H).some(function (b) { var q = b.w / b.h; return b.w < 0.14 * H && q > 1.8 && q < 3 && b.a / (b.w * b.h) > 0.6 && b.y < 0.35 * H && b.x < 0.56 * W; });
    if (!p) return out;
    out.p = p; out.others = []; out.hidden = 0; out.full = {}; out.w = W; out.h = H;
    var green = blobs(m.G, W, H, minW, minH), tips = tooltips(im, p), all = ["box", "bag"].map(function (s) { return out.desk && s === "box" ? null : findAll(im, s, bl.concat(green), tips, p, m.T); });
    function looks(g) {
      // What every square looks like (5x5 colours), used to line up two screenshots of the same storage
      var cells = {}, u = p / CELL, top = 0.174 * H, bot = 0.815 * H;
      for (var c = g.c0; c < g.c1; c++) for (var r = -14; r < 14; r++) {
        var y = g.y + r * p; if (y < top || y + p > bot) continue;
        var t = crop(im, g.x + c * p + 8 * u, y + 8 * u, 60 * u, 60 * u, 5, 5), t2 = crop(im, g.x + c * p + 8 * u, y + 8 * u, 60 * u, 60 * u, 20, 20), v = [], lo = 999, hi = 0;
        for (var j = 0; j < 5; j++) for (var i = 0; i < 5; i++) for (var ch = 0; ch < 3; ch++) { var s = 0; for (var q = 0; q < 16; q++) s += t2.d[((j * 4 + (q >> 2)) * 20 + i * 4 + (q & 3)) * 3 + ch]; v.push(Math.round(s / 16)); }
        for (j = 0; j < 400; j++) { var lum = t2.d[j * 3] + t2.d[j * 3 + 1] + t2.d[j * 3 + 2]; if (lum < lo) lo = lum; if (lum > hi) hi = lum; }
        cells[c + "," + r] = { v: v, e: hi - lo < 130 ? 1 : 0 };
      }
      return cells;
    }
    findGrids(bl, p).forEach(function (g) {
      var side = g.x + g.c0 * p > 0.5 * W ? "bag" : "box"; if (out.desk && side === "box") return;
      var its = findItems(im, g, p), at = {}, cand = []; its.forEach(function (i) { at[i.c + "," + i.r] = i; });
      its.forEach(function (i) {
        [1, 2].forEach(function (w) {
          if (w === 2) { var o = at[(i.c + 1) + "," + i.r]; if (!o || o.h !== i.h || o.cls !== i.cls) return; }
          var x = g.x + i.c * p, y = g.y + i.r * p, u = p / CELL, roi = crop(im, x + u, y + u, w * p - 2 * u, i.h * p - 2 * u, w * CELL - 2, i.h * CELL - 2), r = me.identify(roi, i.cls, w, i.h);
          if (r && r.score >= MIN_SCORE && r.margin >= MIN_MARGIN && r.tint <= MAX_TINT) cand.push({ tint: r.tint, key: r.key, score: Math.round(r.score * 100) / 100, margin: Math.round(r.margin * 100) / 100, count: readCount(roi), c: i.c, r: i.r, w: w, h: i.h, rect: [Math.round(x), Math.round(y), Math.round(w * p), Math.round(i.h * p)] });
        });
      });
      var used = {}, gi = out.grids.length;
      cand.sort(function (a, b) { return b.score - a.score; }).forEach(function (k) {
        var cl = [], a, b; for (a = 0; a < k.w; a++) for (b = 0; b < k.h; b++) cl.push((k.c + a) + "," + (k.r + b));
        if (cl.some(function (id) { return used[id]; }) || out.items.some(function (o) { return Math.min(k.rect[0] + k.rect[2], o.rect[0] + o.rect[2]) - Math.max(k.rect[0], o.rect[0]) > 0.4 * p && Math.min(k.rect[1] + k.rect[3], o.rect[1] + o.rect[3]) - Math.max(k.rect[1], o.rect[1]) > 0.4 * p; })) return; cl.forEach(function (id) { used[id] = 1; });
        out.items.push({ tint: k.tint, key: k.key, count: k.count, score: k.score, margin: k.margin, grid: gi, c: k.c, r: k.r, w: k.w, h: k.h, rect: k.rect });
      });
      var cells = looks(g);
      out.grids.push({ side: side, x: g.x / p, y: g.y / p, cells: cells });
    });
    all.forEach(function (g) {
      if (!g) return; out.full[g.side] = 1; out.hidden += g.hidden;
      g.items.forEach(function (i) {
        var x = i.x, y = i.y, w = i.w * p, h = i.h * p, u = p / CELL;
        if (out.items.some(function (k) { var R = k.rect; return Math.min(x + w, R[0] + R[2]) - Math.max(x, R[0]) > 0.3 * p && Math.min(y + h, R[1] + R[3]) - Math.max(y, R[1]) > 0.3 * p; })) return;
        var cls = classOf(medians(im, x + 2 * u, x + 6 * u, y + h - 9 * u, y + h - 4 * u)), roi = crop(im, x + u, y + u, w - 2 * u, h - 2 * u, i.w * CELL - 2, i.h * CELL - 2), r = cls && i.w <= 2 && i.h <= 2 ? me.identify(roi, cls, i.w, i.h) : null;
        for (var gi = 0, c, q; gi < out.grids.length; gi++) { var G = out.grids[gi]; c = x / p - G.x; q = y / p - G.y; if (G.side === g.side && Math.abs(c - Math.round(c)) < 0.12 && Math.abs(q - Math.round(q)) < 0.12) break; }
        if (gi === out.grids.length) { out.grids.push({ side: g.side, x: g.x / p, y: g.y / p, cells: looks({ x: g.x, y: g.y, c0: 0, c1: 6 }) }); c = i.c; q = i.r; }
        c = Math.round(c); q = Math.round(q);
        if (r && r.score >= MIN_SCORE && r.margin >= MIN_MARGIN && r.tint <= MAX_TINT) { // a collectible the first look missed
          out.items.push({ tint: r.tint, key: r.key, count: readCount(roi), score: Math.round(r.score * 100) / 100, margin: Math.round(r.margin * 100) / 100, grid: gi, c: c, r: q, w: i.w, h: i.h, rect: [Math.round(x), Math.round(y), Math.round(w), Math.round(h)] }); return;
        }
        if (i.cut) { out.hidden++; return; } // partly behind the description box: it could be anything
        out.others.push({ side: g.side, grid: gi, c: c, r: q, w: i.w, h: i.h, cls: cls, count: readCount(roi), rect: [Math.round(x), Math.round(y), Math.round(w), Math.round(h)], sig: signature(im, x, y, i.w, i.h, p), near: r && r.score >= 0.64 && r.tint <= 0.13 ? r.key : null, score: r ? Math.round(r.score * 100) / 100 : 0 });
        var last = out.others[out.others.length - 1]; last.leave = leave(last.sig);
      });
    });
    // The part of the screenshot with the storage and the bag: [x, y, w, h]
    var see = out.items.concat(out.others).map(function (i) { return [i.rect[0], i.rect[1], i.rect[0] + i.rect[2], i.rect[1] + i.rect[3]]; });
    if (see.length) {
      all.forEach(function (g) { if (g) see.push([g.x, 0.4947 * H - 4.56 * p, g.x + 6 * p, 0.4947 * H + 4.56 * p]); });
      var lo = function (k) { return Math.max(0, Math.round(Math.min.apply(null, see.map(function (v) { return v[k]; })) - 0.3 * p)); }, hi = function (k, m) { return Math.min(m, Math.round(Math.max.apply(null, see.map(function (v) { return v[k]; })) + 0.3 * p)); };
      out.view = [lo(0), lo(1), hi(2, W) - lo(0), hi(3, H) - lo(1)];
    }
    return out;
  };

  // ---------- Several screenshots ----------
  // How far (in rows) screenshot b is scrolled compared to a, or null when they do not show the same storage.
  function lineUp(a, b) {
    var dc = Math.round(b.x - a.x); if (Math.abs(b.x - a.x - dc) > 0.12) return null; // dc: same column in both
    var ak = Object.keys(a.cells), best = null;
    for (var k = -14; k <= 14; k++) {
      var ok = 0, bad = 0, soft = 0, kinds = [];
      ak.forEach(function (id) {
        var q = id.split(","), A = a.cells[id], B = b.cells[(+q[0] - dc) + "," + (+q[1] + k)]; if (!B || (A.e && B.e)) return;
        if (A.e !== B.e) { soft++; return; }
        var s = 0; for (var i = 0; i < 75; i++) s += Math.abs(A.v[i] - B.v[i]);
        if (s / 75 < 11) { ok++; if (!kinds.some(function (v) { var d = 0; for (var i = 0; i < 75; i++) d += Math.abs(v[i] - A.v[i]); return d / 75 < 14; })) kinds.push(A.v); } else bad++;
      });
      // same items in the same places; a few may have been added, moved or be under the mouse
      if (ok && kinds.length >= 2 && ok / (ok + bad + soft) >= 0.6 || ok && bad + soft === 0) { var sc = kinds.length * 3 + ok - 2 * bad - soft; if (!best || sc > best.sc) best = { k: k, sc: sc, dc: dc }; }
    }
    return best;
  }
  // shots: results of analyze(), oldest first. Returns {counts:{key:n}, boxes, repeats}
  function combine(shots) {
    var boxes = [], bag = null, repeats = 0, kinds = [];
    function kindOf(o) { // the same item on several pictures gets the same name: ?0, ?1 ...
      for (var i = 0; i < kinds.length; i++) if (alike(kinds[i].sig, o.sig) > SAME) { if (o.near) kinds[i].near = o.near; return "?" + i; }
      kinds.push(o); return "?" + (kinds.length - 1);
    }
    // Put one grid into a storage we already know (or an empty one). hit = how it lines up with an earlier picture of it.
    function merge(B, g, its, hit) {
      var off = hit ? { c: hit.v.c + hit.l.dc, r: hit.v.r - hit.l.k } : { c: 0, r: 0 };
      Object.keys(B.items).forEach(function (id) {
        var q = id.split(","), it = B.items[id], empty = true, taken = false, again = false;
        for (var a = 0; a < it.w; a++) for (var b = 0; b < it.h; b++) { var cell = g.cells[(+q[0] + a - off.c) + "," + (+q[1] + b - off.r)]; if (!cell || !cell.e) empty = false; }
        its.forEach(function (i) { var c = i.c + off.c, r = i.r + off.r; if (c < +q[0] + it.w && +q[0] < c + i.w && r < +q[1] + it.h && +q[1] < r + i.h) { taken = true; if (i.key === it.key) again = true; } });
        if (again && it.key[0] !== "?") repeats++;
        if (empty || taken) delete B.items[id]; // the newest picture decides, but something hidden behind the mouse or a tooltip stays
      });
      its.forEach(function (i) { B.items[(i.c + off.c) + "," + (i.r + off.r)] = { key: i.key, w: i.w, h: i.h, count: i.count }; });
      B.views.push({ g: g, c: off.c, r: off.r });
    }
    function match(list, g) { var hit = null; list.forEach(function (B) { B.views.forEach(function (v) { var l = lineUp(v.g, g); if (l && (!hit || l.sc >= hit.l.sc)) hit = { B: B, v: v, l: l }; }); }); return hit; }
    shots.forEach(function (s) {
      var bags = [];
      s.grids.forEach(function (g, gi) {
        var its = s.items.concat((s.others || []).map(function (o) { return { key: kindOf(o), grid: o.grid, c: o.c, r: o.r, w: o.w, h: o.h, count: o.count }; })).filter(function (i) { return i.grid === gi; }), bagNow = g.side === "bag", hit = match(bagNow ? bag || [] : boxes, g), B = hit ? hit.B : { views: [], items: {} };
        merge(B, g, its, hit);
        if (bagNow) bags.push(B); else if (!hit) boxes.push(B);
      });
      if (s.grids.length) bag = bags; // you only carry one bag, so the newest picture of it counts (also when it is empty now)
    });
    var counts = {}; function add(k, n) { counts[k] = Math.min(99, (counts[k] || 0) + n); }
    boxes.forEach(function (B) { for (var id in B.items) add(B.items[id].key, B.items[id].count); });
    (bag || []).forEach(function (B) { for (var id in B.items) add(B.items[id].key, B.items[id].count); });
    var others = []; kinds.forEach(function (o, i) { var n = counts["?" + i]; delete counts["?" + i]; if (n && !leave(o.sig)) others.push({ s: o.sig, n: n, i: o.img || "", c: o.cls || "", k: o.near || "" }); });
    return { counts: counts, others: others, boxes: boxes.length, repeats: repeats };
  }

  root.RobRun = { Scanner: Scanner, combine: combine, lineUp: lineUp, alike: alike, SAME: SAME, _all: findAll, _sig: signature, _tips: tooltips, _glyphs: glyphs, _count: readCount, _corr: corr, _digits: DIGITS, _crop: crop };
  if (typeof module !== "undefined") module.exports = root.RobRun;

  // ---------- Worker ----------
  if (typeof importScripts === "function") {
    var ready = null;
    var pixels = function (bmp, maxH) { var f = Math.min(1, maxH / bmp.height), w = Math.round(bmp.width * f), h = Math.round(bmp.height * f), c = new OffscreenCanvas(w, h), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, w, h); bmp.close(); return g.getImageData(0, 0, w, h); };
    // A small JPEG of every item that is not a collectible, for the sell list
    var photos = function (im, r) {
      if (!r.others.length) return r; var all = new OffscreenCanvas(im.width, im.height); all.getContext("2d").putImageData(im, 0, 0);
      return Promise.all(r.others.map(function (o) { var R = o.rect, f = 64 / r.p, c = new OffscreenCanvas(Math.round((R[2] - 3) * f), Math.round((R[3] - 3) * f)), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(all, R[0] + 1, R[1] + 1, R[2] - 3, R[3] - 3, 0, 0, c.width, c.height);
        return c.convertToBlob({ type: "image/jpeg", quality: 0.8 }).then(function (b) { return b.arrayBuffer(); }).then(function (a) { o.img = "data:image/jpeg;base64," + btoa(String.fromCharCode.apply(null, new Uint8Array(a))); }); })).then(function () { return r; });
    };
    var tick = 0;
    root.onmessage = function (e) {
      var q = e.data;
      if (q.tick !== undefined) { clearInterval(tick); if (q.tick) tick = setInterval(function () { root.postMessage({ tick: 1 }); }, q.tick); return; } // timers in a worker keep running while you play
      ready = ready || fetch("icons.png").then(function (r) { if (!r.ok) throw new Error("icons.png missing"); return r.blob(); }).then(createImageBitmap).then(function (b) { return new Scanner(pixels(b, 4096)); });
      ready.then(function (sc) { return createImageBitmap(q.file).then(function (b) { var im = pixels(b, 1440); return photos(im, sc.analyze(im)); }); })
        .then(function (r) { root.postMessage({ id: q.id, result: r }); }, function (x) { root.postMessage({ id: q.id, error: x && x.message || String(x) }); });
    };
  }
})(typeof self !== "undefined" ? self : globalThis);
