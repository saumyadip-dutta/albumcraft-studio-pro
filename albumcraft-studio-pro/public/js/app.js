(function () {
  const templates = window.ALBUM_TEMPLATES;
  const state = {
    photos: window.LocalHDD.createSamplePhotos(),
    spreads: [
      { id: "sp_0", name: "Cover Page", templateId: "cover_royal", bgColor: "#1a171c", slotState: [{ photoId: null }, { photoId: null }], coverTitle: "ROYAL WEDDING ALBUM", coverSubtitle: "MEMORIES FOREVER" },
      { id: "sp_1", name: "Spread 01", templateId: "tpl_02", bgColor: "#181c24", slotState: [] },
      { id: "sp_2", name: "Spread 02", templateId: "tpl_05", bgColor: "#161922", slotState: [] }
    ],
    activeSpreadIdx: 1,
    selectedSlotIdx: null,
    swapSourceIdx: null,
    sessionSec: 0,
    authToken: localStorage.getItem("ac_token") || null,
    user: JSON.parse(localStorage.getItem("ac_user") || "null")
  };

  function getActiveSpread() { return state.spreads[state.activeSpreadIdx]; }
  function getTemplate(id) { return templates.find((t) => t.id === id) || templates[1]; }

  function ensureSlotState(spread) {
    const tpl = getTemplate(spread.templateId);
    while (spread.slotState.length < tpl.slots.length) {
      spread.slotState.push({ photoId: null, zoom: 1, panX: 0, panY: 0, rotate: 0, opacity: 1, radius: 0, blend: "normal" });
    }
    spread.slotState.length = tpl.slots.length;
  }

  // Initial Auto-Sync for Spread 01 & 02 so user sees live demo immediately
  ensureSlotState(state.spreads[0]);
  window.AutoSyncEngine.autoFillSpread(state.spreads[1], state.photos, getTemplate("tpl_02"));
  window.AutoSyncEngine.autoFillSpread(state.spreads[2], state.photos, getTemplate("tpl_05"));

  function renderPhotos() {
    const container = document.getElementById("photoGrid");
    container.innerHTML = "";
    state.photos.forEach((p) => {
      const card = document.createElement("div");
      card.className = "photo-card" + (p.used ? " used" : "");
      card.innerHTML = `<img src="${p.url}" alt="${p.name}" /><span class="photo-tag ${p.orientation}">${p.orientation}</span>`;
      card.title = `${p.name} (${p.orientation})`;
      card.onclick = () => assignPhotoToSelected(p.id);
      container.appendChild(card);
    });
    document.getElementById("photoCount").textContent = `${state.photos.length} photos`;
  }

  function renderTemplates() {
    const container = document.getElementById("templateGrid");
    const activeTplId = getActiveSpread().templateId;
    container.innerHTML = "";
    templates.forEach((t) => {
      const card = document.createElement("div");
      card.className = "tpl-card" + (t.id === activeTplId ? " active" : "");
      const boxes = t.slots.map((s) => `<span style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%"></span>`).join("");
      card.innerHTML = `<div class="tpl-mini">${boxes}</div><div class="tpl-name">${t.name}</div>`;
      card.onclick = () => applyTemplate(t.id);
      container.appendChild(card);
    });
  }

  function renderSpread() {
    const spread = getActiveSpread();
    ensureSlotState(spread);
    const tpl = getTemplate(spread.templateId);
    const canvas = document.getElementById("spreadCanvas");
    canvas.innerHTML = `<div class="spread-bg" style="background:${spread.bgColor}"></div><div class="safe-zone"></div><div class="spread-crease"></div>`;

    if (tpl.isCover) {
      const overlay = document.createElement("div");
      overlay.className = "cover-title-overlay";
      overlay.innerHTML = `<h1>${spread.coverTitle || "ROYAL WEDDING ALBUM"}</h1><p>${spread.coverSubtitle || "36×12 INCH • 300 DPI"}</p>`;
      canvas.appendChild(overlay);
    }

    tpl.slots.forEach((slot, idx) => {
      const st = spread.slotState[idx];
      const div = document.createElement("div");
      div.className = "slot" + (state.selectedSlotIdx === idx ? " selected" : "");
      div.style.left = slot.x + "%";
      div.style.top = slot.y + "%";
      div.style.width = slot.w + "%";
      div.style.height = slot.h + "%";
      div.style.borderRadius = (st.radius || 0) + "px";

      const photo = state.photos.find((p) => p.id === st.photoId);
      if (photo) {
        const img = document.createElement("img");
        img.src = photo.url;
        img.style.opacity = st.opacity ?? 1;
        img.style.mixBlendMode = st.blend || "normal";
        img.style.transform = `translate(${st.panX || 0}%, ${st.panY || 0}%) scale(${st.zoom || 1}) rotate(${st.rotate || 0}deg)`;
        div.appendChild(img);
      } else {
        div.innerHTML = `<span class="slot-empty-label">${slot.orientation} SLOT ${idx + 1}</span>`;
      }

      div.onclick = (e) => {
        e.stopPropagation();
        if (state.swapSourceIdx !== null && state.swapSourceIdx !== idx) {
          const tmp = spread.slotState[state.swapSourceIdx];
          spread.slotState[state.swapSourceIdx] = spread.slotState[idx];
          spread.slotState[idx] = tmp;
          state.swapSourceIdx = null;
          state.selectedSlotIdx = idx;
          renderSpread();
          syncInspector();
          return;
        }
        state.selectedSlotIdx = idx;
        renderSpread();
        syncInspector();
      };
      canvas.appendChild(div);
    });

    document.getElementById("spreadTitle").textContent = `${spread.name} — ${tpl.name}`;
    document.getElementById("floatingToolbar").classList.toggle("visible", state.selectedSlotIdx !== null);
  }

  function renderSpreadStrip() {
    const strip = document.getElementById("bottomStrip");
    strip.innerHTML = "";
    state.spreads.forEach((sp, i) => {
      const btn = document.createElement("div");
      btn.className = "spread-thumb" + (i === state.activeSpreadIdx ? " active" : "");
      btn.innerHTML = `<span>${sp.name}</span>`;
      btn.onclick = () => {
        state.activeSpreadIdx = i;
        state.selectedSlotIdx = null;
        renderAll();
      };
      strip.appendChild(btn);
    });
    const add = document.createElement("button");
    add.className = "btn";
    add.textContent = "+ Add Spread";
    add.onclick = () => {
      const n = state.spreads.length;
      const newSp = { id: "sp_" + Date.now(), name: `Spread ${String(n).padStart(2, "0")}`, templateId: "tpl_01", bgColor: "#161922", slotState: [] };
      ensureSlotState(newSp);
      state.spreads.push(newSp);
      state.activeSpreadIdx = state.spreads.length - 1;
      state.selectedSlotIdx = null;
      renderAll();
    };
    strip.appendChild(add);
  }

  function assignPhotoToSelected(photoId) {
    const spread = getActiveSpread();
    if (state.selectedSlotIdx === null) {
      const emptyIdx = spread.slotState.findIndex((s) => !s.photoId);
      if (emptyIdx === -1) return alert("Select a slot on the canvas first.");
      state.selectedSlotIdx = emptyIdx;
    }
    spread.slotState[state.selectedSlotIdx].photoId = photoId;
    const p = state.photos.find((x) => x.id === photoId);
    if (p) p.used = true;
    renderAll();
  }

  function applyTemplate(tplId) {
    const spread = getActiveSpread();
    spread.templateId = tplId;
    ensureSlotState(spread);
    state.selectedSlotIdx = null;
    renderAll();
  }

  function syncInspector() {
    const spread = getActiveSpread();
    const st = state.selectedSlotIdx !== null ? spread.slotState[state.selectedSlotIdx] : null;
    document.getElementById("inpZoom").value = st ? st.zoom || 1 : 1;
    document.getElementById("inpPanX").value = st ? st.panX || 0 : 0;
    document.getElementById("inpPanY").value = st ? st.panY || 0 : 0;
    document.getElementById("inpRotate").value = st ? st.rotate || 0 : 0;
    document.getElementById("inpOpacity").value = st ? st.opacity ?? 1 : 1;
    document.getElementById("inpRadius").value = st ? st.radius || 0 : 0;
    document.getElementById("inpBlend").value = st ? st.blend || "normal" : "normal";
  }

  function updateSelected(patch) {
    if (state.selectedSlotIdx === null) return;
    Object.assign(getActiveSpread().slotState[state.selectedSlotIdx], patch);
    renderSpread();
  }

  function renderAll() {
    renderPhotos();
    renderTemplates();
    renderSpread();
    renderSpreadStrip();
    syncInspector();
  }

  // Bind Inspector controls
  document.getElementById("inpZoom").oninput = (e) => updateSelected({ zoom: Number(e.target.value) });
  document.getElementById("inpPanX").oninput = (e) => updateSelected({ panX: Number(e.target.value) });
  document.getElementById("inpPanY").oninput = (e) => updateSelected({ panY: Number(e.target.value) });
  document.getElementById("inpRotate").oninput = (e) => updateSelected({ rotate: Number(e.target.value) });
  document.getElementById("inpOpacity").oninput = (e) => updateSelected({ opacity: Number(e.target.value) });
  document.getElementById("inpRadius").oninput = (e) => updateSelected({ radius: Number(e.target.value) });
  document.getElementById("inpBlend").onchange = (e) => updateSelected({ blend: e.target.value });

  // Floating Toolbar actions
  document.getElementById("ftZoomIn").onclick = () => {
    const st = getActiveSpread().slotState[state.selectedSlotIdx];
    updateSelected({ zoom: Math.min(3, (st.zoom || 1) + 0.1) });
    syncInspector();
  };
  document.getElementById("ftZoomOut").onclick = () => {
    const st = getActiveSpread().slotState[state.selectedSlotIdx];
    updateSelected({ zoom: Math.max(0.5, (st.zoom || 1) - 0.1) });
    syncInspector();
  };
  document.getElementById("ftRotate").onclick = () => {
    const st = getActiveSpread().slotState[state.selectedSlotIdx];
    updateSelected({ rotate: ((st.rotate || 0) + 90) % 360 });
    syncInspector();
  };
  document.getElementById("ftSwap").onclick = () => {
    state.swapSourceIdx = state.selectedSlotIdx;
    alert("Click another slot on the spread to swap photos.");
  };
  document.getElementById("ftClear").onclick = () => {
    updateSelected({ photoId: null, zoom: 1, panX: 0, panY: 0, rotate: 0 });
    renderAll();
  };

  // Top Actions
  document.getElementById("btnLoadFolder").onclick = async () => {
    try {
      const res = await window.LocalHDD.pickLocalFolder();
      if (!res.supported) {
        document.getElementById("fileInputFallback").click();
        return;
      }
      if (res.photos.length) {
        state.photos = res.photos;
        renderPhotos();
      }
    } catch {
      // User cancelled picker
    }
  };
  document.getElementById("fileInputFallback").onchange = async (e) => {
    const loaded = await window.LocalHDD.loadFilesFromInput(e.target.files);
    if (loaded.length) {
      state.photos = loaded;
      renderPhotos();
    }
  };
  document.getElementById("btnAutoSync").onclick = () => {
    const sp = getActiveSpread();
    window.AutoSyncEngine.autoFillSpread(sp, state.photos, getTemplate(sp.templateId));
    renderAll();
  };
  document.getElementById("btnExportJPG").onclick = async () => {
    const sp = getActiveSpread();
    const out = await window.ExportEngine.exportJPG(sp, getTemplate(sp.templateId), state.photos, 1);
    alert(`Exported ${out.width}×${out.height} px (36×12" @ 300 DPI) JPG!`);
  };
  document.getElementById("btnExportPSD").onclick = () => {
    const sp = getActiveSpread();
    window.ExportEngine.exportPSDMetadata(sp, getTemplate(sp.templateId), state.photos);
  };

  // Tabs
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.tab;
      document.getElementById("panelPhotos").style.display = target === "photos" ? "block" : "none";
      document.getElementById("panelTemplates").style.display = target === "templates" ? "block" : "none";
    };
  });

  // Swatches
  document.querySelectorAll(".swatch").forEach((sw) => {
    sw.onclick = () => {
      getActiveSpread().bgColor = sw.dataset.color;
      renderSpread();
    };
  });

  // Session timer
  setInterval(() => {
    state.sessionSec++;
    const m = String(Math.floor(state.sessionSec / 60)).padStart(2, "0");
    const s = String(state.sessionSec % 60).padStart(2, "0");
    document.getElementById("sessionTimer").textContent = `Session ${m}:${s}`;
  }, 1000);

  // Admin modal (connected to backend API when running under Node server)
  document.getElementById("btnAdmin").onclick = async () => {
    document.getElementById("adminModal").classList.add("open");
    await refreshAdminTable();
  };
  document.getElementById("btnCloseAdmin").onclick = () => {
    document.getElementById("adminModal").classList.remove("open");
  };

  async function refreshAdminTable() {
    const body = document.getElementById("adminUsersBody");
    const note = document.getElementById("adminApiNote");
    if (!state.authToken) {
      note.textContent = "Demo mode: start the Node.js backend (`npm start`) and sign in as Admin for live approval & session sync.";
      body.innerHTML = `
        <tr><td>Studio Admin</td><td>admin@albumcraft.local</td><td><span class="status-pill status-approved">approved</span></td><td>Active Now</td></tr>
        <tr><td>Demo Designer</td><td>designer@studio.local</td><td><span class="status-pill status-pending">pending</span></td><td>Awaiting Approval</td></tr>`;
      return;
    }
    try {
      const res = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + state.authToken } });
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      note.textContent = `Live Backend Connected • ${data.users.length} users • ${data.sessions.length} recent sessions`;
      body.innerHTML = data.users.map((u) => `
        <tr>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td><span class="status-pill status-${u.status}">${u.status}</span></td>
          <td>${u.role === "admin" ? "Primary Admin" : `<button class="btn btn-ok" onclick="window.setUserStatus('${u.id}','approved')">Approve</button> <button class="btn btn-danger" onclick="window.setUserStatus('${u.id}','suspended')">Suspend</button>`}</td>
        </tr>`).join("");
    } catch {
      note.textContent = "Offline / Backend unreachable — showing local preview.";
    }
  }

  window.setUserStatus = async (id, status) => {
    if (!state.authToken) return;
    await fetch(`/api/admin/users/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.authToken },
      body: JSON.stringify({ status })
    });
    refreshAdminTable();
  };

  renderAll();
})();
