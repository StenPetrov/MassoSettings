"use strict";

const symbols = {
  touchprobe: "M8 2h8v7l-4 3-4-3ZM12 12v5m0 0a2 2 0 1 0 .01 0M4 21h4m8 0h4",
  upload: "M12 16V3m-6 6 6-6 6 6M3 15v5q0 1 1 1h16q1 0 1-1v-5",
  setup: "M10 2h4l.7 2.7 2.1 1.2 2.7-.7 2 3.5-2 2v2.6l2 2-2 3.5-2.7-.7-2.1 1.2L14 22h-4l-.7-2.7-2.1-1.2-2.7.7-2-3.5 2-2v-2.6l-2-2 2-3.5 2.7.7 2.1-1.2Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  open: "M2 18V5q0-1 1-1h6l2 3h9v3M2 19l3-9h17l-3 9Z",
  print: "M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6ZM18 12h1",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3.1 3.1 0 1 1 5 2.4q-2 1-2 3M12 17v.2",
  inputs: "M10 4h10v16H10M2 12h13m-5-5 5 5-5 5",
  outputs: "M13 4H3v16h10M8 12h14m-5-5 5 5-5 5",
  tools: "M9 2h6v6l-1 2v9l-2 3-2-3v-9L9 8ZM10 14l4-3m-4 7 4-3M3 4v15m-2-2 2 2 2-2m14-11 2-2 2 2m-2-2v15",
  source: "M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h6",
  general: "M3 5h4m4 0h10M3 12h10m4 0h4M3 19h4m4 0h10M7 3h4v4H7ZM13 10h4v4h-4ZM7 17h4v4H7Z",
  homing: "M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9",
  spindle: "M6 2h12v11l-4 3h-4l-4-3ZM6 6h12M6 12h12M10 16v3h4v-3m-2 3v3",
  lubrication: "M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM9 15q0 3 3 3",
  toolchanger: "M4 3h6v6l-2 2v5H6v-5L4 9ZM14 3h6v6l-2 2v5h-2v-5l-2-2ZM4 20h16m-2-2 2 2-2 2M6 18l-2 2 2 2",
  autotoolzero: "M9 2h6v6l-3 3-3-3ZM12 11v4M7 15h10M4 18h16v4H4Z",
  multihead: "M2 4h5v9l-2.5 3L2 13ZM10 4h4v13l-2 3-2-3ZM17 4h5v9l-2.5 3-2.5-3ZM2 9h5m3 0h4m3 0h5",
  right: "M9 5l7 7-7 7",
  left: "M15 5l-7 7 7 7",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  external: "M8 5h11v11M19 5 5 19",
  check: "M4 12l5 5L20 6",
  lock: "M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  close: "M5 5l14 14M19 5 5 19",
  list: "M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11",
  offset: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v6m0 8v6M2 12h6m8 0h6",
};

function icon(name) {
  if (/^[xyzab]axis$/.test(name)) {
    return `<span class="axis-icon" aria-hidden="true">${name[0].toUpperCase()}</span>`;
  }
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name] || symbols.list}"/></svg>`;
}
