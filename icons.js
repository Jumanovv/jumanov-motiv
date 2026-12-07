/* =========================================================
   IKONKALAR TO'PLAMI
   Sayt (kartochkalar) va admin panel ikkalasi ham ishlatadi.
   ========================================================= */
(function () {
  // Har bir ikonka — 24x24 SVG ichidagi chiziqlar
  const paths = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    hourglass: '<path d="M6 2h12M6 22h12M7 2c0 5 10 5 10 10S7 17 7 22M17 2c0 5-10 5-10 10s10 5 10 10"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-1.5 2-2 3.5-2 5-1-1-2-2-2.5-4C8 9 5 11 5 15c0 4 3 7 7 7z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    mountain: '<path d="M3 20l6-10 4 6 3-4 5 8z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  };

  // Admin panelda ko'rinadigan o'zbekcha nomlar
  window.ICON_LABELS = {
    clock: "Soat", target: "Nishon", hourglass: "Qum soat", dumbbell: "Gantel",
    shield: "Qalqon", rocket: "Raketa", star: "Yulduz", heart: "Yurak",
    flame: "Olov", book: "Kitob", mountain: "Tog'", bolt: "Chaqmoq",
  };

  window.ICONS = {};
  for (const key in paths) {
    window.ICONS[key] =
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`;
  }
})();
