// Auto-Sync H/V Orientation Matching Engine
(function () {
  function autoFillSpread(spread, photos, template) {
    const unusedH = photos.filter((p) => !p.used && p.orientation === "H");
    const unusedV = photos.filter((p) => !p.used && p.orientation === "V");
    const fallbackPool = () => photos.filter((p) => !p.used);

    spread.slotState = template.slots.map((slot) => {
      let chosen = null;
      if (slot.orientation === "H" && unusedH.length) chosen = unusedH.shift();
      else if (slot.orientation === "V" && unusedV.length) chosen = unusedV.shift();
      else {
        const fb = fallbackPool();
        if (fb.length) {
          chosen = fb[0];
          const hi = unusedH.indexOf(chosen);
          if (hi >= 0) unusedH.splice(hi, 1);
          const vi = unusedV.indexOf(chosen);
          if (vi >= 0) unusedV.splice(vi, 1);
        }
      }
      if (chosen) chosen.used = true;
      return {
        photoId: chosen ? chosen.id : null,
        zoom: 1,
        panX: 0,
        panY: 0,
        rotate: 0,
        opacity: 1,
        radius: 0,
        blend: "normal"
      };
    });
    return spread;
  }

  window.AutoSyncEngine = { autoFillSpread };
})();
