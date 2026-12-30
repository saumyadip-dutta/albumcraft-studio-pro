// Smart Variable Auto-Sync & Pro Bengali Album Builder
(function () {
  function distributeVariableCounts(totalPhotos, targetSheets) {
    const sheets = Math.max(1, Math.round(targetSheets));
    const total = Math.max(0, Math.round(totalPhotos));
    if (total === 0) return Array(sheets).fill(5);
    const avg = total / sheets;
    const pattern = [5, 6, 4, 8, 5, 6, 8, 4, 5, 2];
    const counts = [];
    let sum = 0;
    for (let i = 0; i < sheets; i++) {
      const wave = pattern[i % pattern.length] - 5.3;
      let c = Math.round(avg + wave * Math.min(1, avg / 4.5));
      c = Math.max(2, Math.min(10, c));
      counts.push(c);
      sum += c;
    }
    let guard = 0;
    while (sum !== total && guard < 2000) {
      guard++;
      const idx = guard % sheets;
      if (sum < total && counts[idx] < 12) { counts[idx]++; sum++; }
      else if (sum > total && counts[idx] > 1) { counts[idx]--; sum--; }
    }
    return counts;
  }

  function fillSpreadWithPhotos(spread, slots, photos) {
    const unusedH = photos.filter((p) => !p.used && p.orientation === "H");
    const unusedV = photos.filter((p) => !p.used && p.orientation === "V");
    const fallback = () => photos.filter((p) => !p.used);

    spread.customSlots = slots.map((s) => ({ ...s }));
    spread.slotState = slots.map((slot) => {
      let chosen = null;
      if (slot.orientation === "H" && unusedH.length) chosen = unusedH.shift();
      else if (slot.orientation === "V" && unusedV.length) chosen = unusedV.shift();
      else {
        const fb = fallback();
        if (fb.length) {
          chosen = fb[0];
          const hi = unusedH.indexOf(chosen); if (hi >= 0) unusedH.splice(hi, 1);
          const vi = unusedV.indexOf(chosen); if (vi >= 0) unusedV.splice(vi, 1);
        }
      }
      if (chosen) chosen.used = true;
      return {
        photoId: chosen ? chosen.id : null,
        fit: "cover",
        shape: slot.shape || "rect",
        dissolve: slot.dissolve || 0,
        frameAngle: slot.frameAngle || 0,
        zoom: 1,
        panX: 0,
        panY: 0,
        rotate: 0,
        flipX: false,
        opacity: 1,
        radius: slot.radius !== undefined ? slot.radius : 0,
        borderWidth: slot.borderWidth !== undefined ? slot.borderWidth : 3,
        borderColor: slot.borderColor || "#ffffff",
        shadow: slot.shadow !== undefined ? slot.shadow : 10,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        sepia: 0,
        blend: "normal"
      };
    });
    return spread;
  }

  function autoBuildFullAlbum(photos, targetSheets, opts, allTemplates) {
    photos.forEach((p) => { p.used = false; });
    const distribution = distributeVariableCounts(photos.length, targetSheets);
    const proPool = (allTemplates || []).filter((t) => t.isCustomPsd || t.isProSample);
    const spreads = [];

    // Cover Page
    const coverTpl = (allTemplates || []).find((t) => t.id === "cover_royal") || proPool[0];
    const cover = {
      id: "sp_cover",
      name: "Cover Page",
      templateId: coverTpl ? coverTpl.name : "Cover Page",
      isCover: true,
      bgColor: "#141115",
      lightLeak: "warm-gold",
      lightLeakOpacity: 0.22,
      brushStyle: "none",
      brushOpacity: 0.2,
      vignette: 0.28,
      coverTitle: opts.albumTitle || "ROYAL ALBUM",
      coverSubtitle: opts.albumSubtitle || "MEMORIES FOREVER",
      customSlots: [],
      slotState: []
    };
    fillSpreadWithPhotos(cover, coverTpl ? coverTpl.slots : window.LayoutEngine.generateSmartLayout(2, opts.gutterPct, opts.gapPct, 2.5, 0), photos);
    spreads.push(cover);

    // Sheets using real Pro Sample / PSD templates with variable counts
    distribution.forEach((cnt, idx) => {
      const tpl = proPool.length ? proPool[idx % proPool.length] : null;
      const slots = tpl
        ? (tpl.preserveExact ? tpl.slots : window.LayoutEngine.applyCenterGutter(tpl.slots, opts.gutterPct))
        : window.LayoutEngine.generateSmartLayout(cnt, opts.gutterPct, opts.gapPct, 2.4, idx + 1);
      const sp = {
        id: "sp_" + (idx + 1) + "_" + Date.now(),
        name: `Sheet ${String(idx + 1).padStart(2, "0")}`,
        templateId: tpl ? tpl.name : `Auto ${slots.length} Photos`,
        bgColor: (tpl && tpl.bgColor) || "#181c24",
        bgImage: (tpl && tpl.bgImage) || null,
        lightLeak: idx % 4 === 0 ? "warm-gold" : "none",
        lightLeakOpacity: 0.16,
        brushStyle: "none",
        brushOpacity: 0.18,
        vignette: 0.12,
        coverTitle: "",
        coverSubtitle: "",
        customSlots: [],
        slotState: []
      };
      fillSpreadWithPhotos(sp, slots, photos);
      spreads.push(sp);
    });
    return { spreads, distribution };
  }

  window.AutoSyncEngine = { distributeVariableCounts, fillSpreadWithPhotos, autoBuildFullAlbum };
})();
