// 32 Built-in 36x12 inch (3:1 ratio) Wedding Album Spread Templates + Cover Page
// Coordinates are percentages [x, y, w, h] with orientation hint 'H' (landscape) or 'V' (portrait).
(function () {
  const mk = (x, y, w, h, o) => ({ x, y, w, h, orientation: o });

  const COVER_TEMPLATE = {
    id: "cover_royal",
    name: "Cover Page (Royal)",
    isCover: true,
    slots: [
      mk(0, 0, 50, 100, "H"),
      mk(50, 0, 50, 100, "H")
    ]
  };

  const TEMPLATES = [
    COVER_TEMPLATE,
    { id: "tpl_01", name: "Classic 2-Full", slots: [mk(2, 4, 46, 92, "H"), mk(52, 4, 46, 92, "H")] },
    { id: "tpl_02", name: "Hero Left + 2 Right", slots: [mk(2, 4, 52, 92, "H"), mk(56, 4, 42, 44, "H"), mk(56, 52, 42, 44, "H")] },
    { id: "tpl_03", name: "2 Left + Hero Right", slots: [mk(2, 4, 42, 44, "H"), mk(2, 52, 42, 44, "H"), mk(46, 4, 52, 92, "H")] },
    { id: "tpl_04", name: "Trio Balanced", slots: [mk(2, 6, 30, 88, "V"), mk(35, 6, 30, 88, "V"), mk(68, 6, 30, 88, "V")] },
    { id: "tpl_05", name: "Cinema 4-Grid", slots: [mk(2, 4, 47, 44, "H"), mk(51, 4, 47, 44, "H"), mk(2, 52, 47, 44, "H"), mk(51, 52, 47, 44, "H")] },
    { id: "tpl_06", name: "Panorama Center", slots: [mk(2, 6, 18, 88, "V"), mk(22, 6, 56, 88, "H"), mk(80, 6, 18, 88, "V")] },
    { id: "tpl_07", name: "Editorial 5-Mix", slots: [mk(2, 4, 34, 92, "V"), mk(38, 4, 29, 44, "H"), mk(69, 4, 29, 44, "H"), mk(38, 52, 29, 44, "H"), mk(69, 52, 29, 44, "H")] },
    { id: "tpl_08", name: "Gallery 6-Strip", slots: [mk(2, 5, 15, 90, "V"), mk(18, 5, 15, 90, "V"), mk(34, 5, 32, 90, "H"), mk(67, 5, 15, 90, "V"), mk(83, 5, 15, 90, "V")] },
    { id: "tpl_09", name: "Full Bleed Solo", slots: [mk(0, 0, 100, 100, "H")] },
    { id: "tpl_10", name: "Portrait Quartet", slots: [mk(4, 5, 21, 90, "V"), mk(27, 5, 21, 90, "V"), mk(52, 5, 21, 90, "V"), mk(75, 5, 21, 90, "V")] },
    { id: "tpl_11", name: "Asymmetric 4-Left", slots: [mk(2, 4, 45, 92, "H"), mk(49, 4, 24, 92, "V"), mk(75, 4, 23, 44, "H"), mk(75, 52, 23, 44, "H")] },
    { id: "tpl_12", name: "Asymmetric 4-Right", slots: [mk(2, 4, 23, 44, "H"), mk(2, 52, 23, 44, "H"), mk(27, 4, 24, 92, "V"), mk(53, 4, 45, 92, "H")] },
    { id: "tpl_13", name: "Diamond Split 3", slots: [mk(3, 6, 44, 88, "H"), mk(52, 10, 21, 80, "V"), mk(75, 10, 22, 80, "V")] },
    { id: "tpl_14", name: "Storyline 6-Grid", slots: [mk(2, 4, 31, 44, "H"), mk(34.5, 4, 31, 44, "H"), mk(67, 4, 31, 44, "H"), mk(2, 52, 31, 44, "H"), mk(34.5, 52, 31, 44, "H"), mk(67, 52, 31, 44, "H")] },
    { id: "tpl_15", name: "Magazine Duo", slots: [mk(4, 10, 42, 80, "H"), mk(54, 10, 42, 80, "H")] },
    { id: "tpl_16", name: "Royal Border 1+2", slots: [mk(3, 6, 56, 88, "H"), mk(62, 6, 17, 88, "V"), mk(80, 6, 17, 88, "V")] },
    { id: "tpl_17", name: "Filmstrip 5", slots: [mk(2, 12, 18, 76, "V"), mk(21.5, 12, 18, 76, "V"), mk(41, 12, 18, 76, "V"), mk(60.5, 12, 18, 76, "V"), mk(80, 12, 18, 76, "V")] },
    { id: "tpl_18", name: "Top Hero + 3", slots: [mk(2, 4, 96, 46, "H"), mk(2, 54, 30.6, 42, "H"), mk(34.7, 54, 30.6, 42, "H"), mk(67.4, 54, 30.6, 42, "H")] },
    { id: "tpl_19", name: "3 Top + Bottom Hero", slots: [mk(2, 4, 30.6, 42, "H"), mk(34.7, 4, 30.6, 42, "H"), mk(67.4, 4, 30.6, 42, "H"), mk(2, 50, 96, 46, "H")] },
    { id: "tpl_20", name: "Mosaic 7", slots: [mk(2, 4, 24, 92, "V"), mk(28, 4, 22, 44, "H"), mk(28, 52, 22, 44, "H"), mk(52, 4, 22, 44, "H"), mk(52, 52, 22, 44, "H"), mk(76, 4, 22, 44, "H"), mk(76, 52, 22, 44, "H")] },
    { id: "tpl_21", name: "Minimal Inset Left", slots: [mk(4, 8, 42, 84, "H"), mk(50, 4, 48, 92, "H")] },
    { id: "tpl_22", name: "Minimal Inset Right", slots: [mk(2, 4, 48, 92, "H"), mk(54, 8, 42, 84, "H")] },
    { id: "tpl_23", name: "Portrait Focus 3", slots: [mk(2, 4, 24, 92, "V"), mk(28, 4, 44, 92, "H"), mk(74, 4, 24, 92, "V")] },
    { id: "tpl_24", name: "Classic 4-Stack", slots: [mk(2, 4, 46, 44, "H"), mk(2, 52, 46, 44, "H"), mk(52, 4, 46, 44, "H"), mk(52, 52, 46, 44, "H")] },
    { id: "tpl_25", name: "Left Bleed + 3", slots: [mk(0, 0, 50, 100, "H"), mk(53, 5, 44, 43, "H"), mk(53, 52, 21, 43, "V"), mk(76, 52, 21, 43, "V")] },
    { id: "tpl_26", name: "3 Left + Right Bleed", slots: [mk(3, 5, 21, 43, "V"), mk(26, 5, 21, 43, "V"), mk(3, 52, 44, 43, "H"), mk(50, 0, 50, 100, "H")] },
    { id: "tpl_27", name: "Grand Center Duo", slots: [mk(10, 10, 38, 80, "H"), mk(52, 10, 38, 80, "H")] },
    { id: "tpl_28", name: "Compact 8-Grid", slots: [mk(2, 4, 22.5, 44, "H"), mk(26.5, 4, 22.5, 44, "H"), mk(51, 4, 22.5, 44, "H"), mk(75.5, 4, 22.5, 44, "H"), mk(2, 52, 22.5, 44, "H"), mk(26.5, 52, 22.5, 44, "H"), mk(51, 52, 22.5, 44, "H"), mk(75.5, 52, 22.5, 44, "H")] },
    { id: "tpl_29", name: "V-H-H-V Frame", slots: [mk(2, 5, 19, 90, "V"), mk(23, 5, 26, 90, "H"), mk(51, 5, 26, 90, "H"), mk(79, 5, 19, 90, "V")] },
    { id: "tpl_30", name: "Spotlight + Strip", slots: [mk(2, 4, 62, 92, "H"), mk(66, 4, 32, 28, "H"), mk(66, 36, 32, 28, "H"), mk(66, 68, 32, 28, "H")] },
    { id: "tpl_31", name: "Wide Trio", slots: [mk(2, 8, 31, 84, "H"), mk(34.5, 8, 31, 84, "H"), mk(67, 8, 31, 84, "H")] },
    { id: "tpl_32", name: "Couple Dual Vertical", slots: [mk(8, 6, 36, 88, "V"), mk(56, 6, 36, 88, "V")] }
  ];

  window.ALBUM_TEMPLATES = TEMPLATES;
})();
