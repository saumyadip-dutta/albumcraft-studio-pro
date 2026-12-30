// In-Browser JPG Sample -> Auto-Template Analyzer (no server/API required)
// Extracts dominant background color + detects high-contrast photo frame boxes automatically.
(function () {
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  }

  function colorDist(a, b) {
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  }

  function sampleBgColor(data, w, h) {
    const samples = [];
    const stepX = Math.max(1, Math.floor(w / 24));
    const stepY = Math.max(1, Math.floor(h / 12));
    for (let x = 0; x < w; x += stepX) {
      for (const y of [2, h - 3]) {
        const i = (y * w + x) * 4;
        samples.push([data[i], data[i + 1], data[i + 2]]);
      }
    }
    for (let y = 0; y < h; y += stepY) {
      for (const x of [2, w - 3]) {
        const i = (y * w + x) * 4;
        samples.push([data[i], data[i + 1], data[i + 2]]);
      }
    }
    // Median-like cluster around most common sample
    let best = samples[0], bestCount = 0;
    for (const s of samples) {
      let c = 0;
      for (const t of samples) if (colorDist(s, t) < 60) c++;
      if (c > bestCount) { bestCount = c; best = s; }
    }
    return best;
  }

  function detectFramesFromCanvas(ctx, w, h, bg) {
    const imgData = ctx.getImageData(0, 0, w, h).data;
    const cols = 60;
    const rows = 20;
    const cw = w / cols;
    const ch = h / rows;

    // Mark grid cells that clearly differ from the detected background color
    const active = Array.from({ length: rows }, () => Array(cols).fill(false));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let diffSum = 0, cnt = 0;
        const x0 = Math.floor(c * cw), y0 = Math.floor(r * ch);
        for (let dy = 0; dy < ch; dy += 2) {
          for (let dx = 0; dx < cw; dx += 2) {
            const x = Math.min(w - 1, x0 + Math.floor(dx));
            const y = Math.min(h - 1, y0 + Math.floor(dy));
            const i = (y * w + x) * 4;
            diffSum += colorDist([imgData[i], imgData[i + 1], imgData[i + 2]], bg);
            cnt++;
          }
        }
        active[r][c] = (diffSum / Math.max(1, cnt)) > 62;
      }
    }

    // Connected components (4-neighborhood) to locate distinct photo boxes
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    const boxes = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!active[r][c] || visited[r][c]) continue;
        const queue = [[r, c]];
        visited[r][c] = true;
        let minR = r, maxR = r, minC = c, maxC = c, area = 0;
        while (queue.length) {
          const [cr, cc] = queue.shift();
          area++;
          if (cr < minR) minR = cr;
          if (cr > maxR) maxR = cr;
          if (cc < minC) minC = cc;
          if (cc > maxC) maxC = cc;
          for (const [nr, nc] of [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]]) {
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && active[nr][nc] && !visited[nr][nc]) {
              visited[nr][nc] = true;
              queue.push([nr, nc]);
            }
          }
        }
        const bw = ((maxC - minC + 1) / cols) * 100;
        const bh = ((maxR - minR + 1) / rows) * 100;
        const bx = (minC / cols) * 100;
        const by = (minR / rows) * 100;
        // Filter out tiny specks or one single full-spread blob
        if (area >= 12 && bw >= 9 && bh >= 18 && bw <= 88) {
          boxes.push({
            x: Number(bx.toFixed(1)),
            y: Number(by.toFixed(1)),
            w: Number(bw.toFixed(1)),
            h: Number(bh.toFixed(1)),
            orientation: bw * 3 >= bh ? "H" : "V",
            shape: "rect",
            dissolve: 0,
            frameAngle: 0,
            borderWidth: 3,
            borderColor: "#ffffff",
            shadow: 10
          });
        }
      }
    }
    return boxes.sort((a, b) => a.x - b.x || a.y - b.y).slice(0, 10);
  }

  async function analyzeJpgToTemplate(file, fallbackGutter = 2.2) {
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = dataUrl;
    });

    const cw = 360, ch = 120;
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, cw, ch);
    const pixels = ctx.getImageData(0, 0, cw, ch).data;
    const bgRgb = sampleBgColor(pixels, cw, ch);
    const bgColor = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);

    let slots = detectFramesFromCanvas(ctx, cw, ch, bgRgb);
    let mode = "auto-detected";
    if (slots.length < 2) {
      // Fallback for heavily dissolved/full-bleed sheets: balanced studio layout using extracted bgColor
      slots = window.LayoutEngine.generateSmartLayout(5, fallbackGutter, 1.5, 2.4, Math.floor(Math.random() * 10));
      mode = "smart-layout";
    }

    return {
      id: "jpg_ai_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name: "JPG: " + file.name.replace(/\.[^.]+$/, ""),
      isCustomPsd: true,
      isJpgSample: true,
      preserveExact: true,
      detectMode: mode,
      bgColor,
      slots
    };
  }

  window.JpgTemplateAI = { analyzeJpgToTemplate };
})();
