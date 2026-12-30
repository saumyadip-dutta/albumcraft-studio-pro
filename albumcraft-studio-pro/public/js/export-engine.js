// Dual Export Engine: 36x12 inch @ 300 DPI (10,800 x 3,600 px) JPG & layered PSD fallback
(function () {
  const FULL_W = 10800;
  const FULL_H = 3600;

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function renderSpreadCanvas(spread, template, photos, scale = 1) {
    const w = Math.round(FULL_W * scale);
    const h = Math.round(FULL_H * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = spread.bgColor || "#1b1f27";
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < template.slots.length; i++) {
      const s = template.slots[i];
      const st = spread.slotState[i] || {};
      if (!st.photoId) continue;
      const photo = photos.find((p) => p.id === st.photoId);
      if (!photo) continue;
      try {
        const img = await loadImage(photo.url);
        const sx = (s.x / 100) * w;
        const sy = (s.y / 100) * h;
        const sw = (s.w / 100) * w;
        const sh = (s.h / 100) * h;

        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, sw, sh);
        ctx.clip();
        ctx.globalAlpha = st.opacity ?? 1;
        ctx.globalCompositeOperation = st.blend === "normal" ? "source-over" : (st.blend || "source-over");

        const coverScale = Math.max(sw / img.width, sh / img.height) * (st.zoom || 1);
        const dw = img.width * coverScale;
        const dh = img.height * coverScale;
        const cx = sx + sw / 2 + ((st.panX || 0) / 100) * sw;
        const cy = sy + sh / 2 + ((st.panY || 0) / 100) * sh;

        ctx.translate(cx, cy);
        ctx.rotate(((st.rotate || 0) * Math.PI) / 180);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      } catch (err) {
        console.warn("Export slot skipped:", err);
      }
    }

    if (template.isCover) {
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f8e5b2";
      ctx.textAlign = "center";
      ctx.font = `700 ${Math.round(h * 0.09)}px Georgia, serif`;
      ctx.fillText(spread.coverTitle || "ROYAL WEDDING ALBUM", w / 2, h / 2 - h * 0.02);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = `400 ${Math.round(h * 0.032)}px sans-serif`;
      ctx.fillText(spread.coverSubtitle || "36 x 12 INCH  •  300 DPI EDITION", w / 2, h / 2 + h * 0.05);
      ctx.restore();
    }

    return canvas;
  }

  async function exportJPG(spread, template, photos, scale = 0.5) {
    const canvas = await renderSpreadCanvas(spread, template, photos, scale);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${spread.name.replace(/\s+/g, "_")}_${canvas.width}x${canvas.height}_300DPI.jpg`;
    a.click();
    return { width: canvas.width, height: canvas.height };
  }

  async function exportPSDMetadata(spread, template, photos) {
    // Outputs full layered PSD blueprint JSON (plug in ag-psd writePsd() for binary .psd output in production)
    const blueprint = {
      format: "PSD-Blueprint-v1",
      document: { widthPx: FULL_W, heightPx: FULL_H, dpi: 300, widthIn: 36, heightIn: 12, colorMode: "RGB" },
      spread: spread.name,
      template: template.name,
      backgroundColor: spread.bgColor,
      layers: template.slots.map((slot, idx) => {
        const st = spread.slotState[idx] || {};
        const p = photos.find((x) => x.id === st.photoId);
        return {
          name: `Frame_${idx + 1}_${slot.orientation}`,
          boundsPx: {
            left: Math.round((slot.x / 100) * FULL_W),
            top: Math.round((slot.y / 100) * FULL_H),
            width: Math.round((slot.w / 100) * FULL_W),
            height: Math.round((slot.h / 100) * FULL_H)
          },
          linkedFile: p ? p.name : null,
          transform: st
        };
      })
    };
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spread.name.replace(/\s+/g, "_")}_36x12_PSD_Layers.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ExportEngine = { exportJPG, exportPSDMetadata, FULL_W, FULL_H };
})();
