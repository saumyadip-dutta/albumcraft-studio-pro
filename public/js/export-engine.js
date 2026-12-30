// 300 DPI (10,800 x 3,600 px) Export Engine with Light Leaks, Brush Stroke, Vignette, Borders, Filters & Text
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

  function frameShapePath(ctx, x, y, w, h, r, shape) {
    if (shape === "round") {
      const rx = w / 2, ry = h / 2, cx = x + rx, cy = y + ry, rad = Math.min(rx, ry);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.closePath(); return;
    }
    if (shape === "oval") {
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.closePath(); return;
    }
    if (shape === "diamond") {
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2);
      ctx.closePath(); return;
    }
    if (shape === "arch") {
      const topR = Math.min(w / 2, h * 0.45);
      ctx.beginPath();
      ctx.moveTo(x, y + h); ctx.lineTo(x, y + topR);
      ctx.quadraticCurveTo(x, y, x + w / 2, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + topR);
      ctx.lineTo(x + w, y + h); ctx.closePath(); return;
    }
    roundedRectPath(ctx, x, y, w, h, r);
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  async function renderSpreadCanvas(spread, photos, scale = 0.5) {
    const w = Math.round(FULL_W * scale);
    const h = Math.round(FULL_H * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = spread.bgColor || "#161922";
    ctx.fillRect(0, 0, w, h);

    const slots = spread.customSlots || [];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const st = spread.slotState[i] || {};
      const sx = (s.x / 100) * w;
      const sy = (s.y / 100) * h;
      const sw = (s.w / 100) * w;
      const sh = (s.h / 100) * h;
      const rad = (st.radius || 0) * scale * 6;

      if (st.shadow > 0) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.65)";
        ctx.shadowBlur = st.shadow * scale * 8;
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        frameShapePath(ctx, sx, sy, sw, sh, rad, st.shape);
        ctx.fill();
        ctx.restore();
      }

      const photo = photos.find((p) => p.id === st.photoId);
      if (photo) {
        try {
          const img = await loadImage(photo.url);
          ctx.save();
          frameShapePath(ctx, sx, sy, sw, sh, rad, st.shape);
          ctx.clip();
          ctx.globalAlpha = st.opacity ?? 1;
          ctx.filter = `brightness(${st.brightness ?? 100}%) contrast(${st.contrast ?? 100}%) saturate(${st.saturate ?? 100}%) sepia(${st.sepia ?? 0}%)`;
          const fitScale = st.fit === "contain"
            ? Math.min(sw / img.width, sh / img.height)
            : Math.max(sw / img.width, sh / img.height);
          const sc = fitScale * (st.zoom || 1);
          const dw = img.width * sc;
          const dh = img.height * sc;
          const cx = sx + sw / 2 + ((st.panX || 0) / 100) * sw;
          const cy = sy + sh / 2 + ((st.panY || 0) / 100) * sh;
          ctx.translate(cx, cy);
          ctx.rotate(((st.rotate || 0) * Math.PI) / 180);
          if (st.flipX) ctx.scale(-1, 1);
          ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
          if ((st.dissolve || 0) > 0) {
            ctx.save();
            frameShapePath(ctx, sx, sy, sw, sh, rad, st.shape);
            ctx.clip();
            const dg = ctx.createRadialGradient(sx+sw/2, sy+sh/2, Math.min(sw,sh)*(0.45 - st.dissolve/100), sx+sw/2, sy+sh/2, Math.max(sw,sh)*0.56);
            dg.addColorStop(0, 'rgba(0,0,0,0)');
            dg.addColorStop(1, spread.bgColor || '#161922');
            ctx.fillStyle = dg;
            ctx.fillRect(sx, sy, sw, sh);
          } else {
            ctx.save();
          }
          ctx.restore();
        } catch (e) { console.warn(e); }
      }

      if (st.borderWidth > 0) {
        ctx.save();
        ctx.strokeStyle = st.borderColor || "#ffffff";
        ctx.lineWidth = st.borderWidth * scale * 4;
        frameShapePath(ctx, sx, sy, sw, sh, rad, st.shape);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Light leak overlay
    if (spread.lightLeak && spread.lightLeak !== "none") {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = spread.lightLeakOpacity ?? 0.25;
      const g = ctx.createRadialGradient(w * 0.22, h * 0.2, h * 0.05, w * 0.22, h * 0.2, w * 0.55);
      if (spread.lightLeak === "warm-gold") { g.addColorStop(0, "rgba(255,195,70,0.95)"); g.addColorStop(1, "rgba(255,120,0,0)"); }
      else if (spread.lightLeak === "sunset-rose") { g.addColorStop(0, "rgba(255,95,140,0.9)"); g.addColorStop(1, "rgba(180,50,120,0)"); }
      else if (spread.lightLeak === "bokeh") { g.addColorStop(0, "rgba(255,235,160,0.85)"); g.addColorStop(1, "rgba(255,180,90,0)"); }
      else { g.addColorStop(0, "rgba(220,165,110,0.8)"); g.addColorStop(1, "rgba(60,40,20,0)"); }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Vignette
    if ((spread.vignette || 0) > 0) {
      ctx.save();
      const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, `rgba(0,0,0,${spread.vignette})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Title / Quote Overlay
    if (spread.coverTitle) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 18 * scale;
      ctx.fillStyle = "#f8e5b2";
      ctx.font = `700 ${Math.round(h * 0.08)}px Georgia, serif`;
      ctx.fillText(spread.coverTitle, w / 2, h * 0.85);
      if (spread.coverSubtitle) {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = `400 ${Math.round(h * 0.03)}px sans-serif`;
        ctx.fillText(spread.coverSubtitle, w / 2, h * 0.91);
      }
      ctx.restore();
    }

    return canvas;
  }

  async function exportJPG(spread, photos, scale = 1) {
    const canvas = await renderSpreadCanvas(spread, photos, scale);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${spread.name.replace(/\s+/g, "_")}_${canvas.width}x${canvas.height}_300DPI.jpg`;
    a.click();
    return { width: canvas.width, height: canvas.height };
  }

  function exportPSDBlueprint(spread, photos) {
    const data = {
      format: "AlbumCraft-PSD-Layers-v2",
      size: { widthPx: FULL_W, heightPx: FULL_H, dpi: 300, inches: "36x12" },
      spread: spread.name,
      effects: { lightLeak: spread.lightLeak, brushStyle: spread.brushStyle, vignette: spread.vignette },
      layers: (spread.customSlots || []).map((s, idx) => {
        const st = spread.slotState[idx] || {};
        const p = photos.find((x) => x.id === st.photoId);
        return {
          name: `Frame_${idx + 1}_${s.orientation}`,
          boundsPx: {
            left: Math.round((s.x / 100) * FULL_W),
            top: Math.round((s.y / 100) * FULL_H),
            width: Math.round((s.w / 100) * FULL_W),
            height: Math.round((s.h / 100) * FULL_H)
          },
          linkedPhoto: p ? p.name : null,
          settings: st
        };
      })
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spread.name.replace(/\s+/g, "_")}_36x12_PSD_Layers.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ExportEngine = { exportJPG, exportPSDBlueprint, FULL_W, FULL_H };
})();
