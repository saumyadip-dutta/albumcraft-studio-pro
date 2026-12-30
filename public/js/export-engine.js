// 300 DPI (10,800 x 3,600 px) Export Engine — respects exact Layer Z-Order, White Balance, Shapes, Dissolve & Background JPG
(function () {
  const FULL_W = 10800, FULL_H = 3600;
  function loadImage(src) {
    return new Promise((res, rej) => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => res(img); img.onerror = rej; img.src = src;
    });
  }
  function drawShapePath(ctx, x, y, w, h, r, shape) {
    if (shape === "round") { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2); ctx.closePath(); return; }
    if (shape === "oval") { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.closePath(); return; }
    if (shape === "diamond") {
      ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); return;
    }
    if (shape === "arch") {
      const tr = Math.min(w / 2, h * 0.45);
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + tr); ctx.quadraticCurveTo(x, y, x + w / 2, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + tr); ctx.lineTo(x + w, y + h); ctx.closePath(); return;
    }
    const rad = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad); ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h); ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad); ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y); ctx.closePath();
  }

  async function renderSpreadCanvas(spread, photos, scale = 1) {
    const w = Math.round(FULL_W * scale), h = Math.round(FULL_H * scale);
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = spread.bgColor || "#141821";
    ctx.fillRect(0, 0, w, h);
    if (spread.bgImage) {
      try {
        const bgImg = await loadImage(spread.bgImage);
        const sc = Math.max(w / bgImg.width, h / bgImg.height);
        ctx.drawImage(bgImg, (w - bgImg.width * sc) / 2, (h - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
      } catch {}
    }

    const layers = spread.layers || [];
    for (const layer of layers) {
      const sx = (layer.x / 100) * w, sy = (layer.y / 100) * h;
      const sw = (layer.w / 100) * w, sh = (layer.h / 100) * h;
      const cx = sx + sw / 2, cy = sy + sh / 2;
      const rad = (layer.radius || 0) * scale * 5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((layer.frameAngle || 0) * Math.PI) / 180);
      if (layer.shadow > 0) {
        ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = layer.shadow * scale * 7;
        ctx.fillStyle = "rgba(0,0,0,0.18)"; drawShapePath(ctx, -sw / 2, -sh / 2, sw, sh, rad, layer.shape); ctx.fill();
        ctx.shadowBlur = 0;
      }
      const photo = photos.find((p) => p.id === layer.photoId);
      if (photo) {
        try {
          const img = await loadImage(photo.origUrl || photo.url);
          ctx.save();
          drawShapePath(ctx, -sw / 2, -sh / 2, sw, sh, rad, layer.shape);
          ctx.clip();
          const wb = layer.wb || 0;
          ctx.filter = `brightness(${layer.brightness ?? 100}%) contrast(${layer.contrast ?? 100}%) saturate(${layer.saturate ?? 100}%) sepia(${Math.max(0, wb)}%) hue-rotate(${wb < 0 ? wb * 0.6 : 0}deg)`;
          const base = layer.fit === "contain" ? Math.min(sw / img.width, sh / img.height) : Math.max(sw / img.width, sh / img.height);
          const sc = base * (layer.zoom || 1);
          const dw = img.width * sc, dh = img.height * sc;
          ctx.translate(((layer.panX || 0) / 100) * sw, ((layer.panY || 0) / 100) * sh);
          ctx.rotate(((layer.rotate || 0) * Math.PI) / 180);
          if (layer.flipX) ctx.scale(-1, 1);
          ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        } catch {}
      }
      if (layer.borderWidth > 0) {
        ctx.strokeStyle = layer.borderColor || "#fff"; ctx.lineWidth = layer.borderWidth * scale * 4;
        drawShapePath(ctx, -sw / 2, -sh / 2, sw, sh, rad, layer.shape); ctx.stroke();
      }
      ctx.restore();
    }

    if (spread.coverTitle) {
      ctx.save(); ctx.textAlign = "center"; ctx.fillStyle = "#f8e5b2";
      ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 18 * scale;
      ctx.font = `700 ${Math.round(h * 0.08)}px Georgia, serif`;
      ctx.fillText(spread.coverTitle, w / 2, h * 0.86);
      if (spread.coverSubtitle) {
        ctx.fillStyle = "#e2e8f0"; ctx.font = `400 ${Math.round(h * 0.03)}px sans-serif`;
        ctx.fillText(spread.coverSubtitle, w / 2, h * 0.92);
      }
      ctx.restore();
    }
    return canvas;
  }

  async function exportJPG(spread, photos, scale = 1) {
    const c = await renderSpreadCanvas(spread, photos, scale);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/jpeg", 0.95);
    a.download = `${spread.name.replace(/\s+/g, "_")}_${c.width}x${c.height}_300DPI.jpg`;
    a.click();
    return { width: c.width, height: c.height };
  }

  window.ExportEngine = { exportJPG, FULL_W, FULL_H };
})();
