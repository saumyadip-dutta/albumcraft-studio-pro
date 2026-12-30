// 10 Real Studio Designer Spread Templates (inspired by user's Bengali ceremony/wedding samples) + Smart Generator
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

  function applyCenterGutter(slots, gutterPct) {
    const g = Math.max(0.5, Number(gutterPct || 2.0));
    const halfLeft = 50 - g;
    const halfRight = 50 + g;
    return slots.map((slot) => {
      if (slot.allowCross || slot.preserveExact) return { ...slot };
      let x = slot.x;
      let w = slot.w;
      const right = x + w;
      if (x < halfRight && right > halfLeft) {
        const leftOverlap = Math.max(0, 50 - x);
        const rightOverlap = Math.max(0, right - 50);
        if (leftOverlap >= rightOverlap) w = Math.max(8, halfLeft - x);
        else { x = halfRight; w = Math.max(8, right - halfRight); }
      }
      return { ...slot, x: Number(x.toFixed(2)), w: Number(w.toFixed(2)) };
    });
  }

  function makePageGrid(count, xStart, xEnd, gap, outerY, isRight) {
    const totalW = xEnd - xStart;
    const totalH = 100 - outerY * 2;
    const out = [];
    if (count === 1) return [s(xStart, outerY, totalW, totalH, "H")];
    if (count === 2) {
      if (isRight) {
        const w = (totalW - gap) / 2;
        return [s(xStart, outerY, w, totalH, "V"), s(xStart + w + gap, outerY, w, totalH, "V")];
      }
      const h = (totalH - gap) / 2;
      return [s(xStart, outerY, totalW, h, "H"), s(xStart, outerY + h + gap, totalW, h, "H")];
    }
    if (count === 3) {
      const topH = totalH * 0.54 - gap / 2;
      const botH = totalH - topH - gap;
      const bw = (totalW - gap) / 2;
      return [
        s(xStart, outerY, totalW, topH, "H"),
        s(xStart, outerY + topH + gap, bw, botH, "H"),
        s(xStart + bw + gap, outerY + topH + gap, bw, botH, "H")
      ];
    }
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const h = (totalH - gap * (rows - 1)) / rows;
    let left = count;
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
    let leftCount = Math.max(1, Math.min(n - 1, Math.round(n / 2) + (n >= 4 ? bias : 0)));
    let rightCount = n - leftCount;
    return [
      ...makePageGrid(leftCount, leftEdge, leftMax, gap, margin * 1.8, seed % 2 === 1),
      ...makePageGrid(rightCount, rightMin, rightEdge, gap, margin * 1.8, (seed + 1) % 2 === 1)
    ];
  }

  const PRO_TEMPLATES = [
    {
      id: "pro_02_rounds",
      name: "★ 3 Round + Dissolve (5)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#2e2b24",
      slots: [
        s(0, 0, 38, 100, "H", { dissolve: 26, bw: 0, sh: 0, cross: true }),
        s(48, 0, 52, 100, "H", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(27, 18, 14, 42, "V", { shape: "round", bw: 4, bc: "#ffffff", sh: 16, cross: true }),
        s(37, 5, 13, 39, "V", { shape: "round", bw: 4, bc: "#ffffff", sh: 16, cross: true }),
        s(32, 46, 17, 50, "H", { shape: "round", bw: 4, bc: "#ffffff", sh: 18, cross: true })
      ]
    },
    {
      id: "pro_03_polaroid",
      name: "★ Diagonal + Polaroids (6)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#e6c79c",
      slots: [
        s(0, 0, 48, 72, "H", { dissolve: 22, bw: 0, sh: 0, cross: true }),
        s(17, 62, 15, 33, "H", { bw: 4, bc: "#ffffff", sh: 10 }),
        s(33, 62, 15, 33, "H", { bw: 4, bc: "#ffffff", sh: 10 }),
        s(52, 29, 17, 48, "V", { angle: -8, bw: 5, bc: "#ffffff", sh: 16, cross: true }),
        s(68, 36, 15, 50, "V", { angle: 6, bw: 5, bc: "#ffffff", sh: 16, cross: true }),
        s(82, 17, 16, 60, "V", { angle: -3, bw: 5, bc: "#ffffff", sh: 18, cross: true })
      ]
    },
    {
      id: "pro_01_cream_grid",
      name: "★ Cream Split + Hero (5)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#ede8e1",
      slots: [
        s(1, 24, 11, 60, "V", { bw: 2, bc: "#5b8e55", sh: 6 }),
        s(12, 4, 28, 60, "H", { bw: 2, bc: "#5b8e55", sh: 8 }),
        s(12, 66, 15, 32, "H", { bw: 2, bc: "#5b8e55", sh: 6 }),
        s(28, 66, 16, 32, "H", { bw: 2, bc: "#5b8e55", sh: 6 }),
        s(50, 22, 16, 64, "V", { bw: 2, bc: "#5b8e55", sh: 10, cross: true }),
        s(65, 0, 35, 100, "H", { dissolve: 16, bw: 0, sh: 0, cross: true })
      ]
    },
    {
      id: "pro_05_grid8",
      name: "★ 2x2 + Center + Tilt (8)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#9c9488",
      slots: [
        s(3.5, 6, 21.5, 42, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(25.8, 6, 21.5, 42, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(3.5, 51, 21.5, 42, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(25.8, 51, 21.5, 42, "H", { bw: 3, bc: "#ffffff", sh: 8 }),
        s(46, 0, 20, 100, "V", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(63, 11, 20, 40, "H", { angle: -3, bw: 4, bc: "#ffffff", sh: 14, cross: true }),
        s(63, 52, 20, 40, "H", { angle: 2, bw: 4, bc: "#ffffff", sh: 14, cross: true }),
        s(83, 0, 17, 100, "V", { dissolve: 16, bw: 0, sh: 0, cross: true })
      ]
    },
    {
      id: "pro_11_chocolate",
      name: "★ Dark Chocolate (8)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#241106",
      slots: [
        s(1.5, 16, 27.5, 70, "H", { bw: 0, sh: 12 }),
        s(29.5, 9, 19.5, 40, "H", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(29.5, 51, 19.5, 40, "H", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(53, 6, 22, 42, "H", { angle: -2, bw: 3, bc: "#ffffff", sh: 14 }),
        s(53, 52, 22, 42, "H", { angle: -2, bw: 3, bc: "#ffffff", sh: 14 }),
        s(82.5, 3, 15.5, 30, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(82.5, 35, 15.5, 30, "H", { bw: 2, bc: "#ffffff", sh: 8 }),
        s(82.5, 67, 15.5, 30, "H", { bw: 2, bc: "#ffffff", sh: 8 })
      ]
    },
    {
      id: "pro_21_teal",
      name: "★ Deep Teal Story (4)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#062a2d",
      slots: [
        s(0, 0, 31, 100, "H", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(28.5, 14, 18.5, 39, "H", { angle: -2, bw: 3, bc: "#ffffff", sh: 12, cross: true }),
        s(28.5, 55, 18.5, 39, "H", { angle: -1.5, bw: 3, bc: "#ffffff", sh: 12, cross: true }),
        s(60, 0, 40, 100, "H", { dissolve: 26, bw: 0, sh: 0, cross: true })
      ]
    },
    {
      id: "pro_04_splash",
      name: "★ Paint Splash + Hero (5)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#dcd8d2",
      slots: [
        s(1.5, 12, 26, 78, "V", { shape: "round", dissolve: 22, bw: 0, sh: 0 }),
        s(29, 13, 18, 38, "H", { angle: 2, bw: 4, bc: "#ffffff", sh: 12 }),
        s(29, 54, 19, 38, "H", { angle: -2, bw: 4, bc: "#ffffff", sh: 12 }),
        s(52, 8, 21, 86, "V", { bw: 0, sh: 12 }),
        s(73, 0, 27, 100, "V", { dissolve: 18, bw: 0, sh: 0, cross: true })
      ]
    },
    {
      id: "pro_07_memory",
      name: "★ Memory Collage (6)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#dde3de",
      slots: [
        s(0, 0, 22, 100, "V", { bw: 0, sh: 0 }),
        s(22, 12, 25, 42, "H", { bw: 3, bc: "#ffffff", sh: 6 }),
        s(20, 56, 14, 36, "H", { bw: 3, bc: "#ffffff", sh: 6 }),
        s(35, 56, 12, 36, "V", { bw: 3, bc: "#ffffff", sh: 6 }),
        s(62, 28, 12, 50, "V", { bw: 3, bc: "#ffffff", sh: 10 }),
        s(74, 4, 21, 92, "V", { bw: 4, bc: "#ffffff", sh: 12 })
      ]
    },
    {
      id: "pro_03_action",
      name: "★ Action Tilted + Tall (5)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#b8c7c4",
      slots: [
        s(1.5, 6, 21, 88, "V", { angle: 2, bw: 4, bc: "#ffffff", sh: 12 }),
        s(23, 0, 28, 100, "V", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(52, 6, 24, 41, "H", { dissolve: 12, bw: 0, sh: 8 }),
        s(52, 51, 24, 43, "H", { dissolve: 12, bw: 0, sh: 8 }),
        s(77.5, 5, 20.5, 90, "V", { bw: 3, bc: "#ffffff", sh: 12 })
      ]
    },
    {
      id: "pro_05_royal",
      name: "★ Dual Hero + 3 Tilt (5)",
      isProSample: true,
      preserveExact: true,
      bgColor: "#c8ccc7",
      slots: [
        s(0, 0, 48, 76, "H", { dissolve: 22, bw: 0, sh: 0, cross: true }),
        s(49, 0, 27, 68, "H", { dissolve: 24, bw: 0, sh: 0, cross: true }),
        s(28, 56, 20, 40, "H", { angle: -3, bw: 3, bc: "#4a5d4e", sh: 12 }),
        s(53, 55, 20, 39, "H", { angle: 2, bw: 3, bc: "#4a5d4e", sh: 12 }),
        s(74, 44, 24, 46, "H", { angle: -2, bw: 3, bc: "#4a5d4e", sh: 12 })
      ]
    },
    {
      id: "cover_royal",
      name: "Cover Page (Royal)",
      isCover: true,
      slots: [s(2.5, 4.5, 45, 91, "H", { bw: 3 }), s(52.5, 4.5, 45, 91, "H", { bw: 3 })]
    }
  ];

  window.ALBUM_TEMPLATES = PRO_TEMPLATES;
  window.LayoutEngine = { generateSmartLayout, applyCenterGutter };
})();
