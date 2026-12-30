(function () {
  const LS_TPLS = "ac_v5_custom_templates";
  const LS_USED = "ac_v5_last_used_tpl_ids";
  const LS_BGS = "ac_v5_saved_bgs";

  // Distinct curated luxury wedding/ceremony page colors (rotates so consecutive sheets NEVER look alike)
  const PALETTE = [
    "#18202c", "#2d1d14", "#082d30", "#ece6dd", "#e4c9a3",
    "#231b24", "#d9dfd9", "#30241d", "#1b2824", "#dfd7cd",
    "#161a24", "#33221c", "#0f2933", "#e8dfd5", "#241e21"
  ];

  function loadJson(key, fb) { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fb)); } catch { return fb; } }
  function saveJson(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { toast("Browser storage full — remove unused items."); } }

  const state = {
    folders: [{ id: "fld_main", name: "Main Photos" }],
    activeFolderId: "fld_main",
    photos: [],
    clipboard: null,
    swapSource: null, // { spreadIdx, layerIdx } — works across ANY sheets (Page 1 <-> Page 5)!
    customTemplates: loadJson(LS_TPLS, []),
    backgrounds: loadJson(LS_BGS, []),
    spreads: [],
    activeSpreadIdx: -1,
    selectedLayerIdx: null,
    gutterPct: 2.2
  };

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(window.__tt); window.__tt = setTimeout(() => el.classList.remove("show"), 2700);
  }

  function getSpread() { return state.activeSpreadIdx >= 0 ? state.spreads[state.activeSpreadIdx] : null; }
  function allByCat(cat) {
    return [...state.customTemplates.filter((t) => t.category === cat), ...(window.ALBUM_TEMPLATES[cat] || [])];
  }

  function distributeAllPhotos(totalPhotos, numSpreads) {
    const n = Math.max(1, numSpreads);
    const total = Math.max(0, totalPhotos);
    if (total === 0) return Array(n).fill(2);
    const base = Math.floor(total / n);
    let rem = total - base * n;
    const pattern = [0, 1, -1, 2, -1, 1, 0, -1, 2, -1];
    const counts = Array(n).fill(base);
    // Add natural rhythm while keeping sum === EXACTLY total!
    for (let i = 0; i < n && rem > 0; i++) { counts[i]++; rem--; }
    for (let i = 0; i + 1 < n; i += 2) {
      const delta = pattern[i % pattern.length];
      if (delta > 0 && counts[i + 1] > 2) { counts[i] += 1; counts[i + 1] -= 1; }
      else if (delta < 0 && counts[i] > 2) { counts[i] -= 1; counts[i + 1] += 1; }
    }
    return counts;
  }

  function pickSlotsForCount(count, cat, seed) {
    const pool = allByCat(cat);
    const exactMatch = pool.find((t) => t.slots.length === count && !t._usedThisBuild);
    if (exactMatch) { exactMatch._usedThisBuild = true; return { name: exactMatch.name, slots: exactMatch.slots, bgColor: exactMatch.bgColor }; }
    // Generate stylish smart layout with EXACT matching photo count (so 0 photos left out & 0 empty boxes!)
    const slots = window.LayoutEngine.generateSmartLayout(count, state.gutterPct, 1.5, 2.2, seed);
    // Sprinkle subtle pro styling (round/tilt/white border)
    const styled = slots.map((sl, k) => {
      const copy = { ...sl, borderWidth: 3, borderColor: "#ffffff", shadow: 10 };
      if (seed % 4 === 1 && count >= 3 && k === Math.floor(count / 2)) { copy.shape = "round"; copy.borderWidth = 4; }
      else if (seed % 4 === 2 && k % 2 === 1) { copy.frameAngle = k % 4 === 1 ? -3 : 3; copy.borderWidth = 4; }
      else if (seed % 4 === 3 && k === 0) { copy.dissolve = 18; copy.borderWidth = 0; }
      return copy;
    });
    return { name: `Auto ${count} Photos`, slots: styled, bgColor: PALETTE[seed % PALETTE.length] };
  }

  function slotToLayer(slot, photoId, i) {
    return {
      id: "lyr_" + Date.now() + "_" + i + "_" + Math.random().toString(36).slice(2, 5),
      name: `Photo ${i + 1} (${slot.orientation || "H"})`,
      x: slot.x, y: slot.y, w: slot.w, h: slot.h,
      orientation: slot.orientation || "H",
      shape: slot.shape || "rect",
      dissolve: slot.dissolve || 0,
      frameAngle: slot.frameAngle || 0,
      borderWidth: slot.borderWidth !== undefined ? slot.borderWidth : 3,
      borderColor: slot.borderColor || "#ffffff",
      radius: slot.radius !== undefined ? slot.radius : 0,
      shadow: slot.shadow !== undefined ? slot.shadow : 10,
      photoId: photoId || null,
      fit: "cover", zoom: 1, panX: 0, panY: 0, rotate: 0, flipX: false,
      brightness: 100, contrast: 100, wb: 0, saturate: 100
    };
  }

  function fillLayers(slots, photoPool) {
    const uH = photoPool.filter((p) => !p.used && p.orientation === "H");
    const uV = photoPool.filter((p) => !p.used && p.orientation === "V");
    const fb = () => photoPool.filter((p) => !p.used);
    return slots.map((slot, i) => {
      let chosen = null;
      if (slot.orientation === "H" && uH.length) chosen = uH.shift();
      else if (slot.orientation === "V" && uV.length) chosen = uV.shift();
      else {
        const rest = fb();
        if (rest.length) {
          chosen = rest[0];
          const hi = uH.indexOf(chosen); if (hi >= 0) uH.splice(hi, 1);
          const vi = uV.indexOf(chosen); if (vi >= 0) uV.splice(vi, 1);
        }
      }
      if (chosen) chosen.used = true;
      return slotToLayer(slot, chosen ? chosen.id : null, i);
    });
  }

  function updateStats() {
    const placedSet = new Set();
    state.spreads.forEach((sp) => sp.layers.forEach((l) => { if (l.photoId) placedSet.add(l.photoId); }));
    const total = state.photos.length;
    const h = state.photos.filter((p) => p.orientation === "H").length;
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statPlaced").textContent = placedSet.size;
    document.getElementById("statRemain").textContent = Math.max(0, total - placedSet.size);
    document.getElementById("statHV").textContent = `${h}H / ${total - h}V`;
    state.photos.forEach((p) => { p.used = placedSet.has(p.id); });
  }

  function updateSwapBanner() {
    const b = document.getElementById("swapBanner");
    if (!state.swapSource) { b.classList.remove("show"); return; }
    const srcSp = state.spreads[state.swapSource.spreadIdx];
    document.getElementById("swapText").textContent = `Swapping from ${srcSp ? srcSp.name : "Sheet"} — open ANY sheet & click target photo!`;
    b.classList.add("show");
  }

  function renderFolders() {
    const box = document.getElementById("folderBar");
    box.innerHTML = "";
    state.folders.forEach((f) => {
      const cnt = state.photos.filter((p) => p.folderId === f.id).length;
      const row = document.createElement("div");
      row.className = "folder-item" + (f.id === state.activeFolderId ? " active" : "");
      row.innerHTML = `<span>📁 ${f.name} (${cnt})</span>
        <span class="folder-actions">
          <button class="mini-icon" data-act="paste" title="Paste here" style="display:${state.clipboard ? 'inline' : 'none'}">📋</button>
          <button class="mini-icon" data-act="ren" title="Rename">✎</button>
          <button class="mini-icon" data-act="del" title="Delete">🗑</button>
        </span>`;
      row.onclick = () => { state.activeFolderId = f.id; renderFolders(); renderPhotos(); };
      row.querySelector("[data-act='paste']").onclick = (ev) => {
        ev.stopPropagation(); if (!state.clipboard) return;
        const orig = state.photos.find((p) => p.id === state.clipboard.photoId);
        if (!orig) return;
        if (state.clipboard.mode === "cut") { orig.folderId = f.id; toast(`Moved to "${f.name}"`); }
        else { state.photos.push({ ...orig, id: "ph_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), folderId: f.id, used: false }); toast(`Copied to "${f.name}"`); }
        state.clipboard = null; renderAll();
      };
      row.querySelector("[data-act='ren']").onclick = (ev) => {
        ev.stopPropagation();
        const nm = prompt("Rename folder:", f.name);
        if (nm && nm.trim()) { f.name = nm.trim(); renderFolders(); }
      };
      row.querySelector("[data-act='del']").onclick = (ev) => {
        ev.stopPropagation();
        if (state.folders.length <= 1) return toast("At least 1 folder required.");
        const goneIds = new Set(state.photos.filter((p) => p.folderId === f.id).map((p) => p.id));
        state.photos = state.photos.filter((p) => p.folderId !== f.id);
        state.spreads.forEach((sp) => sp.layers.forEach((l) => { if (goneIds.has(l.photoId)) l.photoId = null; }));
        state.folders = state.folders.filter((x) => x.id !== f.id);
        state.activeFolderId = state.folders[0].id;
        renderAll();
      };
      box.appendChild(row);
    });
  }

  function renderPhotos() {
    const grid = document.getElementById("photoGrid");
    grid.innerHTML = "";
    const list = state.photos.filter((p) => p.folderId === state.activeFolderId);
    if (!list.length) {
      grid.innerHTML = `<p class="hint" style="grid-column:1/-1;text-align:center;margin:16px 0;">Drag & drop a <b>folder</b> from your PC here,<br>or click <b>+ Add JPG</b>!</p>`;
      updateStats(); return;
    }
    list.forEach((p) => {
      const card = document.createElement("div");
      card.className = "photo-card" + (p.used ? " used" : "");
      card.innerHTML = `<img src="${p.url}" loading="lazy" alt="${p.name}" />
        <span class="photo-tag ${p.orientation}">${p.orientation}</span>
        <div class="photo-tools">
          <button class="photo-act cut" title="Cut">✂</button>
          <button class="photo-act copy" title="Copy">⧉</button>
          <button class="photo-act del" title="Delete">×</button>
        </div>`;
      card.onclick = () => {
        const sp = getSpread(); if (!sp) return toast("Click '⚡ Auto Build Album' first!");
        if (state.selectedLayerIdx === null) {
          const empty = sp.layers.findIndex((l) => !l.photoId);
          if (empty === -1) return toast("Select a frame on the sheet first.");
          state.selectedLayerIdx = empty;
        }
        sp.layers[state.selectedLayerIdx].photoId = p.id;
        renderSpread(); renderPhotos(); updateStats();
      };
      card.querySelector(".cut").onclick = (ev) => { ev.stopPropagation(); state.clipboard = { mode: "cut", photoId: p.id }; renderFolders(); toast("Cut ready — click 📋 on target folder."); };
      card.querySelector(".copy").onclick = (ev) => { ev.stopPropagation(); state.clipboard = { mode: "copy", photoId: p.id }; renderFolders(); toast("Copy ready — click 📋 on target folder."); };
      card.querySelector(".del").onclick = (ev) => {
        ev.stopPropagation();
        state.photos = state.photos.filter((x) => x.id !== p.id);
        state.spreads.forEach((sp) => sp.layers.forEach((l) => { if (l.photoId === p.id) l.photoId = null; }));
        renderAll();
      };
      grid.appendChild(card);
    });
    updateStats();
  }

  function renderTemplates() {
    [["sheets", "tplListSheets"], ["firstPage", "tplListFirst"], ["cover", "tplListCover"]].forEach(([cat, elId]) => {
      const box = document.getElementById(elId); box.innerHTML = "";
      allByCat(cat).forEach((t) => {
        const card = document.createElement("div");
        card.className = "tpl-card" + (t.isCustomPsd ? " psd" : "");
        const boxes = t.slots.map((s) => `<span style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%;${s.shape==='round'?'border-radius:50%;':''}${s.frameAngle?`transform:rotate(${s.frameAngle}deg);`:''}"></span>`).join("");
        card.innerHTML = `<div class="tpl-mini">${boxes}</div><div class="tpl-name">${t.name}</div>${t.isCustomPsd ? '<button class="tpl-del">×</button>' : ''}`;
        card.onclick = () => {
          const sp = getSpread(); if (!sp) return toast("Build an album first.");
          const existing = sp.layers.map((l) => l.photoId).filter(Boolean);
          sp.templateName = t.name;
          if (t.bgColor) sp.bgColor = t.bgColor;
          sp.layers = t.slots.map((sl, i) => slotToLayer(sl, existing[i] || null, i));
          state.selectedLayerIdx = null;
          renderSpread(); renderLayers(); renderStrip();
        };
        if (t.isCustomPsd) {
          card.querySelector(".tpl-del").onclick = (ev) => {
            ev.stopPropagation();
            state.customTemplates = state.customTemplates.filter((x) => x.id !== t.id);
            saveJson(LS_TPLS, state.customTemplates); renderTemplates();
          };
        }
        box.appendChild(card);
      });
    });
  }

  function renderBackgrounds() {
    const grid = document.getElementById("bgGrid"); grid.innerHTML = "";
    if (!state.backgrounds.length) {
      grid.innerHTML = `<p class="hint" style="grid-column:1/-1;text-align:center;">No saved background JPGs yet.</p>`;
      return;
    }
    state.backgrounds.forEach((bg) => {
      const card = document.createElement("div");
      card.className = "bg-card"; card.style.backgroundImage = `url('${bg.url}')`;
      card.innerHTML = `<button class="tpl-del">×</button>`;
      card.onclick = () => { const sp = getSpread(); if (!sp) return; sp.bgImage = bg.url; renderSpread(); toast("Background updated!"); };
      card.querySelector(".tpl-del").onclick = (ev) => {
        ev.stopPropagation();
        state.backgrounds = state.backgrounds.filter((x) => x.id !== bg.id);
        saveJson(LS_BGS, state.backgrounds); renderBackgrounds();
      };
      grid.appendChild(card);
    });
  }

  function renderSpread() {
    const canvas = document.getElementById("spreadCanvas");
    const sp = getSpread();
    updateSwapBanner();
    if (!sp) {
      canvas.innerHTML = `<div class="spread-empty"><h3>Ready for your next album</h3><p>Drag & drop a <b>folder</b> from your PC onto the Photos panel (or click <b>+ Add JPG</b>) → click <b>⚡ Auto Build Album</b></p></div>`;
      document.getElementById("spreadTitle").textContent = "Blank Workspace";
      document.getElementById("floatingToolbar").classList.remove("visible");
      document.getElementById("btnMoreDesigns").disabled = true;
      document.getElementById("btnChangeBg").disabled = true;
      return;
    }
    document.getElementById("btnMoreDesigns").disabled = false;
    document.getElementById("btnChangeBg").disabled = false;

    canvas.innerHTML = `
      <div class="spread-bg" style="background:${sp.bgColor};${sp.bgImage ? `background-image:url('${sp.bgImage}');` : ''}"></div>
      <div class="spread-gutter-zone" style="left:${50 - state.gutterPct}%;width:${state.gutterPct * 2}%"></div>
      <div class="spread-crease"></div>
      <div class="light-leak-layer" style="background:${sp.lightLeak === 'warm-gold' ? 'radial-gradient(circle at 20% 22%, rgba(255,195,70,0.22), transparent 56%)' : 'none'}"></div>
    `;

    sp.layers.forEach((layer, idx) => {
      const div = document.createElement("div");
      const shCls = layer.shape && layer.shape !== "rect" ? " shape-" + layer.shape : "";
      div.className = "slot" + shCls + (state.selectedLayerIdx === idx ? " selected" : "");
      div.style.zIndex = idx + 1;
      div.style.left = layer.x + "%"; div.style.top = layer.y + "%";
      div.style.width = layer.w + "%"; div.style.height = layer.h + "%";
      div.style.transform = layer.frameAngle ? `rotate(${layer.frameAngle}deg)` : "none";
      div.style.borderRadius = (layer.radius || 0) + "px";
      div.style.border = layer.borderWidth > 0 ? `${layer.borderWidth}px solid ${layer.borderColor || "#fff"}` : "none";
      div.style.boxShadow = layer.shadow > 0 ? `0 8px ${layer.shadow * 2}px rgba(0,0,0,0.58)` : "none";

      const photo = state.photos.find((p) => p.id === layer.photoId);
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.url; // Fast lightweight proxy = ZERO LAG!
        img.style.objectFit = layer.fit === "contain" ? "contain" : "cover";
        const wb = layer.wb || 0;
        img.style.filter = `brightness(${layer.brightness ?? 100}%) contrast(${layer.contrast ?? 100}%) saturate(${layer.saturate ?? 100}%) sepia(${Math.max(0, wb)}%) hue-rotate(${wb < 0 ? wb * 0.6 : 0}deg)`;
        img.style.transform = `translate(${layer.panX || 0}%, ${layer.panY || 0}%) scale(${layer.zoom || 1}) rotate(${layer.rotate || 0}deg) ${layer.flipX ? "scaleX(-1)" : ""}`;
        if ((layer.dissolve || 0) > 0) {
          const edge = Math.max(8, 100 - layer.dissolve * 1.9);
          img.style.webkitMaskImage = `radial-gradient(ellipse at center, #000 ${edge}%, transparent 100%)`;
          img.style.maskImage = `radial-gradient(ellipse at center, #000 ${edge}%, transparent 100%)`;
        }
        div.appendChild(img);
      } else {
        div.innerHTML = `<span class="slot-empty-label">${layer.orientation} SLOT</span>`;
      }

      div.onclick = (e) => {
        e.stopPropagation();
        // Cross-Sheet Swap (works Page 1 <-> Page 5!)
        if (state.swapSource) {
          const srcSp = state.spreads[state.swapSource.spreadIdx];
          const srcLayer = srcSp && srcSp.layers[state.swapSource.layerIdx];
          if (srcLayer && !(state.swapSource.spreadIdx === state.activeSpreadIdx && state.swapSource.layerIdx === idx)) {
            const tmp = srcLayer.photoId;
            srcLayer.photoId = layer.photoId;
            layer.photoId = tmp;
            toast(`Swapped photo between ${srcSp.name} & ${sp.name}!`);
          }
          state.swapSource = null;
          state.selectedLayerIdx = idx;
          renderSpread(); renderLayers(); renderStrip(); syncPhotoEditor();
          return;
        }
        state.selectedLayerIdx = idx;
        renderSpread(); renderLayers(); syncPhotoEditor();
      };
      canvas.appendChild(div);
    });

    if (sp.coverTitle) {
      const ov = document.createElement("div");
      ov.className = "cover-title-overlay";
      ov.innerHTML = `<h1>${sp.coverTitle}</h1><p>${sp.coverSubtitle || ""}</p>`;
      canvas.appendChild(ov);
    }
    canvas.onclick = () => { state.selectedLayerIdx = null; renderSpread(); renderLayers(); syncPhotoEditor(); };

    const filled = sp.layers.filter((l) => l.photoId).length;
    document.getElementById("spreadTitle").textContent = `${sp.name} • ${sp.sizeLabel} (${filled}/${sp.layers.length} photos)`;
    document.getElementById("floatingToolbar").classList.toggle("visible", state.selectedLayerIdx !== null);
  }

  function renderStrip() {
    const strip = document.getElementById("bottomStrip"); strip.innerHTML = "";
    if (!state.spreads.length) {
      strip.innerHTML = `<span class="bottom-empty">Album sheets will appear here after you add photos & click <b>⚡ Auto Build Album</b>.</span>`;
      return;
    }
    state.spreads.forEach((sp, i) => {
      const filled = sp.layers.filter((l) => l.photoId).length;
      const btn = document.createElement("div");
      btn.className = "spread-thumb" + (i === state.activeSpreadIdx ? " active" : "");
      btn.style.borderBottom = `3px solid ${sp.bgColor}`;
      btn.innerHTML = `<span>${sp.name}</span><small>${sp.sizeLabel} • ${filled} photos</small>`;
      btn.onclick = () => { state.activeSpreadIdx = i; state.selectedLayerIdx = null; renderSpread(); renderStrip(); renderLayers(); syncPhotoEditor(); };
      strip.appendChild(btn);
    });
  }

  function renderLayers() {
    const box = document.getElementById("layerList");
    const sp = getSpread();
    if (!sp) { box.innerHTML = `<p class="hint">No active sheet yet.</p>`; return; }
    box.innerHTML = "";
    for (let i = sp.layers.length - 1; i >= 0; i--) {
      const l = sp.layers[i];
      const p = state.photos.find((x) => x.id === l.photoId);
      const row = document.createElement("div");
      row.className = "layer-row" + (state.selectedLayerIdx === i ? " selected" : "");
      row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${p ? p.name.slice(0, 14) : l.name}</span>
        <span class="l-btns">
          <button class="btn btn-sm" data-m="up">▲</button>
          <button class="btn btn-sm" data-m="dn">▼</button>
          <button class="btn btn-sm btn-danger" data-m="del">🗑</button>
        </span>`;
      row.onclick = () => { state.selectedLayerIdx = i; renderSpread(); renderLayers(); syncPhotoEditor(); };
      row.querySelector("[data-m='up']").onclick = (ev) => { ev.stopPropagation(); if (i >= sp.layers.length - 1) return; [sp.layers[i], sp.layers[i + 1]] = [sp.layers[i + 1], sp.layers[i]]; state.selectedLayerIdx = i + 1; renderSpread(); renderLayers(); };
      row.querySelector("[data-m='dn']").onclick = (ev) => { ev.stopPropagation(); if (i <= 0) return; [sp.layers[i], sp.layers[i - 1]] = [sp.layers[i - 1], sp.layers[i]]; state.selectedLayerIdx = i - 1; renderSpread(); renderLayers(); };
      row.querySelector("[data-m='del']").onclick = (ev) => { ev.stopPropagation(); sp.layers.splice(i, 1); state.selectedLayerIdx = null; renderAll(); };
      box.appendChild(row);
    }
  }

  function syncPhotoEditor() {
    const sp = getSpread();
    const ok = sp && state.selectedLayerIdx !== null && sp.layers[state.selectedLayerIdx];
    document.getElementById("photoEditEmpty").style.display = ok ? "none" : "block";
    document.getElementById("photoEditControls").style.display = ok ? "block" : "none";
    if (!ok) return;
    const l = sp.layers[state.selectedLayerIdx];
    document.getElementById("inpBright").value = l.brightness ?? 100;
    document.getElementById("inpContrast").value = l.contrast ?? 100;
    document.getElementById("inpWB").value = l.wb ?? 0;
    document.getElementById("inpSat").value = l.saturate ?? 100;
    document.getElementById("inpZoom").value = l.zoom ?? 1;
    document.getElementById("inpFit").value = l.fit || "cover";
    document.getElementById("inpShape").value = l.shape || "rect";
    document.getElementById("inpDissolve").value = l.dissolve || 0;
    document.getElementById("inpBorderW").value = l.borderWidth ?? 3;
    document.getElementById("inpBorderC").value = l.borderColor || "#ffffff";
  }

  function updateLayer(patch) {
    const sp = getSpread();
    if (!sp || state.selectedLayerIdx === null) return;
    Object.assign(sp.layers[state.selectedLayerIdx], patch);
    renderSpread();
  }

  // 100% PHOTO PLACEMENT Auto Build Album (Left: 0 ALWAYS!) + Distinct Sheet Colors!
  function buildAlbum() {
    if (!state.photos.length) return toast("First add photos using '+ Add JPG' or drag & drop a folder!");
    const targetSheets = Math.max(2, Number(document.getElementById("inpTargetSheets").value || 20));
    const byFolder = document.getElementById("chkByFolder").checked;
    state.photos.forEach((p) => { p.used = false; });
    ["sheets", "firstPage", "cover"].forEach((c) => allByCat(c).forEach((t) => { delete t._usedThisBuild; }));

    const ordered = byFolder
      ? state.folders.flatMap((f) => state.photos.filter((p) => p.folderId === f.id))
      : [...state.photos];

    // Total editable spreads = 1 Cover + 1 First Page + (targetSheets - 1) Inner Sheets
    const innerCount = Math.max(1, targetSheets - 1);
    const totalSpreads = 1 + 1 + innerCount;
    // Mathematically guarantee EVERY SINGLE PHOTO is placed (sum === ordered.length)!
    const counts = distributeAllPhotos(ordered.length, totalSpreads);
    const bgs = state.backgrounds;

    const spreads = [];
    // 1. Cover
    const covPick = pickSlotsForCount(Math.max(1, counts[0]), "cover", 0);
    spreads.push({
      id: "sp_cover", name: "Cover Page", sizeLabel: "36×12 Cover", templateName: covPick.name,
      bgColor: PALETTE[0], bgImage: bgs.length ? bgs[0].url : null,
      lightLeak: "warm-gold", coverTitle: "ROYAL ALBUM", coverSubtitle: "MEMORIES FOREVER",
      layers: fillLayers(covPick.slots, ordered)
    });
    // 2. First Page (12×18 + 12×18)
    const fpPick = pickSlotsForCount(Math.max(1, counts[1]), "firstPage", 1);
    spreads.push({
      id: "sp_first", name: "First Page", sizeLabel: "12×18 + 12×18", templateName: fpPick.name,
      bgColor: PALETTE[1], bgImage: bgs.length ? bgs[1 % bgs.length].url : null,
      lightLeak: "none", coverTitle: "", coverSubtitle: "",
      layers: fillLayers(fpPick.slots, ordered)
    });
    // 3. Inner Sheets (EVERY photo placed + DISTINCT page colors!)
    for (let i = 0; i < innerCount; i++) {
      const pick = pickSlotsForCount(Math.max(1, counts[i + 2]), "sheets", i + 2);
      spreads.push({
        id: "sp_" + (i + 1) + "_" + Date.now(), name: `Sheet ${String(i + 1).padStart(2, "0")}`,
        sizeLabel: "12×36", templateName: pick.name,
        bgColor: PALETTE[(i + 2) % PALETTE.length],
        bgImage: bgs.length ? bgs[(i + 2) % bgs.length].url : null,
        lightLeak: i % 4 === 0 ? "warm-gold" : "none", coverTitle: "", coverSubtitle: "",
        layers: fillLayers(pick.slots, ordered)
      });
    }

    state.spreads = spreads;
    state.activeSpreadIdx = 2 < spreads.length ? 2 : 0;
    state.selectedLayerIdx = null;
    renderAll();
    toast(`Placed ALL ${ordered.length}/${ordered.length} photos across ${targetSheets} sheets (0 left out)!`);
  }

  function openMoreDesigns() {
    const sp = getSpread(); if (!sp) return;
    const photoIds = sp.layers.map((l) => l.photoId).filter(Boolean);
    const count = Math.max(2, photoIds.length || sp.layers.length);
    const vars = window.LayoutEngine.generateVariations(count, state.gutterPct);
    const grid = document.getElementById("varGrid"); grid.innerHTML = "";
    vars.forEach((v) => {
      const card = document.createElement("div"); card.className = "var-card";
      const slotsHtml = v.slots.map((sl, i) => {
        const p = state.photos.find((x) => x.id === photoIds[i]);
        const sh = sl.shape && sl.shape !== "rect" ? `border-radius:${sl.shape==='round'?'50%':sl.shape==='arch'?'50% 50% 4px 4px':'50%/40%'};` : "";
        return `<div class="var-slot" style="left:${sl.x}%;top:${sl.y}%;width:${sl.w}%;height:${sl.h}%;${sh}${sl.frameAngle?`transform:rotate(${sl.frameAngle}deg);`:''}border:${sl.borderWidth?sl.borderWidth+'px solid #fff':'none'}">${p ? `<img src="${p.url}"/>` : ''}</div>`;
      }).join("");
      card.innerHTML = `<div class="var-stage" style="background:${sp.bgColor}">${slotsHtml}</div><div class="var-label">${v.name}</div>`;
      card.onclick = () => {
        sp.layers = v.slots.map((sl, i) => slotToLayer(sl, photoIds[i] || null, i));
        sp.templateName = v.name; state.selectedLayerIdx = null;
        document.getElementById("moreDesignsModal").classList.remove("open");
        renderSpread(); renderLayers(); syncPhotoEditor();
      };
      grid.appendChild(card);
    });
    document.getElementById("moreDesignsModal").classList.add("open");
  }

  function openBgModal() {
    const sp = getSpread(); if (!sp) return;
    const grid = document.getElementById("bgModalGrid"); grid.innerHTML = "";
    PALETTE.forEach((col) => {
      const d = document.createElement("div"); d.className = "bg-card"; d.style.background = col;
      d.onclick = () => { sp.bgImage = null; sp.bgColor = col; renderSpread(); renderStrip(); document.getElementById("bgModal").classList.remove("open"); };
      grid.appendChild(d);
    });
    state.backgrounds.forEach((bg) => {
      const d = document.createElement("div"); d.className = "bg-card"; d.style.backgroundImage = `url('${bg.url}')`;
      d.onclick = () => { sp.bgImage = bg.url; renderSpread(); document.getElementById("bgModal").classList.remove("open"); };
      grid.appendChild(d);
    });
    document.getElementById("bgModal").classList.add("open");
  }

  function renderAll() {
    renderFolders(); renderPhotos(); renderTemplates(); renderBackgrounds();
    renderSpread(); renderStrip(); renderLayers(); syncPhotoEditor();
  }

  // Drag & Drop entire Folder onto Left Photos panel!
  const dropPanel = document.getElementById("lPanel_photos");
  dropPanel.addEventListener("dragover", (e) => { e.preventDefault(); dropPanel.classList.add("drop-zone-active"); });
  dropPanel.addEventListener("dragleave", () => dropPanel.classList.remove("drop-zone-active"));
  dropPanel.addEventListener("drop", async (e) => {
    e.preventDefault(); dropPanel.classList.remove("drop-zone-active");
    const activeName = (state.folders.find((f) => f.id === state.activeFolderId) || state.folders[0]).name;
    toast("Creating fast preview thumbnails...");
    const groups = await window.LocalHDD.handleDropItems(e.dataTransfer, activeName);
    let totalAdded = 0;
    groups.forEach(({ folderName, photos }) => {
      let folder = state.folders.find((f) => f.name.toLowerCase() === folderName.toLowerCase());
      if (!folder) { folder = { id: "fld_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5), name: folderName }; state.folders.push(folder); }
      photos.forEach((p) => { p.folderId = folder.id; });
      state.photos.push(...photos);
      state.activeFolderId = folder.id;
      totalAdded += photos.length;
    });
    renderAll();
    if (totalAdded) toast(`Imported ${totalAdded} photo(s) across ${groups.length} folder(s)!`);
  });

  // Bindings
  document.getElementById("btnAddJpg").onclick = () => document.getElementById("photoInput").click();
  document.getElementById("photoInput").onchange = async (e) => {
    toast("Generating fast preview thumbnails...");
    const loaded = await window.LocalHDD.loadFilesFromInput(e.target.files);
    e.target.value = "";
    loaded.forEach((p) => { p.folderId = state.activeFolderId; });
    state.photos.push(...loaded);
    renderAll();
    if (loaded.length) toast(`Added ${loaded.length} fast-preview photo(s)!`);
  };
  document.getElementById("btnClearPhotos").onclick = () => {
    state.photos = []; state.spreads.forEach((sp) => sp.layers.forEach((l) => { l.photoId = null; }));
    renderAll();
  };
  document.getElementById("btnNewFolder").onclick = () => {
    const nm = prompt("Folder name:"); if (!nm || !nm.trim()) return;
    const f = { id: "fld_" + Date.now(), name: nm.trim() }; state.folders.push(f); state.activeFolderId = f.id;
    renderFolders(); renderPhotos();
  };
  document.getElementById("inpThumbSize").oninput = (e) => {
    document.getElementById("photoGrid").style.setProperty("--thumb-size", e.target.value + "px");
    document.getElementById("valThumbSize").textContent = e.target.value + "px";
  };

  function bindPsdUpload(btnId, inpId, category) {
    document.getElementById(btnId).onclick = () => document.getElementById(inpId).click();
    document.getElementById(inpId).onchange = async (e) => {
      const files = Array.from(e.target.files || []); e.target.value = "";
      let added = 0, skipped = 0;
      const sigs = new Set(allByCat(category).map((t) => t.signature || window.LayoutEngine.templateSignature(t.slots)));
      for (const f of files) {
        try {
          const isPsd = /\.psd$/i.test(f.name);
          const tpl = isPsd
            ? await window.PsdTemplateImporter.importPsdFile(f, category)
            : await window.JpgTemplateAI.analyzeJpgToTemplate(f, state.gutterPct);
          tpl.category = category;
          tpl.signature = tpl.signature || window.LayoutEngine.templateSignature(tpl.slots);
          if (sigs.has(tpl.signature)) { skipped++; continue; }
          sigs.add(tpl.signature); state.customTemplates.unshift(tpl); added++;
        } catch (err) { toast("Import Error: " + err.message); }
      }
      if (added) { saveJson(LS_TPLS, state.customTemplates); renderTemplates(); }
      toast(`Saved ${added} unique template(s)` + (skipped ? ` • skipped ${skipped} duplicate(s)` : ""));
    };
  }
  bindPsdUpload("btnPsdSheets", "inpPsdSheets", "sheets");
  bindPsdUpload("btnPsdFirst", "inpPsdFirst", "firstPage");
  bindPsdUpload("btnPsdCover", "inpPsdCover", "cover");

  document.getElementById("btnAddBg").onclick = () => document.getElementById("inpBg").click();
  document.getElementById("inpBg").onchange = (e) => {
    Array.from(e.target.files || []).forEach((f) => {
      const fr = new FileReader();
      fr.onload = () => { state.backgrounds.unshift({ id: "bg_" + Date.now(), name: f.name, url: fr.result }); saveJson(LS_BGS, state.backgrounds); renderBackgrounds(); };
      fr.readAsDataURL(f);
    });
    e.target.value = "";
  };

  document.getElementById("btnAutoBuild").onclick = buildAlbum;
  document.getElementById("btnMoreDesigns").onclick = openMoreDesigns;
  document.getElementById("btnChangeBg").onclick = openBgModal;
  document.getElementById("btnCloseMore").onclick = () => document.getElementById("moreDesignsModal").classList.remove("open");
  document.getElementById("btnCloseBg").onclick = () => document.getElementById("bgModal").classList.remove("open");
  document.getElementById("btnCancelSwap").onclick = () => { state.swapSource = null; updateSwapBanner(); };

  document.getElementById("btnToggleLeft").onclick = () => document.getElementById("leftSidebar").classList.toggle("collapsed");
  document.getElementById("btnToggleRight").onclick = () => document.getElementById("rightSidebar").classList.toggle("collapsed");
  document.getElementById("inpGutter").oninput = (e) => { state.gutterPct = Number(e.target.value); document.getElementById("valGutter").textContent = state.gutterPct + "%"; renderSpread(); };

  document.getElementById("inpBright").oninput = (e) => updateLayer({ brightness: Number(e.target.value) });
  document.getElementById("inpContrast").oninput = (e) => updateLayer({ contrast: Number(e.target.value) });
  document.getElementById("inpWB").oninput = (e) => updateLayer({ wb: Number(e.target.value) });
  document.getElementById("inpSat").oninput = (e) => updateLayer({ saturate: Number(e.target.value) });
  document.getElementById("inpZoom").oninput = (e) => updateLayer({ zoom: Number(e.target.value) });
  document.getElementById("inpFit").onchange = (e) => updateLayer({ fit: e.target.value });
  document.getElementById("inpShape").onchange = (e) => updateLayer({ shape: e.target.value });
  document.getElementById("inpDissolve").oninput = (e) => updateLayer({ dissolve: Number(e.target.value) });
  document.getElementById("inpBorderW").oninput = (e) => updateLayer({ borderWidth: Number(e.target.value) });
  document.getElementById("inpBorderC").oninput = (e) => updateLayer({ borderColor: e.target.value });

  document.getElementById("ftZoomIn").onclick = () => { const sp = getSpread(); updateLayer({ zoom: Math.min(3.5, (sp.layers[state.selectedLayerIdx].zoom || 1) + 0.1) }); syncPhotoEditor(); };
  document.getElementById("ftZoomOut").onclick = () => { const sp = getSpread(); updateLayer({ zoom: Math.max(0.5, (sp.layers[state.selectedLayerIdx].zoom || 1) - 0.1) }); syncPhotoEditor(); };
  document.getElementById("ftRotate").onclick = () => { const sp = getSpread(); updateLayer({ rotate: ((sp.layers[state.selectedLayerIdx].rotate || 0) + 90) % 360 }); };
  document.getElementById("ftFlip").onclick = () => { const sp = getSpread(); updateLayer({ flipX: !sp.layers[state.selectedLayerIdx].flipX }); };
  document.getElementById("ftSwap").onclick = () => {
    state.swapSource = { spreadIdx: state.activeSpreadIdx, layerIdx: state.selectedLayerIdx };
    updateSwapBanner();
    toast("Swap mode ON — switch to ANY sheet & click target photo!");
  };
  document.getElementById("ftClear").onclick = () => { updateLayer({ photoId: null }); updateStats(); renderPhotos(); };

  document.getElementById("btnExportJPG").onclick = async () => {
    const sp = getSpread(); if (!sp) return toast("No active sheet to export.");
    toast("Exporting full-resolution 10,800 × 3,600 px (300 DPI) JPG...");
    const out = await window.ExportEngine.exportJPG(sp, state.photos, 1);
    toast(`Exported full quality ${out.width}×${out.height} px!`);
  };

  document.querySelectorAll("[data-ltab]").forEach((t) => {
    t.onclick = () => {
      document.querySelectorAll("[data-ltab]").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      ["photos", "templates", "bgs"].forEach((k) => { document.getElementById("lPanel_" + k).style.display = t.dataset.ltab === k ? "block" : "none"; });
    };
  });
  document.querySelectorAll("[data-rtab]").forEach((t) => {
    t.onclick = () => {
      document.querySelectorAll("[data-rtab]").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      ["edit", "layers"].forEach((k) => { document.getElementById("rPanel_" + k).style.display = t.dataset.rtab === k ? "block" : "none"; });
    };
  });

  renderAll();
})();
