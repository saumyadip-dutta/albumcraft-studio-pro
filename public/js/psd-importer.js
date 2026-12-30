// Smart PSD Importer v4: supports 3 buckets (sheets / firstPage / cover), deduplicates layers & returns signature
(function () {
  function detectShape(name) {
    const n = String(name || "").toLowerCase();
    if (n.includes("round") || n.includes("circle") || n.includes("gol") || n.includes("ellipse")) return "round";
    if (n.includes("oval")) return "oval";
    if (n.includes("arch")) return "arch";
    if (n.includes("diamond")) return "diamond";
    return "rect";
  }

  function iou(a, b) {
    const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    const union = a.w * a.h + b.w * b.h - inter;
    return union > 0 ? inter / union : 0;
  }

  function extractLayers(layers, docW, docH, out) {
    if (!Array.isArray(layers)) return;
    for (const layer of layers) {
      if (layer.children && layer.children.length) { extractLayers(layer.children, docW, docH, out); continue; }
      if (layer.hidden || layer.text || layer.adjustment) continue;
      const left = Math.max(0, layer.left ?? 0), top = Math.max(0, layer.top ?? 0);
      const right = Math.min(docW, layer.right ?? 0), bottom = Math.min(docH, layer.bottom ?? 0);
      const w = right - left, h = bottom - top;
      const areaRatio = (w * h) / (docW * docH);
      if (w <= docW * 0.04 || h <= docH * 0.08 || areaRatio > 0.85 || areaRatio < 0.018) continue;
      const cand = {
        name: layer.name || "Frame",
        x: Number(((left / docW) * 100).toFixed(2)),
        y: Number(((top / docH) * 100).toFixed(2)),
        w: Number(((w / docW) * 100).toFixed(2)),
        h: Number(((h / docH) * 100).toFixed(2)),
        orientation: w >= h ? "H" : "V",
        shape: detectShape(layer.name),
        dissolve: /dissolve|feather|fade|soft|blend|blur/i.test(layer.name || "") ? 24 : 0,
        frameAngle: 0,
        borderWidth: 3,
        borderColor: "#ffffff",
        shadow: 12,
        allowCross: true
      };
      if (!out.some((e) => iou(e, cand) > 0.65)) out.push(cand);
    }
  }

  async function importPsdFile(file, category) {
    if (!window.agPsd || !window.agPsd.readPsd) {
      throw new Error("PSD reader library load hoy ni. Internet connection check koro.");
    }
    const buf = await file.arrayBuffer();
    const psd = window.agPsd.readPsd(buf, { skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true });
    const docW = psd.width || 10800, docH = psd.height || 3600;
    const raw = [];
    extractLayers(psd.children || [], docW, docH, raw);
    const named = raw.filter((l) => /photo|frame|img|image|pic|box|slot|mask|round|circle|oval|arch|shape|copy/i.test(l.name));
    const chosen = (named.length >= 2 ? named : raw).slice(0, 12);
    if (!chosen.length) throw new Error("Ei PSD-te alada unmerged photo frame layer pawa jay ni.");
    chosen.sort((a, b) => a.x - b.x || a.y - b.y);
    const slots = chosen.map(({ name, ...rest }) => rest);
    return {
      id: "psd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name: file.name.replace(/\.psd$/i, ""),
      category: category || "sheets",
      isCustomPsd: true,
      preserveExact: true,
      signature: window.LayoutEngine.templateSignature(slots),
      slots
    };
  }

  window.PsdTemplateImporter = { importPsdFile };
})();
