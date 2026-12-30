// Local-First HDD storage loader + Sample Generator
(function () {
  const IMAGE_EXT = /\.(jpe?g|png|webp|bmp)$/i;

  function readImageMeta(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({
          id: "ph_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
          name: file.name,
          url,
          width: img.naturalWidth,
          height: img.naturalHeight,
          orientation: img.naturalWidth >= img.naturalHeight ? "H" : "V",
          used: false
        });
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async function pickLocalFolder() {
    if (!window.showDirectoryPicker) return { supported: false, photos: [] };
    const dirHandle = await window.showDirectoryPicker({ mode: "read" });
    const files = [];
    for await (const entry of dirHandle.values()) {
      if (entry.kind === "file" && IMAGE_EXT.test(entry.name)) {
        files.push(await entry.getFile());
      }
    }
    const photos = (await Promise.all(files.map(readImageMeta))).filter(Boolean);
    return { supported: true, folderName: dirHandle.name, photos };
  }

  async function loadFilesFromInput(fileList) {
    const arr = Array.from(fileList || []).filter((f) => IMAGE_EXT.test(f.name));
    return (await Promise.all(arr.map(readImageMeta))).filter(Boolean);
  }

  function createSamplePhotos(count = 28) {
    const themes = [
      ["#3a1c71", "#d76d77", "Bride & Groom"],
      ["#134e5e", "#71b280", "Mandap Ritual"],
      ["#42275a", "#734b6d", "Bridal Portrait"],
      ["#283048", "#859398", "Groom Entry"],
      ["#603813", "#b29f94", "Ring Ceremony"],
      ["#0f2027", "#2c5364", "Reception Stage"],
      ["#642b73", "#c6426e", "Haldi Moments"],
      ["#1d4350", "#a43931", "Sindoor Daan"]
    ];
    return Array.from({ length: count }, (_, i) => {
      const [c1, c2, label] = themes[i % themes.length];
      const o = i % 3 === 0 ? "V" : "H";
      const w = o === "H" ? 1200 : 800;
      const h = o === "H" ? 800 : 1200;
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>
        <defs><linearGradient id='g${i}' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/>
        </linearGradient></defs>
        <rect width='${w}' height='${h}' fill='url(#g${i})'/>
        <circle cx='${w*0.5}' cy='${h*0.42}' r='${Math.min(w,h)*0.16}' fill='rgba(255,255,255,0.16)'/>
        <text x='50%' y='58%' text-anchor='middle' fill='#fff' font-family='sans-serif' font-size='${Math.round(Math.min(w,h)*0.055)}' font-weight='700'>${label} #${i+1}</text>
        <text x='50%' y='67%' text-anchor='middle' fill='rgba(255,255,255,0.78)' font-family='sans-serif' font-size='${Math.round(Math.min(w,h)*0.032)}'>${o === "H" ? "Horizontal" : "Vertical"}</text>
      </svg>`;
      return {
        id: "sample_" + i,
        name: `${label}_${i+1}.svg`,
        url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
        width: w,
        height: h,
        orientation: o,
        used: false
      };
    });
  }

  window.LocalHDD = { pickLocalFolder, loadFilesFromInput, createSamplePhotos };
})();
