// Smart PSD Template Importer v3: De-duplicates clipped/nested layers & preserves exact spread coordinates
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
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w);
    const y2 = Math.min(a.y + a.h, b.y + b.h);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    const union = a.w * a.h + b.w * b.h - inter;
    return union > 0 ? inter / union : 0;
  }

  function extractLayersRecursive(layers, docW, docH, out) {
    if (!Array.isArray(layers)) return;
    for (const layer of layers) {
      if (layer.children && layer.children.length) {
        extractLayersRecursive(layer.children, docW, docH, out);
        continue;
      }
      if (layer.hidden) continue;
      // Skip pure text or adjustment layers
      if (layer.text || layer.adjustment) continue;

      const left = Math.max(0, layer.left ?? 0);
      const top = Math.max(0, layer.top ?? 0);
      const right = Math.min(docW, layer.right ?? 0);
      const bottom = Math.min(docH, layer.bottom ?? 0);
      const w = right - left;
      const h = bottom - top;
      const areaRatio = (w * h) / (docW * docH);
      // Skip full-spread backgrounds and tiny icons/text specks
      if (w <= docW * 0.04 || h <= docH * 0.08 || areaRatio > 0.85 || areaRatio < 0.018) continue;

      const candidate = {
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
        borderColor: "#ffffff"
      };

      // De-duplicate clipped/overlapping duplicate layers (IoU > 0.65)
      const isDup = out.some((existing) => iou(existing, candidate) > 0.65);
      if (!isDup) out.push(candidate);
    }
  }

  async function importPsdFile(file) {
    if (!window.agPsd || !window.agPsd.readPsd) {
      throw new Error("PSD reader library load hoy ni. Internet connection check koro.");
    }
    const buf = await file.arrayBuffer();
    const psd = window.agPsd.readPsd(buf, { skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true });
    const docW = psd.width || 10800;
    const docH = psd.height || 3600;
    const raw = [];
    extractLayersRecursive(psd.children || [], docW, docH, raw);

    // Prefer named photo/frame/shape layers if >=2 found, otherwise use deduplicated layers
    const named = raw.filter((l) => /photo|frame|img|image|pic|box|slot|mask|round|circle|oval|arch|shape|copy/i.test(l.name));
    const chosen = (named.length >= 2 ? named : raw).slice(0, 12);
    if (!chosen.length) {
      throw new Error("Ei PSD-te alada unmerged photo frame layer pawa jay ni.");
    }
    // Sort left-to-right so thumbnails & auto-fill flow naturally
    chosen.sort((a, b) => a.x - b.x || a.y - b.y);

    return {
      id: "psd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name: "PSD: " + file.name.replace(/\.psd$/i, ""),
      isCustomPsd: true,
      preserveExact: true,
      docW,
      docH,
      slots: chosen.map(({ x, y, w, h, orientation, shape, dissolve, frameAngle, borderWidth, borderColor }) => ({
        x, y, w, h, orientation, shape, dissolve, frameAngle, borderWidth, borderColor
      }))
    };
  }

  window.PsdTemplateImporter = { importPsdFile };
})();
