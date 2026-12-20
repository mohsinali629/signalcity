const paths = {
  city: '<path d="M3 21h18M5 20V9l5-2v13m3 0V3l6 3v14M7 12v1m0 2v1m9-9v2m0 3v2"/>',
  topology:
    '<rect x="8.5" y="2" width="7" height="5" rx="1"/><path d="M12 7v5m-8 4v-4h16v4"/><rect x="1" y="16" width="6" height="5" rx="1"/><rect x="17" y="16" width="6" height="5" rx="1"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3"/>',
  book: '<path d="M3 4c3-1 6-1 9 2 3-3 6-3 9-2v15c-3-1-6-1-9 2-3-3-6-3-9-2zM12 6v15"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 2.5M12 17h.01"/>',
  sliders:
    '<path d="M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  focus:
    '<path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="4"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
  timeline: '<path d="M3 6h18M3 12h11M3 18h15"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  back: '<path d="m17 5-10 7 10 7zM4 5v14"/>',
  next: '<path d="m7 5 10 7-10 7zM20 5v14"/>',
  replay: '<path d="M3 10a9 9 0 1 1 1.7 8M3 4v6h6"/>',
  steps: '<path d="M3 18h6v-6h6V6h6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="2.5"/>',
  terminal: '<path d="m4 6 6 6-6 6m9-1h7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  laptop:
    '<rect x="4" y="4" width="16" height="12" rx="1.5"/><path d="m4 16-2 4h20l-2-4"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  rack: '<rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 7h.1M7 17.5h.1m5-10h5m-5 10h5"/>',
}
export const icon = (name) =>
  '<svg aria-hidden="true" class="ico" viewBox="0 0 24 24">' +
  (paths[name] || paths.cpu) +
  '</svg>'
export function icons(root = document) {
  root
    .querySelectorAll('i[data-icon]')
    .forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
}
