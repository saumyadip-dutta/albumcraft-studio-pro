// Fast Preview Proxy Engine + Original Full-Res Storage + Folder Drag-and-Drop (webkitGetAsEntry)
(function () {
  const IMAGE_EXT = /\.(jpe?g|png|webp|bmp)$/i;

  function makeFastThumb(file, maxSide = 480) {
    return new Promise((resolve) => {
      const origUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth, h = img.naturalHeight;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const tw = Math.max(1, Math.round(w * scale));
        const th = Math.max(1, Math.round(h * scale));
        const c = document.createElement("canvas");
        c.width = tw; c.height = th;
        c.getContext("2d").drawImage(img, 0, 0, tw, th);
        const thumbUrl = c.toDataURL("image/jpeg", 0.72);
        resolve({
          id: "ph_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
          name: file.name,
          url: thumbUrl,      // Ultra-fast lightweight proxy for ZERO-LAG editing & preview!
          origUrl,            // Original full-resolution image used ONLY on 300 DPI Export!
          width: w,
          height: h,
          orientation: w >= h ? "H" : "V",
          used: false
        });
      };
      img.onerror = () => { URL.revokeObjectURL(origUrl); resolve(null); };
      img.src = origUrl;
    });
  }

  async function loadFilesFromInput(fileList) {
    const arr = Array.from(fileList || []).filter((f) => IMAGE_EXT.test(f.name));
    const results = [];
    // Process in small batches so UI stays super responsive even with 200+ photos
    for (let i = 0; i < arr.length; i += 6) {
      const batch = arr.slice(i, i + 6);
      const done = await Promise.all(batch.map((f) => makeFastThumb(f)));
      results.push(...done.filter(Boolean));
    }
    return results;
  }

  // Recursive Drag & Drop folder reader (preserves exact folder names!)
  async function readEntryRecursive(entry, folderName, outMap) {
    if (entry.isFile) {
      if (!IMAGE_EXT.test(entry.name)) return;
      const file = await new Promise((res, rej) => entry.file(res, rej));
      if (!outMap[folderName]) outMap[folderName] = [];
      outMap[folderName].push(file);
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      const entries = [];
      while (true) {
        const chunk = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!chunk.length) break;
        entries.push(...chunk);
      }
      for (const child of entries) {
        await readEntryRecursive(child, entry.name, outMap);
      }
    }
  }

  async function handleDropItems(dataTransfer, fallbackFolderName) {
    const outMap = {};
    const items = Array.from(dataTransfer.items || []);
    const hasEntries = items.some((it) => typeof it.webkitGetAsEntry === "function");
    if (hasEntries) {
      for (const it of items) {
        const entry = it.webkitGetAsEntry && it.webkitGetAsEntry();
        if (entry) await readEntryRecursive(entry, entry.isDirectory ? entry.name : fallbackFolderName, outMap);
      }
    } else {
      const files = Array.from(dataTransfer.files || []).filter((f) => IMAGE_EXT.test(f.name));
      if (files.length) outMap[fallbackFolderName] = files;
    }
    const loadedFolders = [];
    for (const [fName, files] of Object.entries(outMap)) {
      const photos = await loadFilesFromInput(files);
      if (photos.length) loadedFolders.push({ folderName: fName, photos });
    }
    return loadedFolders;
  }

  window.LocalHDD = { loadFilesFromInput, handleDropItems };
})();
