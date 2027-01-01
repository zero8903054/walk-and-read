// Shared artwork is independent of the saved route and badge identifiers.
function stationArt(stop,route=currentArea==="kaga"?currentKagaRoute:"shimokita") {
  const distinct=ICON_DATA.placeIcons?.[route]?.[stop?.id];
  if (distinct && [...stationIndex.values()].some(ref=>ref.route===route && ref.key===stopIdentity(stop))) {
    return distinct;
  }
  return stop?.lmKey || "lm0";
}
function stationPicture(stop) {
  return sfcLandmarkUrls[stationArt(stop)] || sfcLandmarkUrls.lm0;
}

// Opaque enamel faces with a white return and a black keyline, like the house eaves.
function inkSymbol(body,kind="") {
  return '<svg class="ink-symbol '+kind+'" width="24" height="24" viewBox="0 0 24 24" '+
    'stroke="#100e0b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" '+
    'fill="#f7bc21" aria-hidden="true" focusable="false">'+body+'</svg>';
}
function deckMark(icon) {
  const shape=tapeSymbols[icon];
  const fill=icon==="record"?"#ff624c":"#f7bc21";
  return inkSymbol('<g transform="translate(.2 0) scale(.95 .91)">'+
    '<path d="'+shape+'" fill="white" transform="translate(1 1.9)"/>'+
    '<path d="'+shape+'" fill="'+fill+'"/></g>',"deck-mark");
}
function wayMark(dir) {
  const angle=({back:180,down:90,up:270})[dir] || 0;
  return inkSymbol('<g transform="rotate('+angle+' 12 12)">'+
    '<path fill="white" d="M2 10h10V4l10 9-10 9v-6H2Z"/>'+
    '<path d="M2 8h10V2l10 9-10 9v-6H2Z"/></g>',"way-mark");
}
function closeMark() {
  return inkSymbol('<path d="M4 7 7 4l5 5 5-5 3 3-5 5 5 5-3 3-5-5-5 5-3-3 5-5Z"/>',"close-mark");
}
function skyIcon(theme) {
  const orb='<circle cx="12" cy="12" r="5.7"/>';
  const sun=orb+'<path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.7 1.7m12.6 12.6L20 20M4 20l1.7-1.7M18.3 5.7 20 4"/>';
  const cloud='<path fill="#fff" d="M6 16a4 4 0 0 1-.5-8 6 6 0 0 1 11.7.7A3.7 3.7 0 1 1 18 16Z"/>';
  const flake='<path d="M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>';
  const icons={
    sun,day:'<circle cx="15.5" cy="9" r="6"/><g transform="translate(0 6) scale(.83)">'+cloud+'</g>',
    night:'<path d="M21 15A10 10 0 0 1 9.5 2a9.8 9.8 0 1 0 11.5 13Z"/>'+
      '<path fill="white" stroke-width="1.4" d="m17 2 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>',
    dusk:'<path d="M5 15a7 7 0 0 1 14 0ZM12 2v3M3 6l2 2m14 0 2-2"/>'+
      '<path fill="white" d="M2 15h20l-2 3H4Z"/><path d="M7 21h10"/>',
    cloud:'<path d="M6 12a5 5 0 0 1 9-5 4.5 4.5 0 1 1 2 8Z"/><g transform="translate(-.2 6) scale(.91)">'+cloud+'</g>',
    rain:cloud+'<path d="m6 18-1 3m7-3-1 4m7-4-1 3" stroke-width="3"/>'+
      '<path d="m6 18-1 3m7-3-1 4m7-4-1 3" stroke="#ffbe1b" stroke-width="1.6"/>',
    snow:'<g fill="none">'+flake+'</g><path d="m12 8 3.7 2v4L12 16l-3.7-2v-4Z"/>',
    auto:'<circle cx="12" cy="12" r="9.6" fill="white"/><path d="M12 2.4a9.6 9.6 0 0 1 0 19.2Z"/>'+
      '<path d="m7 17 5-11 5 11m-8.5-3.5h7" fill="none" stroke-width="2.3"/>'
  };
  return inkSymbol(icons[theme]||sun,"sky-mark");
}
