// Icon recognition for ROB RUN inventory screenshots. Runs fully in the browser with OpenCV.js.
// Finds purple (Epic) and gold (Legendary) inventory cells and compares the icon in each
// against the 58 reference icons in icons.png. No AI service, no data leaves the PC.
(function (root) {
  "use strict";

  // Tight crop of each reference icon inside icons.png: [x, y, w, h]
  var REF_BOX = {"eclipse":[16,8,29,53],"oldpocket":[84,6,24,55],"dashcam":[131,3,56,56],"wheel":[205,9,34,52],"carperf":[277,7,26,54],"keychain":[325,8,52,53],"hubrid":[389,19,51,38],"ztx":[465,10,30,51],"dsmax":[7,80,52,37],"penaraiw":[70,75,50,46],"refier":[131,73,56,52],"maffi":[203,75,39,46],"zipit":[263,77,49,44],"vial":[328,69,51,56],"gluco":[394,75,49,48],"stdgun":[455,73,51,50],"profclean":[8,144,49,45],"profgrease":[85,142,24,47],"ballistic":[145,141,39,48],"rcarab":[200,135,50,52],"redolive":[270,139,36,50],"cyber":[326,147,52,26],"pmulti":[387,136,56,50],"ct3":[467,134,29,54],"huba":[6,204,51,46],"mystic":[68,203,55,47],"deity":[140,202,36,51],"digsoul":[196,210,52,31],"lacrocas":[271,197,33,56],"krystal":[340,197,23,56],"compressor":[393,210,49,35],"pdashcam":[455,200,53,53],"emblem":[7,267,51,45],"pdlaptop":[71,278,52,25],"tuver":[133,266,56,51],"beathead":[198,274,53,33],"drone":[264,266,50,51],"pride":[332,266,47,48],"polex":[391,269,51,45],"penarai_n":[456,260,50,57],"amina":[9,333,50,42],"playgirl":[71,331,51,50],"ampule":[136,327,51,53],"loupes":[200,333,49,44],"refined":[263,331,51,49],"synth":[341,329,24,52],"binoc":[388,332,57,46],"tcarab":[454,326,52,55],"stove":[16,392,31,53],"skydragon":[74,390,34,55],"nightfall":[134,408,54,24],"cmulti":[196,393,55,52],"ctta":[271,393,33,52],"joker":[326,395,52,48],"eason":[389,395,55,45],"pitbull":[460,387,45,57],"mask":[4,464,54,35],"opaline":[69,468,53,33],"duchee":[139,455,44,52]};
  var EPIC = "eclipse oldpocket dashcam wheel carperf keychain hubrid ztx dsmax penaraiw refier maffi zipit vial gluco stdgun profclean profgrease ballistic rcarab redolive cyber pmulti ct3 huba mystic deity digsoul lacrocas".split(" ");
  var SIZES = [[1, 1], [2, 1], [1, 2], [2, 2]];
  var SCALES = [0.6, 0.7, 0.8, 0.9];
  var THRESHOLD = 0.66, MARGIN = 0.1, MAX_WIDTH = 1920;

  function rarityOf(key) { return EPIC.indexOf(key) >= 0 ? "E" : "L"; }

  function features(cv, rgb) {
    var g = new cv.Mat(), gf = new cv.Mat(), gx = new cv.Mat(), gy = new cv.Mat(), mag = new cv.Mat();
    cv.cvtColor(rgb, g, cv.COLOR_RGB2GRAY);
    g.convertTo(gf, cv.CV_32F);
    cv.Sobel(gf, gx, cv.CV_32F, 1, 0, 3);
    cv.Sobel(gf, gy, cv.CV_32F, 0, 1, 3);
    cv.magnitude(gx, gy, mag);
    g.delete(); gx.delete(); gy.delete();
    return { g: gf, m: mag };
  }
  function freeF(f) { f.g.delete(); f.m.delete(); }

  function hsvMask(cv, hsv, lo, hi) {
    var l = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [lo[0], lo[1], lo[2], 0]);
    var h = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [hi[0], hi[1], hi[2], 255]);
    var m = new cv.Mat();
    cv.inRange(hsv, l, h, m);
    l.delete(); h.delete();
    var k = cv.Mat.ones(3, 3, cv.CV_8U), o = new cv.Mat();
    cv.morphologyEx(m, o, cv.MORPH_OPEN, k);
    k.delete(); m.delete();
    return o;
  }

  function components(cv, mask, w) {
    var lab = new cv.Mat(), st = new cv.Mat(), cen = new cv.Mat(), out = [];
    var n = cv.connectedComponentsWithStats(mask, lab, st, cen);
    for (var i = 1; i < n; i++) {
      var x = st.intAt(i, 0), y = st.intAt(i, 1), bw = st.intAt(i, 2), bh = st.intAt(i, 3), a = st.intAt(i, 4);
      if (bw < 0.02 * w || bh < 0.02 * w || a / (bw * bh) < 0.25) continue;
      out.push([x, y, bw, bh]);
    }
    lab.delete(); st.delete(); cen.delete();
    return out;
  }

  function estimateCell(all, w) {
    var dims = [];
    all.forEach(function (c) { dims.push(c[2], c[3]); });
    if (!dims.length) return 0;
    var best = null;
    for (var c = 0.02 * w; c < 0.09 * w; c += 0.5) {
      var ok = 0, pen = 0;
      for (var i = 0; i < dims.length; i++) {
        var r = dims[i] / c, rr = Math.round(r);
        if (Math.abs(r - rr) < 0.12 && rr >= 1 && rr <= 3) ok++;
        pen += Math.abs(rr - 1);
      }
      var sc = ok - 0.02 * pen;
      if (!best || sc > best[0]) best = [sc, c];
    }
    var cell = best[1], one = dims.filter(function (d) { return Math.abs(d / cell - 1) < 0.12; });
    return one.length ? one.reduce(function (a, b) { return a + b; }, 0) / one.length : cell;
  }

  function Scanner(cv, iconsRGBA) {
    this.cv = cv;
    this.icons = new cv.Mat();
    cv.cvtColor(iconsRGBA, this.icons, cv.COLOR_RGBA2RGB);
    this.cache = {};
  }
  Scanner.prototype.template = function (key, nw, nh) {
    var id = key + ":" + nw + "x" + nh;
    if (!this.cache[id]) {
      var b = REF_BOX[key], roi = this.icons.roi(new this.cv.Rect(b[0], b[1], b[2], b[3])), t = new this.cv.Mat();
      this.cv.resize(roi, t, new this.cv.Size(nw, nh), 0, 0, this.cv.INTER_AREA);
      roi.delete();
      this.cache[id] = features(this.cv, t);
      t.delete();
    }
    return this.cache[id];
  };
  // Best score for one reference icon inside one item rectangle (icon must sit near the middle).
  Scanner.prototype.scoreOne = function (f, W, H, key) {
    var cv = this.cv, b = REF_BOX[key], best = -1;
    for (var s = 0; s < SCALES.length; s++) {
      var sc = Math.min(W * SCALES[s] / b[2], H * SCALES[s] / b[3]);
      var nw = Math.max(4, Math.floor(b[2] * sc)), nh = Math.max(4, Math.floor(b[3] * sc));
      if (nw >= W || nh >= H) continue;
      var t = this.template(key, nw, nh), r1 = new cv.Mat(), r2 = new cv.Mat(), R = new cv.Mat();
      cv.matchTemplate(f.m, t.m, r1, cv.TM_CCOEFF_NORMED);
      cv.matchTemplate(f.g, t.g, r2, cv.TM_CCOEFF_NORMED);
      cv.addWeighted(r1, 0.6, r2, 0.4, 0, R);
      var cx = (W - nw) / 2, cy = (H - nh) / 2, dx = 0.18 * W, dy = 0.18 * H;
      var x0 = Math.floor(Math.max(0, cx - dx)), x1 = Math.floor(Math.min(R.cols, cx + dx + 1));
      var y0 = Math.floor(Math.max(0, cy - dy)), y1 = Math.floor(Math.min(R.rows, cy + dy + 1));
      if (x1 > x0 && y1 > y0) {
        var sub = R.roi(new cv.Rect(x0, y0, x1 - x0, y1 - y0));
        var mm = cv.minMaxLoc(sub);
        if (mm.maxVal > best) best = mm.maxVal;
        sub.delete();
      }
      r1.delete(); r2.delete(); R.delete();
    }
    return best;
  };
  Scanner.prototype.rankRect = function (rgb, rect, rarity) {
    var cv = this.cv, roi = rgb.roi(new cv.Rect(rect[0], rect[1], rect[2], rect[3]));
    var crop = roi.clone(); roi.delete();
    var f = features(cv, crop); crop.delete();
    var res = [];
    for (var k in REF_BOX) {
      if (rarityOf(k) !== rarity) continue;
      res.push([this.scoreOne(f, rect[2], rect[3], k), k]);
    }
    freeF(f);
    res.sort(function (a, b) { return b[0] - a[0]; });
    return res;
  };
  // rgba: cv.Mat (CV_8UC4). Returns [{key, score, rect}] in the coordinates of the (possibly downscaled) image.
  Scanner.prototype.scan = function (rgba, onProgress) {
    var cv = this.cv, rgb = new cv.Mat();
    cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    if (rgb.cols > MAX_WIDTH) {
      var small = new cv.Mat(), f = MAX_WIDTH / rgb.cols;
      cv.resize(rgb, small, new cv.Size(MAX_WIDTH, Math.round(rgb.rows * f)), 0, 0, cv.INTER_AREA);
      rgb.delete(); rgb = small;
    }
    var w = rgb.cols, hsv = new cv.Mat();
    cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    var P = hsvMask(cv, hsv, [125, 61, 51], [160, 255, 199]);
    var G = hsvMask(cv, hsv, [18, 91, 91], [35, 255, 219]);
    var Gr = hsvMask(cv, hsv, [45, 41, 36], [85, 255, 159]);
    hsv.delete();
    var cP = components(cv, P, w), cG = components(cv, G, w), cGr = components(cv, Gr, w);
    P.delete(); G.delete(); Gr.delete();
    var cell = estimateCell(cP.concat(cG, cGr), w), found = [];
    if (!cell) { rgb.delete(); return found; }
    var jobs = [];
    cP.forEach(function (c) { jobs.push(["E", c]); });
    cG.forEach(function (c) { jobs.push(["L", c]); });
    for (var j = 0; j < jobs.length; j++) {
      if (onProgress) onProgress(j / jobs.length);
      var rar = jobs[j][0], c = jobs[j][1];
      var nx = Math.max(1, Math.round(c[2] / cell)), ny = Math.max(1, Math.round(c[3] / cell));
      if (nx * ny > 16) continue; // big panels (weapon slots etc.) are not inventory items
      var cw = c[2] / nx, ch = c[3] / ny, cands = [];
      for (var s = 0; s < SIZES.length; s++) {
        var sx = SIZES[s][0], sy = SIZES[s][1];
        for (var yy = 0; yy <= ny - sy; yy++) for (var xx = 0; xx <= nx - sx; xx++) {
          var X0 = Math.floor(c[0] + xx * cw), Y0 = Math.floor(c[1] + yy * ch);
          var X1 = Math.floor(c[0] + (xx + sx) * cw), Y1 = Math.floor(c[1] + (yy + sy) * ch);
          var r = this.rankRect(rgb, [X0, Y0, X1 - X0, Y1 - Y0], rar);
          if (r.length > 1 && r[0][0] >= THRESHOLD && r[0][0] - r[1][0] >= MARGIN)
            cands.push({ score: r[0][0], key: r[0][1], cells: [xx, yy, sx, sy], rect: [X0, Y0, X1 - X0, Y1 - Y0] });
        }
      }
      cands.sort(function (a, b) { return b.score - a.score; });
      var used = {};
      cands.forEach(function (k) {
        var cl = [], clash = false;
        for (var a = 0; a < k.cells[2]; a++) for (var b = 0; b < k.cells[3]; b++) {
          var id = (k.cells[0] + a) + "," + (k.cells[1] + b);
          if (used[id]) clash = true; cl.push(id);
        }
        if (clash) return;
        cl.forEach(function (id) { used[id] = 1; });
        found.push({ key: k.key, score: Math.round(k.score * 100) / 100, rect: k.rect });
      });
    }
    rgb.delete();
    if (onProgress) onProgress(1);
    return found;
  };

  root.RobRunScanner = Scanner;
  if (typeof module !== "undefined") module.exports = Scanner;
})(typeof window !== "undefined" ? window : globalThis);
