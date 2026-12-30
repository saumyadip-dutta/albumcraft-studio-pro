// Real Designer Templates + Signature Deduplication + Smart Generator
(function () {
  const s = (x, y, w, h, orientation = "H", opts = {}) => ({
    x, y, w, h, orientation,
    shape: opts.shape || "rect",
    dissolve: opts.dissolve || 0,
    frameAngle: opts.angle || 0,
    borderWidth: opts.bw !== undefined ? opts.bw : 3,
    borderColor: opts.bc || "#ffffff",
    radius: opts.r !== undefined ? opts.r : 0,
    shadow: opts.sh !== undefined ? opts.sh : 12,
    allowCross: !!opts.cross
  });

  function templateSignature(slots) {
    return (slots || [])
      .map((x) => `${Math.round(x.x / 3)}_${Math.round(x.y / 5)}_${Math.round(x.w / 3)}_${Math.round(x.h / 5)}_${x.shape || "rect"}`)
      .sort()
      .join("|");
  }

  function applyCenterGutter(slots, gutterPct) {
    const g = Math.max(0.5, Number(gutterPct || 2.0));
    const halfLeft = 50 - g, halfRight = 50 + g;
    return slots.map((slot) => {
      if (slot.allowCross || slot.preserveExact) return { ...slot };
      let x = slot.x, w = slot.w, right = x + w;
      if (x < halfRight && right > halfLeft) {
        if (50 - x >= right - 50) w = Math.max(8, halfLeft - x);
        else { x = halfRight; w = Math.max(8, right - halfRight); }
      }
      return { ...slot, x: Number(x.toFixed(2)), w: Number(w.toFixed(2)) };
    });
  }

  function makePageGrid(count, xStart, xEnd, gap, outerY, variant) {
    const totalW = xEnd - xStart, totalH = 100 - outerY * 2;
    if (count <= 0) return [];
    if (count === 1) return [s(xStart, outerY, totalW, totalH, "H")];
    if (count === 2) {
      if (variant % 2 === 1) {
        const w = (totalW - gap) / 2;
        return [s(xStart, outerY, w, totalH, "V"), s(xStart + w + gap, outerY, w, totalH, "V")];
      }
      const h = (totalH - gap) / 2;
      return [s(xStart, outerY, totalW, h, "H"), s(xStart, outerY + h + gap, totalW, h, "H")];
    }
    if (count === 3) {
      const topH = totalH * 0.54 - gap / 2, botH = totalH - topH - gap, bw = (totalW - gap) / 2;
      if (variant % 2 === 1) {
        return [
          s(xStart, outerY, bw, botH, "H"), s(xStart + bw + gap, outerY, bw, botH, "H"),
          s(xStart, outerY + botH + gap, totalW, topH, "H")
        ];
      }
      return [
        s(xStart, outerY, totalW, topH, "H"),
        s(xStart, outerY + topH + gap, bw, botH, "H"),
        s(xStart + bw + gap, outerY + topH + gap, bw, botH, "H")
      ];
    }
    const cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / cols);
    const h = (totalH - gap * (rows - 1)) / rows;
    const out = []; let left = count;
    for (let r = 0; r < rows; r++) {
      const inRow = r === rows - 1 ? left : Math.min(cols, left);
      const w = (totalW - gap * (inRow - 1)) / inRow;
      for (let c = 0; c < inRow; c++) {
        out.push(s(xStart + c * (w + gap), outerY + r * (h + gap), w, h, w >= h ? "H" : "V"));
      }
      left -= inRow;
    }
    return out;
  }

  function generateSmartLayout(count, gutterPct = 2.0, gap = 1.6, margin = 2.4, seed = 0) {
    const n = Math.max(1, Math.min(12, Math.round(count)));
    const leftEdge = margin, leftMax = 50 - gutterPct, rightMin = 50 + gutterPct, rightEdge = 100 - margin;
    if (n === 1) return [s(leftEdge, margin * 2, leftMax - leftEdge, 100 - margin * 4, "H")];
    const bias = seed % 3 === 1 ? 1 : (seed % 3 === 2 ? -1 : 0);
    const leftCount = Math.max(1, Math.min(n - 1, Math.round(n / 2) + (n >= 4 ? bias : 0)));
    const rightCount = n - leftCount;
    return [
      ...makePageGrid(leftCount, leftEdge, leftMax, gap, margin * 1.8, seed),
      ...makePageGrid(rightCount, rightMin, rightEdge, gap, margin * 1.8, seed + 1)
    ];
  }

  // Generate 12 distinct visual layout variations for ANY photo count (for "More Designs" modal!)
  function generateVariations(count, gutterPct = 2.2) {
    const variations = [];
    const shapes = ["rect", "rect", "round", "oval", "arch", "rect"];
    const angles = [0, -3, 2, -6, 4, 0];
    for (let i = 0; i < 12; i++) {
      let slots = generateSmartLayout(count, gutterPct, i % 3 === 0 ? 1.2 : 1.8, 2.2, i * 2 + 1);
      if (i === 2 && count >= 3) {
        slots = slots.map((sl, k) => k === Math.floor(count / 2) ? { ...sl, shape: "round", borderWidth: 4 } : sl);
      } else if (i === 4 && count >= 2) {
        slots = slots.map((sl, k) => ({ ...sl, frameAngle: angles[(k + i) % angles.length], borderWidth: 4 }));
      } else if (i === 6) {
        slots = slots.map((sl, k) => ({ ...sl, dissolve: k === 0 || k === count - 1 ? 22 : 0, borderWidth: k === 0 ? 0 : 3 }));
      } else if (i === 8) {
        slots = slots.map((sl) => ({ ...sl, shape: "arch", borderWidth: 3 }));
      } else if (i === 10) {
        slots = slots.map((sl, k) => ({ ...sl, shape: shapes[k % shapes.length], radius: 12 }));
      }
      variations.push({
        id: "var_" + i,
        name: i === 2 ? "Center Round Style" : i === 4 ? "Tilted Polaroid" : i === 6 ? "Soft Dissolve Hero" : i === 8 ? "Wedding Arch" : `Design Variation #${i + 1}`,
        slots
      });
    }
    return variations;
  }

  const BUILTIN_TEMPLATES = {
    sheets: [
      { id: "pro_02_rounds", name: "3 Round + Dissolve (5)", category: "sheets", preserveExact: true, bgColor: "#2e2b24", slots: [
        s(0, 0, 38, 100, "H", { dissolve: 26, bw: 0, sh: 0, cross: true }),
        s(48, 0, 52, 100, "H", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(27, 18, 14, 42, "V", { shape: "round", bw: 4, sh: 16, cross: true }),
        s(37, 5, 13, 39, "V", { shape: "round", bw: 4, sh: 16, cross: true }),
        s(32, 46, 17, 50, "H", { shape: "round", bw: 4, sh: 18, cross: true })
      ]},
      { id: "pro_03_polaroid", name: "Diagonal + Polaroids (6)", category: "sheets", preserveExact: true, bgColor: "#e6c79c", slots: [
        s(0, 0, 48, 72, "H", { dissolve: 22, bw: 0, sh: 0, cross: true }),
        s(17, 62, 15, 33, "H", { bw: 4, sh: 10 }),
        s(33, 62, 15, 33, "H", { bw: 4, sh: 10 }),
        s(52, 29, 17, 48, "V", { angle: -8, bw: 5, sh: 16, cross: true }),
        s(68, 36, 15, 50, "V", { angle: 6, bw: 5, sh: 16, cross: true }),
        s(82, 17, 16, 60, "V", { angle: -3, bw: 5, sh: 18, cross: true })
      ]},
      { id: "pro_01_cream", name: "Cream Split + Hero (6)", category: "sheets", preserveExact: true, bgColor: "#ede8e1", slots: [
        s(1, 24, 11, 60, "V", { bw: 2, bc: "#5b8e55" }),
        s(12, 4, 28, 60, "H", { bw: 2, bc: "#5b8e55" }),
        s(12, 66, 15, 32, "H", { bw: 2, bc: "#5b8e55" }),
        s(28, 66, 16, 32, "H", { bw: 2, bc: "#5b8e55" }),
        s(50, 22, 16, 64, "V", { bw: 2, bc: "#5b8e55", cross: true }),
        s(65, 0, 35, 100, "H", { dissolve: 16, bw: 0, cross: true })
      ]},
      { id: "pro_05_grid8", name: "2x2 + Center + Tilt (8)", category: "sheets", preserveExact: true, bgColor: "#9c9488", slots: [
        s(3.5, 6, 21.5, 42, "H", { bw: 3 }), s(25.8, 6, 21.5, 42, "H", { bw: 3 }),
        s(3.5, 51, 21.5, 42, "H", { bw: 3 }), s(25.8, 51, 21.5, 42, "H", { bw: 3 }),
        s(46, 0, 20, 100, "V", { dissolve: 24, bw: 0, cross: true }),
        s(63, 11, 20, 40, "H", { angle: -3, bw: 4, cross: true }),
        s(63, 52, 20, 40, "H", { angle: 2, bw: 4, cross: true }),
        s(83, 0, 17, 100, "V", { dissolve: 16, bw: 0, cross: true })
      ]},
      { id: "pro_11_choc", name: "Dark Chocolate (8)", category: "sheets", preserveExact: true, bgColor: "#241106", slots: [
        s(1.5, 16, 27.5, 70, "H", { bw: 0 }), s(29.5, 9, 19.5, 40, "H", { bw: 3 }),
        s(29.5, 51, 19.5, 40, "H", { bw: 3 }), s(53, 6, 22, 42, "H", { angle: -2, bw: 3 }),
        s(53, 52, 22, 42, "H", { angle: -2, bw: 3 }), s(82.5, 3, 15.5, 30, "H", { bw: 2 }),
        s(82.5, 35, 15.5, 30, "H", { bw: 2 }), s(82.5, 67, 15.5, 30, "H", { bw: 2 })
      ]},
      { id: "pro_21_teal", name: "Deep Teal Story (4)", category: "sheets", preserveExact: true, bgColor: "#062a2d", slots: [
        s(0, 0, 31, 100, "H", { dissolve: 24, bw: 0, cross: true }),
        s(28.5, 14, 18.5, 39, "H", { angle: -2, bw: 3, cross: true }),
        s(28.5, 55, 18.5, 39, "H", { angle: -1.5, bw: 3, cross: true }),
        s(60, 0, 40, 100, "H", { dissolve: 26, bw: 0, cross: true })
      ]},
      { id: "pro_04_splash", name: "Paint Splash + Hero (5)", category: "sheets", preserveExact: true, bgColor: "#dcd8d2", slots: [
        s(1.5, 12, 26, 78, "V", { shape: "round", dissolve: 22, bw: 0 }),
        s(29, 13, 18, 38, "H", { angle: 2, bw: 4 }), s(29, 54, 19, 38, "H", { angle: -2, bw: 4 }),
        s(52, 8, 21, 86, "V", { bw: 0 }), s(73, 0, 27, 100, "V", { dissolve: 18, bw: 0, cross: true })
      ]},
      { id: "pro_07_memory", name: "Memory Collage (6)", category: "sheets", preserveExact: true, bgColor: "#dde3de", slots: [
        s(0, 0, 22, 100, "V", { bw: 0 }), s(22, 12, 25, 42, "H", { bw: 3 }),
        s(20, 56, 14, 36, "H", { bw: 3 }), s(35, 56, 12, 36, "V", { bw: 3 }),
        s(62, 28, 12, 50, "V", { bw: 3 }), s(74, 4, 21, 92, "V", { bw: 4 })
      ]},
      { id: "pro_03_action", name: "Action Tilted + Tall (5)", category: "sheets", preserveExact: true, bgColor: "#b8c7c4", slots: [
        s(1.5, 6, 21, 88, "V", { angle: 2, bw: 4 }), s(23, 0, 28, 100, "V", { dissolve: 24, bw: 0, cross: true }),
        s(52, 6, 24, 41, "H", { dissolve: 12, bw: 0 }), s(52, 51, 24, 43, "H", { dissolve: 12, bw: 0 }),
        s(77.5, 5, 20.5, 90, "V", { bw: 3 })
      ]},
      { id: "pro_05_royal", name: "Dual Hero + 3 Tilt (5)", category: "sheets", preserveExact: true, bgColor: "#c8ccc7", slots: [
        s(0, 0, 48, 76, "H", { dissolve: 22, bw: 0, cross: true }),
        s(49, 0, 27, 68, "H", { dissolve: 24, bw: 0, cross: true }),
        s(28, 56, 20, 40, "H", { angle: -3, bw: 3, bc: "#4a5d4e" }),
        s(53, 55, 20, 39, "H", { angle: 2, bw: 3, bc: "#4a5d4e" }),
        s(74, 44, 24, 46, "H", { angle: -2, bw: 3, bc: "#4a5d4e" })
      ]}
,

      // --- Batch 2: 10 Real Bengali Wedding / Reception Studio Templates ---
      { id: "bw_9fe2_redbrush", name: "★ Red Brush + 2 Tilt (8)", category: "sheets", preserveExact: true, bgColor: "#efe7da", slots: [
        s(0, 0, 27, 56, "V", { dissolve: 24, bw: 0, cross: true }),
        s(26.5, 11, 21, 41, "H", { angle: -3, bw: 4, bc: "#ffffff", sh: 14, cross: true }),
        s(51.5, 7, 22, 47, "H", { angle: 2.5, bw: 4, bc: "#ffffff", sh: 14, cross: true }),
        s(73, 0, 27, 54, "H", { dissolve: 22, bw: 0, cross: true }),
        s(4, 55, 20.5, 41, "H", { bw: 4, bc: "#ffffff", sh: 10 }),
        s(25.5, 55, 20, 41, "H", { bw: 4, bc: "#ffffff", sh: 10 }),
        s(54.5, 55, 20.5, 40, "H", { bw: 4, bc: "#ffffff", sh: 10 }),
        s(76, 55, 20.5, 40, "H", { bw: 4, bc: "#ffffff", sh: 10 })
      ]},
      { id: "bw_9d48_sweet", name: "★ Taupe Curve + Grid (8)", category: "sheets", preserveExact: true, bgColor: "#a8988a", slots: [
        s(1.5, 5, 29, 68, "H", { shape: "round", bw: 0, sh: 10 }),
        s(28.5, 16, 18, 36, "H", { bw: 0, sh: 8 }),
        s(32, 60, 15, 32, "H", { bw: 0, sh: 8 }),
        s(50.8, 10, 16, 79, "V", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(67, 10, 15.5, 39, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(83, 10, 15.5, 39, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(67, 50, 15.5, 39, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(83, 50, 15.5, 39, "H", { bw: 3, bc: "#ffffff", sh: 8 })
      ]},
      { id: "bw_8261_gold", name: "★ Gold Love + Oval (8)", category: "sheets", preserveExact: true, bgColor: "#c8a36a", slots: [
        s(1.5, 4, 16, 30, "H", { bw: 2, bc: "#ffffff", sh: 6 }),
        s(1.5, 35, 16, 30, "H", { bw: 2, bc: "#ffffff", sh: 6 }),
        s(1.5, 66, 16, 30, "H", { bw: 2, bc: "#ffffff", sh: 6 }),
        s(17.5, 0, 32, 64, "H", { dissolve: 24, bw: 0, cross: true }),
        s(34.5, 53, 14, 42, "V", { shape: "round", bw: 3, bc: "#ffffff", sh: 14, cross: true }),
        s(51.5, 12, 18.2, 37, "H", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(51.5, 51, 18.2, 37, "H", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(71.5, 18, 28, 64, "H", { shape: "oval", bw: 4, bc: "#e9d4ad", sh: 14, cross: true })
      ]},
      { id: "bw_024_sindoor", name: "★ Royal Sindoor Red (4)", category: "sheets", preserveExact: true, bgColor: "#3a160c", slots: [
        s(3.5, 12, 28, 84, "V", { shape: "round", bw: 6, bc: "#9e0b0f", sh: 18, cross: true }),
        s(29, 2, 14.5, 43, "V", { shape: "round", bw: 3, bc: "#9e0b0f", sh: 14, cross: true }),
        s(31.5, 44, 18, 53, "V", { shape: "round", bw: 4, bc: "#9e0b0f", sh: 16, cross: true }),
        s(49, 0, 51, 100, "H", { dissolve: 26, bw: 0, cross: true })
      ]},
      { id: "bw_cdd9_rose", name: "★ Rosewood Grid (7)", category: "sheets", preserveExact: true, bgColor: "#a88f84", slots: [
        s(0, 0, 29, 100, "V", { dissolve: 20, bw: 0, cross: true }),
        s(28, 0, 22, 100, "V", { dissolve: 22, bw: 0, cross: true }),
        s(51.5, 10, 23.5, 46, "H", { bw: 3, bc: "#ffffff", r: 10, sh: 10 }),
        s(75.5, 10, 23.5, 46, "H", { bw: 3, bc: "#ffffff", r: 10, sh: 10 }),
        s(51.5, 57.5, 15.8, 33, "H", { bw: 3, bc: "#ffffff", r: 8, sh: 8 }),
        s(67.6, 57.5, 15.8, 33, "H", { bw: 3, bc: "#ffffff", r: 8, sh: 8 }),
        s(83.7, 57.5, 15.4, 33, "H", { bw: 3, bc: "#ffffff", r: 8, sh: 8 })
      ]},
      { id: "bw_004_olive", name: "★ Olive Torn Polaroid (8)", category: "sheets", preserveExact: true, bgColor: "#4a4326", slots: [
        s(0, 0, 27, 50, "H", { dissolve: 16, bw: 0 }),
        s(2, 50, 25, 45, "H", { bw: 3, bc: "#d4af73", sh: 10 }),
        s(28.5, 9, 18.5, 39, "H", { angle: -1.5, bw: 4, bc: "#ffffff", sh: 14 }),
        s(28.5, 51, 18.5, 40, "H", { angle: 1.5, bw: 4, bc: "#ffffff", sh: 14 }),
        s(52.5, 7, 22.5, 44, "H", { angle: -3, bw: 5, bc: "#ffffff", sh: 16 }),
        s(75.2, 6.5, 22.5, 44, "H", { angle: 2, bw: 5, bc: "#ffffff", sh: 16 }),
        s(52.5, 52.5, 22.5, 43, "H", { angle: -2, bw: 5, bc: "#ffffff", sh: 16 }),
        s(75.2, 52.5, 22.5, 43, "H", { angle: 2, bw: 5, bc: "#ffffff", sh: 16 })
      ]},
      { id: "bw_6c58_gold9", name: "★ Champagne 3 Circles (9)", category: "sheets", preserveExact: true, bgColor: "#d9c6aa", slots: [
        s(2, 5, 21.8, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 }),
        s(2, 51, 21.8, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 }),
        s(25, 2, 21, 63, "V", { shape: "round", bw: 3, bc: "#8c6228", sh: 12 }),
        s(23.5, 56, 12.5, 38, "V", { shape: "round", bw: 3, bc: "#8c6228", sh: 12 }),
        s(35.5, 49, 15.5, 48, "V", { shape: "round", bw: 3, bc: "#8c6228", sh: 14, cross: true }),
        s(53.5, 5, 21.5, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 }),
        s(75.5, 5, 21.5, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 }),
        s(53.5, 51, 21.5, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 }),
        s(75.5, 51, 21.5, 44, "H", { bw: 2, bc: "#8c6228", sh: 6 })
      ]},
      { id: "bw_010_linen8", name: "★ Linen Rounded 8", category: "sheets", preserveExact: true, bgColor: "#b8baac", slots: [
        s(2, 5, 23.5, 43, "H", { angle: -1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(26.5, 4, 23, 44, "H", { angle: 1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(52.5, 6, 22, 42, "H", { angle: -1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(75.5, 4.5, 22.5, 44, "H", { angle: 1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(2, 50, 23.5, 43, "H", { angle: 1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(26.5, 50, 23, 45, "H", { angle: -1, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(52.5, 50, 22, 43, "H", { angle: 1.5, bw: 3, bc: "#ffffff", r: 16, sh: 10 }),
        s(75.5, 51, 22.5, 45, "H", { angle: -1, bw: 3, bc: "#ffffff", r: 16, sh: 10 })
      ]},
      { id: "bw_012_damask", name: "★ Damask Reception (8)", category: "sheets", preserveExact: true, bgColor: "#aba99f", slots: [
        s(6, 5, 13, 54, "V", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(2, 60, 17.5, 37, "H", { bw: 2, bc: "#ffffff", sh: 6 }),
        s(19.5, 0, 29, 98, "V", { shape: "oval", dissolve: 16, bw: 0, cross: true }),
        s(20, 64, 15.5, 33, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(53.5, 9, 19.5, 36, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(53.5, 47, 19.5, 36, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(77.5, 16, 19.5, 36, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(77.5, 54, 19.5, 36, "H", { bw: 2, bc: "#ffffff", sh: 8 })
      ]},
      { id: "bw_014_bronze", name: "★ Bronze Bridal (7)", category: "sheets", preserveExact: true, bgColor: "#6f533c", slots: [
        s(0, 0, 21, 100, "V", { dissolve: 18, bw: 0, cross: true }),
        s(21, 0, 31, 61, "H", { dissolve: 14, bw: 0, cross: true }),
        s(52, 0, 48, 60, "H", { dissolve: 14, bw: 0, cross: true }),
        s(20.5, 62, 15, 35, "H", { angle: -1.5, bw: 3, bc: "#e6caa0", sh: 10 }),
        s(35.5, 61, 15, 36, "H", { angle: 1.5, bw: 3, bc: "#e6caa0", sh: 10 }),
        s(51.5, 63, 14.5, 31, "H", { bw: 2, bc: "#e6caa0", sh: 8 }),
        s(65.5, 60, 19.5, 36, "H", { bw: 2, bc: "#e6caa0", sh: 10 }),
        s(84.5, 63, 14, 31, "H", { bw: 2, bc: "#e6caa0", sh: 8 })
      ]},
    ],
    firstPage: [
      { id: "fp_12x36_dual", name: "First Page (12×18 + 12×18)", category: "firstPage", preserveExact: true, bgColor: "#1a171c", slots: [
        s(2, 5, 45, 90, "H", { bw: 3 }), s(53, 5, 45, 90, "H", { bw: 3 })
      ]},
      { id: "fp_12x36_hero", name: "First Page Hero + 2", category: "firstPage", preserveExact: true, bgColor: "#ede8e1", slots: [
        s(2, 5, 45, 90, "H", { dissolve: 12, bw: 0 }),
        s(53, 5, 45, 43, "H", { bw: 3 }), s(53, 52, 45, 43, "H", { bw: 3 })
      ]}
    ],
    cover: [
      { id: "cov_royal", name: "Royal Cover (36×12)", category: "cover", preserveExact: true, bgColor: "#120f14", slots: [
        s(2, 4, 45.5, 92, "H", { bw: 3, bc: "#f0b429" }),
        s(52.5, 4, 45.5, 92, "H", { bw: 3, bc: "#f0b429" })
      ]}
    ]
  };

  window.ALBUM_TEMPLATES = BUILTIN_TEMPLATES;
  window.LayoutEngine = { generateSmartLayout, generateVariations, applyCenterGutter, templateSignature };
})();
