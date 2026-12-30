(function () {
  const state = {
    photos: window.LocalHDD.createSamplePhotos(28),
    templates: [...JSON.parse(localStorage.getItem("ac_saved_templates_v3") || "[]"), ...window.ALBUM_TEMPLATES],
    spreads: [],
    activeSpreadIdx: 0,
    selectedSlotIdx: null,
    swapSourceIdx: null,
    gutterPct: 2.2,
    gapPct: 1.5,
    layoutSeed: 0
  };

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__tTimer);
    window.__tTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function getSpread() { return state.spreads[state.activeSpreadIdx]; }
  function getPlacedCount() {
    const set = new Set();
    state.spreads.forEach((sp) => (sp.slotState || []).forEach((s) => { if (s.photoId) set.add(s.photoId); }));
    return set.size;
  }

  function buildLightLeakCSS(leak, op) {
    if (!leak || leak === "none") return "none";
    if (leak === "warm-gold") return `radial-gradient(circle at 20% 22%, rgba(255,195,70,${op}), transparent 56%), radial-gradient(circle at 86% 80%, rgba(255,120,25,${op*0.7}), transparent 50%)`;
    if (leak === "sunset-rose") return `radial-gradient(circle at 18% 75%, rgba(255,95,140,${op}), transparent 55%), radial-gradient(circle at 82% 20%, rgba(255,180,95,${op*0.7}), transparent 52%)`;
    if (leak === "bokeh") return `radial-gradient(circle at 25% 30%, rgba(255,240,175,${op*0.9}) 0%, transparent 18%), radial-gradient(circle at 75% 65%, rgba(255,210,120,${op*0.8}) 0%, transparent 22%), radial-gradient(circle at 60% 22%, rgba(255,160,110,${op*0.7}) 0%, transparent 16%)`;
    return `linear-gradient(125deg, rgba(220,165,110,${op}), transparent 48%, rgba(255,210,145,${op*0.65}))`;
  }

  function buildBrushCSS(brush, op) {
    if (!brush || brush === "none") return "none";
    if (brush === "gold-stroke") return `linear-gradient(90deg, rgba(240,180,41,${op}) 0%, transparent 12%, transparent 88%, rgba(240,180,41,${op}) 100%)`;
    if (brush === "soft-border") return `inset 0 0 0 18px rgba(255,255,255,${op*0.35})`;
    return `linear-gradient(180deg, rgba(255,105,145,${op*0.7}) 0%, transparent 16%, transparent 84%, rgba(255,105,145,${op*0.7}) 100%)`;
  }

  function updateStats() {
    const placed = getPlacedCount();
    const total = state.photos.length;
    const hCount = state.photos.filter((p) => p.orientation === "H").length;
    const vCount = total - hCount;
    const remaining = Math.max(0, total - placed);
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statPlaced").textContent = placed;
    document.getElementById("statRemain").textContent = remaining;
    document.getElementById("statHV").textContent = `${hCount}H / ${vCount}V`;
  }

  function renderPhotos() {
    const grid = document.getElementById("photoGrid");
    grid.innerHTML = "";
    const placedIds = new Set();
    state.spreads.forEach((sp) => (sp.slotState || []).forEach((s) => { if (s.photoId) placedIds.add(s.photoId); }));
    state.photos.forEach((p) => {
      p.used = placedIds.has(p.id);
      const card = document.createElement("div");
      card.className = "photo-card" + (p.used ? " used" : "");
      card.innerHTML = `<img src="${p.url}" alt="${p.name}" /><span class="photo-tag ${p.orientation}">${p.orientation}</span><button class="photo-del" title="Delete photo">×</button>`;
      card.title = `${p.name} (${p.orientation})`;
      card.onclick = () => assignPhoto(p.id);
      card.querySelector(".photo-del").onclick = (ev) => {
        ev.stopPropagation();
        state.photos = state.photos.filter((x) => x.id !== p.id);
        state.spreads.forEach((sp) => (sp.slotState || []).forEach((s) => { if (s.photoId === p.id) s.photoId = null; }));
        renderAll();
        toast("Photo deleted.");
      };
      grid.appendChild(card);
    });
    updateStats();
  }

  function renderTemplates() {
    const grid = document.getElementById("templateGrid");
    grid.innerHTML = "";
    state.templates.forEach((t) => {
      const card = document.createElement("div");
      card.className = "tpl-card" + (t.isCustomPsd ? " custom" : "");
      const boxes = t.slots.map((s) => `<span style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%;${s.shape==='round'?'border-radius:50%;':''}${s.frameAngle?`transform:rotate(${s.frameAngle}deg);`:''}"></span>`).join("");
      const delBtn = t.isCustomPsd ? `<button class="tpl-del" title="Remove saved template">×</button>` : "";
      card.innerHTML = `<div class="tpl-mini">${boxes}<span class="crease-mini"></span></div><div class="tpl-name">${t.name}</div>${delBtn}`;
      card.onclick = () => applyTemplateToCurrent(t);
      if (t.isCustomPsd) {
        card.querySelector(".tpl-del").onclick = (ev) => {
          ev.stopPropagation();
          state.templates = state.templates.filter((x) => x.id !== t.id);
          saveCustomTemplates();
          renderTemplates();
          toast("Saved template deleted.");
        };
      }
      grid.appendChild(card);
    });
  }

  function renderSpread() {
    const sp = getSpread();
    const canvas = document.getElementById("spreadCanvas");
    canvas.innerHTML = `
      <div class="spread-bg" style="background:${sp.bgColor};${sp.bgImage ? `background-image:url('${sp.bgImage}');background-size:cover;background-position:center;` : ''}"></div>
      <div class="safe-zone"></div>
      <div class="spread-gutter-zone" style="left:${50 - state.gutterPct}%;width:${state.gutterPct * 2}%"></div>
      <div class="spread-crease"></div>
      <div class="light-leak-layer" style="background:${buildLightLeakCSS(sp.lightLeak, sp.lightLeakOpacity ?? 0.25)}"></div>
      <div class="brush-layer" style="background:${sp.brushStyle === 'soft-border' ? 'none' : buildBrushCSS(sp.brushStyle, sp.brushOpacity ?? 0.2)};box-shadow:${sp.brushStyle === 'soft-border' ? buildBrushCSS(sp.brushStyle, sp.brushOpacity ?? 0.2) : 'none'}"></div>
      <div class="vignette-layer" style="background:radial-gradient(circle, transparent 42%, rgba(0,0,0,${sp.vignette ?? 0.25}) 100%)"></div>
    `;

    if (sp.coverTitle) {
      const ov = document.createElement("div");
      ov.className = "cover-title-overlay";
      ov.innerHTML = `<h1>${sp.coverTitle}</h1><p>${sp.coverSubtitle || ""}</p>`;
      canvas.appendChild(ov);
    }

    (sp.customSlots || []).forEach((slot, idx) => {
      const st = sp.slotState[idx] || (sp.slotState[idx] = { fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 6, borderWidth: 2, borderColor: "#ffffff", shadow: 10, brightness: 100, contrast: 100, saturate: 100, sepia: 0 });
      const div = document.createElement("div");
      const shapeCls = st.shape && st.shape !== "rect" ? " shape-" + st.shape : "";
      div.className = "slot" + shapeCls + (state.selectedSlotIdx === idx ? " selected" : "");
      div.style.left = slot.x + "%";
      div.style.top = slot.y + "%";
      div.style.width = slot.w + "%";
      div.style.height = slot.h + "%";
      const ang = st.frameAngle ?? slot.frameAngle ?? 0;
      div.style.transform = ang ? `rotate(${ang}deg)` : "none";
      div.style.borderRadius = (st.radius || 0) + "px";
      div.style.border = st.borderWidth > 0 ? `${st.borderWidth}px solid ${st.borderColor || "#fff"}` : "1px dashed rgba(255,255,255,0.28)";
      div.style.boxShadow = st.shadow > 0 ? `0 8px ${st.shadow * 2}px rgba(0,0,0,0.6)` : "none";

      const photo = state.photos.find((p) => p.id === st.photoId);
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.url;
        img.style.objectFit = st.fit === "contain" ? "contain" : "cover";
        img.style.opacity = st.opacity ?? 1;
        img.style.filter = `brightness(${st.brightness ?? 100}%) contrast(${st.contrast ?? 100}%) saturate(${st.saturate ?? 100}%) sepia(${st.sepia ?? 0}%)`;
        img.style.transform = `translate(${st.panX || 0}%, ${st.panY || 0}%) scale(${st.zoom || 1}) rotate(${st.rotate || 0}deg) ${st.flipX ? "scaleX(-1)" : ""}`;
        if ((st.dissolve || 0) > 0) {
          const edge = Math.max(8, 100 - st.dissolve * 1.9);
          img.style.webkitMaskImage = `radial-gradient(ellipse at center, #000 ${edge}%, transparent 100%)`;
          img.style.maskImage = `radial-gradient(ellipse at center, #000 ${edge}%, transparent 100%)`;
        } else {
          img.style.webkitMaskImage = "none";
          img.style.maskImage = "none";
        }
        div.appendChild(img);
      } else {
        div.innerHTML = `<span class="slot-empty-label">${slot.orientation} #${idx + 1}<br><small>Click photo</small></span>`;
      }

      // Click to select / swap
      div.onclick = (e) => {
        e.stopPropagation();
        if (state.swapSourceIdx !== null && state.swapSourceIdx !== idx) {
          const tmp = sp.slotState[state.swapSourceIdx];
          sp.slotState[state.swapSourceIdx] = sp.slotState[idx];
          sp.slotState[idx] = tmp;
          state.swapSourceIdx = null;
          state.selectedSlotIdx = idx;
          renderSpread(); syncInspector();
          toast("Photos swapped!");
          return;
        }
        state.selectedSlotIdx = idx;
        renderSpread(); syncInspector();
      };
      // Mouse wheel zoom inside frame
      div.onwheel = (e) => {
        if (!photo) return;
        e.preventDefault();
        state.selectedSlotIdx = idx;
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        st.zoom = Math.max(0.5, Math.min(3.5, Number(((st.zoom || 1) + delta).toFixed(2))));
        renderSpread(); syncInspector();
      };
      canvas.appendChild(div);
    });

    const filled = (sp.slotState || []).filter((s) => s.photoId).length;
    document.getElementById("spreadTitle").textContent = `${sp.name} (${filled}/${sp.customSlots.length} photos) — ${sp.templateId}`;
    document.getElementById("floatingToolbar").classList.toggle("visible", state.selectedSlotIdx !== null);
  }

  function renderStrip() {
    const strip = document.getElementById("bottomStrip");
    strip.innerHTML = "";
    state.spreads.forEach((sp, i) => {
      const filled = (sp.slotState || []).filter((s) => s.photoId).length;
      const btn = document.createElement("div");
      btn.className = "spread-thumb" + (i === state.activeSpreadIdx ? " active" : "");
      btn.innerHTML = `<span>${sp.name}</span><small>${filled} photos • ${sp.customSlots.length} slots</small>`;
      btn.onclick = () => { state.activeSpreadIdx = i; state.selectedSlotIdx = null; renderAll(); };
      strip.appendChild(btn);
    });
    const add = document.createElement("button");
    add.className = "btn";
    add.textContent = "+ Sheet";
    add.onclick = () => {
      const n = state.spreads.length;
      const slots = window.LayoutEngine.generateSmartLayout(4, state.gutterPct, state.gapPct, 2.4, n);
      const sp = {
        id: "sp_" + Date.now(), name: `Sheet ${String(n).padStart(2, "0")}`,
        templateId: "Auto 4 Photos", bgColor: "#161922",
        lightLeak: "none", lightLeakOpacity: 0.22, brushStyle: "none", brushOpacity: 0.2, vignette: 0.25,
        coverTitle: "", coverSubtitle: "", customSlots: slots, slotState: slots.map(() => ({ fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 6, borderWidth: 2, borderColor: "#fff", shadow: 10, brightness: 100, contrast: 100, saturate: 100, sepia: 0 }))
      };
      state.spreads.push(sp);
      state.activeSpreadIdx = state.spreads.length - 1;
      state.selectedSlotIdx = null;
      renderAll();
    };
    strip.appendChild(add);
  }

  function syncInspector() {
    const sp = getSpread();
    const st = state.selectedSlotIdx !== null ? sp.slotState[state.selectedSlotIdx] : null;
    const sl = state.selectedSlotIdx !== null ? sp.customSlots[state.selectedSlotIdx] : null;

    document.getElementById("inpZoom").value = st ? st.zoom || 1 : 1;
    document.getElementById("inpFit").value = st ? st.fit || "cover" : "cover";
    document.getElementById("inpShape").value = st ? st.shape || "rect" : "rect";
    document.getElementById("inpDissolve").value = st ? st.dissolve || 0 : 0;
    document.getElementById("valDissolve").textContent = (st ? st.dissolve || 0 : 0) + "%";
    document.getElementById("inpPanX").value = st ? st.panX || 0 : 0;
    document.getElementById("inpPanY").value = st ? st.panY || 0 : 0;
    document.getElementById("inpRotate").value = st ? st.rotate || 0 : 0;
    document.getElementById("inpRadius").value = st ? st.radius || 0 : 0;
    document.getElementById("inpBorderW").value = st ? st.borderWidth || 0 : 0;
    document.getElementById("inpBorderC").value = st ? st.borderColor || "#ffffff" : "#ffffff";
    document.getElementById("inpShadow").value = st ? st.shadow || 0 : 0;
    document.getElementById("inpBright").value = st ? st.brightness ?? 100 : 100;
    document.getElementById("inpContrast").value = st ? st.contrast ?? 100 : 100;
    document.getElementById("inpSat").value = st ? st.saturate ?? 100 : 100;
    document.getElementById("inpSepia").value = st ? st.sepia ?? 0 : 0;
    document.getElementById("inpFrameW").value = sl ? sl.w : 25;
    document.getElementById("inpFrameH").value = sl ? sl.h : 40;

    document.getElementById("inpLeak").value = sp.lightLeak || "none";
    document.getElementById("inpLeakOp").value = sp.lightLeakOpacity ?? 0.25;
    document.getElementById("inpBrush").value = sp.brushStyle || "none";
    document.getElementById("inpBrushOp").value = sp.brushOpacity ?? 0.2;
    document.getElementById("inpVignette").value = sp.vignette ?? 0.25;
    document.getElementById("inpTitle").value = sp.coverTitle || "";
    document.getElementById("inpSubtitle").value = sp.coverSubtitle || "";
  }

  function updateSlot(patch) {
    if (state.selectedSlotIdx === null) return;
    Object.assign(getSpread().slotState[state.selectedSlotIdx], patch);
    renderSpread();
  }
  function updateSlotBox(patch) {
    if (state.selectedSlotIdx === null) return;
    const sp = getSpread();
    Object.assign(sp.customSlots[state.selectedSlotIdx], patch);
    sp.customSlots = window.LayoutEngine.applyCenterGutter(sp.customSlots, state.gutterPct);
    renderSpread();
  }

  function assignPhoto(photoId) {
    const sp = getSpread();
    if (state.selectedSlotIdx === null) {
      const empty = sp.slotState.findIndex((s) => !s.photoId);
      if (empty === -1) return toast("Frame select koro ba '+ Frame' click koro.");
      state.selectedSlotIdx = empty;
    }
    sp.slotState[state.selectedSlotIdx].photoId = photoId;
    renderAll();
  }

  function applyTemplateToCurrent(tpl) {
    const sp = getSpread();
    const safeSlots = tpl.preserveExact ? tpl.slots.map((x) => ({ ...x })) : window.LayoutEngine.applyCenterGutter(tpl.slots, state.gutterPct);
    const oldPhotos = (sp.slotState || []).map((s) => s.photoId).filter(Boolean);
    sp.templateId = tpl.name;
    sp.bgImage = tpl.bgImage || null;
    if (tpl.bgColor) sp.bgColor = tpl.bgColor;
    sp.customSlots = safeSlots;
    sp.slotState = safeSlots.map((_, idx) => ({
      photoId: oldPhotos[idx] || null,
      shape: tpl.slots[idx].shape || "rect",
      dissolve: tpl.slots[idx].dissolve || 0,
      frameAngle: tpl.slots[idx].frameAngle || 0,
      borderWidth: tpl.slots[idx].borderWidth !== undefined ? tpl.slots[idx].borderWidth : 3,
      borderColor: tpl.slots[idx].borderColor || "#ffffff",
      radius: tpl.slots[idx].radius !== undefined ? tpl.slots[idx].radius : 0,
      shadow: tpl.slots[idx].shadow !== undefined ? tpl.slots[idx].shadow : 12,
      fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 6, borderWidth: 2, borderColor: "#fff", shadow: 10, brightness: 100, contrast: 100, saturate: 100, sepia: 0
    }));
    state.selectedSlotIdx = null;
    renderAll();
    toast(`Applied "${tpl.name}" (center gutter safe!)`);
  }

  function runAutoBuild() {
    const targetSheets = Math.max(1, Number(document.getElementById("inpTargetSheets").value || 6));
    const res = window.AutoSyncEngine.autoBuildFullAlbum(state.photos, targetSheets, {
      gutterPct: state.gutterPct,
      gapPct: state.gapPct,
      albumTitle: "ROYAL WEDDING ALBUM",
      albumSubtitle: "MEMORIES FOREVER"
    }, state.templates);
    state.spreads = res.spreads;
    state.activeSpreadIdx = 1 < state.spreads.length ? 1 : 0;
    state.selectedSlotIdx = null;
    renderAll();
    toast(`Auto-built ${targetSheets} sheets! Variable counts: [${res.distribution.join(", ")}]`);
  }

  function renderAll() {
    renderPhotos();
    renderTemplates();
    renderSpread();
    renderStrip();
    syncInspector();
  }

  // Bindings
  document.getElementById("btnAutoBuild").onclick = runAutoBuild;
  document.getElementById("inpGutter").oninput = (e) => {
    state.gutterPct = Number(e.target.value);
    document.getElementById("valGutter").textContent = state.gutterPct + "%";
    const sp = getSpread();
    sp.customSlots = window.LayoutEngine.applyCenterGutter(sp.customSlots, state.gutterPct);
    renderSpread();
  };
  document.getElementById("btnAddFrame").onclick = () => {
    const sp = getSpread();
    const newCount = Math.min(12, sp.customSlots.length + 1);
    const slots = window.LayoutEngine.generateSmartLayout(newCount, state.gutterPct, state.gapPct, 2.4, ++state.layoutSeed);
    const oldPhotos = sp.slotState.map((s) => s.photoId);
    sp.customSlots = slots;
    sp.slotState = slots.map((_, i) => ({
      ...(sp.slotState[i] || { fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 6, borderWidth: 2, borderColor: "#fff", shadow: 10, brightness: 100, contrast: 100, saturate: 100, sepia: 0 }),
      photoId: oldPhotos[i] || null
    }));
    sp.templateId = `Custom ${newCount} Photos`;
    renderAll();
  };
  document.getElementById("btnRemFrame").onclick = () => {
    const sp = getSpread();
    if (sp.customSlots.length <= 1) return;
    const newCount = sp.customSlots.length - 1;
    const slots = window.LayoutEngine.generateSmartLayout(newCount, state.gutterPct, state.gapPct, 2.4, ++state.layoutSeed);
    const oldPhotos = sp.slotState.map((s) => s.photoId);
    sp.customSlots = slots;
    sp.slotState = slots.map((_, i) => ({
      ...(sp.slotState[i] || { fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 6, borderWidth: 2, borderColor: "#fff", shadow: 10, brightness: 100, contrast: 100, saturate: 100, sepia: 0 }),
      photoId: oldPhotos[i] || null
    }));
    sp.templateId = `Custom ${newCount} Photos`;
    state.selectedSlotIdx = null;
    renderAll();
  };
  document.getElementById("btnShuffle").onclick = () => {
    const sp = getSpread();
    sp.customSlots = window.LayoutEngine.generateSmartLayout(sp.customSlots.length, state.gutterPct, state.gapPct, 2.4, ++state.layoutSeed);
    renderSpread();
    toast("Generated new balanced layout!");
  };

  // Load Local HDD (always falls back to file picker inside iframe/Canvas/Safari)
  document.getElementById("btnLoadFolder").onclick = async () => {
    if (!window.showDirectoryPicker) {
      document.getElementById("fileInputFallback").click();
      return;
    }
    try {
      const res = await window.LocalHDD.pickLocalFolder();
      if (!res.supported) { document.getElementById("fileInputFallback").click(); return; }
      if (res.photos.length) {
        state.photos = state.photos.some((p) => !p.id.startsWith("sample_"))
          ? [...state.photos, ...res.photos]
          : res.photos;
        renderAll();
        toast(`Loaded ${res.photos.length} photos from ${res.folderName}!`);
      }
    } catch (err) {
      // If user didn't simply cancel, or if iframe blocks directory picker, open regular file picker!
      if (err && err.name !== "AbortError") {
        document.getElementById("fileInputFallback").click();
      }
    }
  };
  document.getElementById("fileInputFallback").onchange = async (e) => {
    const loaded = await window.LocalHDD.loadFilesFromInput(e.target.files);
    e.target.value = "";
    if (loaded.length) {
      state.photos = state.photos.some((p) => !p.id.startsWith("sample_"))
        ? [...state.photos, ...loaded]
        : loaded;
      renderAll();
      toast(`Loaded ${loaded.length} photos!`);
    }
  };
  document.getElementById("btnClearAllPhotos").onclick = () => {
    state.photos = [];
    state.spreads.forEach((sp) => (sp.slotState || []).forEach((s) => { s.photoId = null; }));
    renderAll();
    toast("All photos cleared. Click 'Load Photos' to add your own!");
  };

  function switchLeftTab(name) {
    document.querySelectorAll("[data-ltab]").forEach((t) => t.classList.toggle("active", t.dataset.ltab === name));
    document.getElementById("panelPhotos").style.display = name === "photos" ? "block" : "none";
    document.getElementById("panelTemplates").style.display = name === "templates" ? "block" : "none";
  }

  // Import PSD Template -> lands directly inside Templates / PSD tab
  document.getElementById("btnImportPsd").onclick = () => document.getElementById("psdInput").click();
  document.getElementById("psdInput").onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    let added = 0;
    for (const f of files) {
      try {
        const tpl = await window.PsdTemplateImporter.importPsdFile(f);
        state.templates.unshift(tpl);
        saveCustomTemplates();
        added++;
      } catch (err) {
        toast("PSD Import: " + err.message);
      }
    }
    if (added) {
      renderTemplates();
      switchLeftTab("templates");
      toast(`Added ${added} PSD template(s) to Templates / PSD tab!`);
    }
  };

  // Save all custom PSD & JPG-generated templates permanently in browser localStorage
  function saveCustomTemplates() {
    try {
      const customs = state.templates.filter((t) => t.isCustomPsd);
      localStorage.setItem("ac_saved_templates_v3", JSON.stringify(customs));
    } catch (err) {
      toast("Storage full — click 'Save Library' to back up templates!");
    }
  }

  // Import JPG Sample -> Automatically analyzes bg color & photo boxes, creates reusable template & saves permanently!
  document.getElementById("btnImportJpgTpl").onclick = () => document.getElementById("jpgTplInput").click();
  document.getElementById("jpgTplInput").onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    let added = 0;
    for (const f of files) {
      try {
        const tpl = await window.JpgTemplateAI.analyzeJpgToTemplate(f, state.gutterPct);
        state.templates.unshift(tpl);
        added++;
      } catch (err) {
        toast("JPG error: " + err.message);
      }
    }
    if (added) {
      saveCustomTemplates();
      renderTemplates();
      switchLeftTab("templates");
      toast(`Auto-created & saved ${added} JPG template(s) permanently!`);
    }
  };

  // Backup / Restore saved template library (.json)
  document.getElementById("btnExportTpls").onclick = () => {
    const customs = state.templates.filter((t) => t.isCustomPsd);
    if (!customs.length) return toast("No custom PSD/JPG templates saved yet.");
    const blob = new Blob([JSON.stringify(customs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "AlbumCraft_Saved_Templates.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${customs.length} saved templates!`);
  };
  document.getElementById("btnImportTpls").onclick = () => document.getElementById("tplLibInput").click();
  document.getElementById("tplLibInput").onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const list = JSON.parse(await f.text());
      if (!Array.isArray(list)) throw new Error("Invalid library file");
      state.templates = [...list, ...state.templates.filter((t) => !t.isCustomPsd)];
      saveCustomTemplates();
      renderTemplates();
      switchLeftTab("templates");
      toast(`Loaded ${list.length} saved templates!`);
    } catch (err) {
      toast("Load failed: " + err.message);
    }
  };

  // Inspector bindings
  document.getElementById("inpZoom").oninput = (e) => updateSlot({ zoom: Number(e.target.value) });
  document.getElementById("inpFit").onchange = (e) => updateSlot({ fit: e.target.value });
  document.getElementById("inpPanX").oninput = (e) => updateSlot({ panX: Number(e.target.value) });
  document.getElementById("inpPanY").oninput = (e) => updateSlot({ panY: Number(e.target.value) });
  document.getElementById("inpRotate").oninput = (e) => updateSlot({ rotate: Number(e.target.value) });
  document.getElementById("inpRadius").oninput = (e) => updateSlot({ radius: Number(e.target.value) });
  document.getElementById("inpBorderW").oninput = (e) => updateSlot({ borderWidth: Number(e.target.value) });
  document.getElementById("inpBorderC").oninput = (e) => updateSlot({ borderColor: e.target.value });
  document.getElementById("inpShadow").oninput = (e) => updateSlot({ shadow: Number(e.target.value) });
  document.getElementById("inpBright").oninput = (e) => updateSlot({ brightness: Number(e.target.value) });
  document.getElementById("inpContrast").oninput = (e) => updateSlot({ contrast: Number(e.target.value) });
  document.getElementById("inpSat").oninput = (e) => updateSlot({ saturate: Number(e.target.value) });
  document.getElementById("inpSepia").oninput = (e) => updateSlot({ sepia: Number(e.target.value) });
  document.getElementById("inpFrameW").oninput = (e) => updateSlotBox({ w: Number(e.target.value) });
  document.getElementById("inpFrameH").oninput = (e) => updateSlotBox({ h: Number(e.target.value) });

  // Effects bindings
  document.getElementById("inpLeak").onchange = (e) => { getSpread().lightLeak = e.target.value; renderSpread(); };
  document.getElementById("inpLeakOp").oninput = (e) => { getSpread().lightLeakOpacity = Number(e.target.value); renderSpread(); };
  document.getElementById("inpBrush").onchange = (e) => { getSpread().brushStyle = e.target.value; renderSpread(); };
  document.getElementById("inpBrushOp").oninput = (e) => { getSpread().brushOpacity = Number(e.target.value); renderSpread(); };
  document.getElementById("inpVignette").oninput = (e) => { getSpread().vignette = Number(e.target.value); renderSpread(); };
  document.getElementById("inpTitle").oninput = (e) => { getSpread().coverTitle = e.target.value; renderSpread(); };
  document.getElementById("inpSubtitle").oninput = (e) => { getSpread().coverSubtitle = e.target.value; renderSpread(); };

  // Floating Toolbar
  document.getElementById("ftZoomIn").onclick = () => { const st = getSpread().slotState[state.selectedSlotIdx]; updateSlot({ zoom: Math.min(3.5, (st.zoom || 1) + 0.1) }); syncInspector(); };
  document.getElementById("ftZoomOut").onclick = () => { const st = getSpread().slotState[state.selectedSlotIdx]; updateSlot({ zoom: Math.max(0.5, (st.zoom || 1) - 0.1) }); syncInspector(); };
  document.getElementById("ftRotate").onclick = () => { const st = getSpread().slotState[state.selectedSlotIdx]; updateSlot({ rotate: ((st.rotate || 0) + 90) % 360 }); syncInspector(); };
  document.getElementById("ftFlip").onclick = () => { const st = getSpread().slotState[state.selectedSlotIdx]; updateSlot({ flipX: !st.flipX }); };
  document.getElementById("ftSwap").onclick = () => { state.swapSourceIdx = state.selectedSlotIdx; toast("Click another frame to swap!"); };
  document.getElementById("ftClear").onclick = () => { updateSlot({ photoId: null, zoom: 1, panX: 0, panY: 0, rotate: 0 }); renderAll(); };

  // Export
  document.getElementById("btnExportJPG").onclick = async () => {
    const out = await window.ExportEngine.exportJPG(getSpread(), state.photos, 1);
    toast(`Exported ${out.width}×${out.height} px (300 DPI JPG)!`);
  };
  document.getElementById("btnExportPSD").onclick = () => {
    window.ExportEngine.exportPSDBlueprint(getSpread(), state.photos);
    toast("PSD layer blueprint exported!");
  };

  // Tabs (left & right)
  document.querySelectorAll("[data-ltab]").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll("[data-ltab]").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("panelPhotos").style.display = tab.dataset.ltab === "photos" ? "block" : "none";
      document.getElementById("panelTemplates").style.display = tab.dataset.ltab === "templates" ? "block" : "none";
    };
  });
  document.querySelectorAll("[data-rtab]").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll("[data-rtab]").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("rPanelFrame").style.display = tab.dataset.rtab === "frame" ? "block" : "none";
      document.getElementById("rPanelFx").style.display = tab.dataset.rtab === "fx" ? "block" : "none";
    };
  });

  // Swatches
  document.querySelectorAll(".swatch").forEach((sw) => {
    sw.onclick = () => { getSpread().bgColor = sw.dataset.color; renderSpread(); };
  });

  
  // Sidebar Hide / Unhide toggles
  document.getElementById("btnToggleLeft").onclick = () => {
    const el = document.getElementById("leftSidebar");
    el.classList.toggle("collapsed");
  };
  document.getElementById("btnToggleRight").onclick = () => {
    const el = document.getElementById("rightSidebar");
    el.classList.toggle("collapsed");
  };
  // Photo Thumbnail Size slider
  document.getElementById("inpThumbSize").oninput = (e) => {
    const sz = e.target.value + "px";
    document.getElementById("photoGrid").style.setProperty("--thumb-size", sz);
    document.getElementById("valThumbSize").textContent = sz;
  };
  // Frame Shape & Edge Dissolve bindings
  document.getElementById("inpShape").onchange = (e) => updateSlot({ shape: e.target.value });
  document.getElementById("inpDissolve").oninput = (e) => {
    const v = Number(e.target.value);
    document.getElementById("valDissolve").textContent = v + "%";
    updateSlot({ dissolve: v });
  };

  // Boot with an instant variable-count auto-built album!
  runAutoBuild();
})();
