"use strict";

const $ = selector => document.querySelector(selector);
const escapeText = text => String(text == null ? "" : text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const display = text => escapeText(text) || "—";
const sections = {
  general: ["General Settings", "general-settings"],
  homing: ["Homing", "homing-settings"],
  spindle: ["Main Spindle", "main-spindle-settings"],
  mainspindle: ["Main Spindle", "main-spindle-settings"],
  lubrication: ["Lubrication", "lubrication-settings"],
  toolchanger: ["Tool Changer", "tool-changer"],
  autotoolzero: ["Auto Tool Zero", "auto-tool-zero-settings"],
  multihead: ["Multi-Head", "multi-head-settings"],
};
const docs = "https://docs.masso.com.au/";
const externalLinks = {
  tools: "getting-started-guides/machining-with-masso/graphical-interface_v4",
  offsets: "getting-started-guides/machining-with-masso/work-offsets"
};
const isAxis = key => /^[xyzab]axis$/.test(key);
const storeKey = "MassoSettings:lastExport:v1";
let data, filename, pages, page, configuredOnly, currentOnly = false;
const defaults = ["general","homing","spindle","lubrication","toolchanger","xaxis","yaxis","zaxis","aaxis","baxis","autotoolzero","multihead"];

function title(s) {
  return Object.prototype.hasOwnProperty.call(sections, s.key) ? sections[s.key][0] : escapeText(s.name);
}

function guideLink(path) {
  return '<a class="guide" target="_blank" rel="noopener noreferrer" href="' + docs + path + '">' +
    icon("book") + 'Guide' + icon("external") + '</a>';
}

function tick(on) {
  return '<span role="img" aria-label="' + (on ? 'Ticked' : 'Unticked') + '" class="box' + (on ? ' on' : '') + '">' +
    (on ? icon("check") : '') + '</span>';
}

function field([label, value], unit = "") {
  if (value === undefined) return '<div class="plain">' + escapeText(label) + '</div>';
  const toggle = /^(?:ticked|unticked)$/i.test(value) || (!value &&
    /^(?:load .*on power up|disable (?:soft|hard) limits|enable cycle start on door close|limit maximum feedrate|(?:[xyzab]-axis )?direction invert|invert direction|angular axis|request home.*|slave .*axis|spindle auto stop.*)$/i.test(label));
  if (toggle) {
    return '<div class="option">' + tick(/^ticked$/i.test(value)) + escapeText(label) + '</div>';
  }
  return '<div class="field"><span>' + escapeText(label) + '</span><strong>' + display(value) +
    '</strong>' + (unit ? '<small>' + escapeText(unit) + '</small>' : '') + '</div>';
}

function choices(name, labels, selected) {
  return '<h3>' + name + '</h3><div class="choices">' + labels.map((label,i) =>
    '<div class="' + (i === selected ? 'selected' : '') + '"><span class="radio" role="img" aria-label="' +
    (i === selected ? 'Selected' : 'Unselected') + '"></span>' + label + '</div>').join("") + '</div>';
}

function general(rows) {
  let options = false;
  return rows.map(([name, value], i) => {
    if (/^machine units$/i.test(name) && /^(mm|millimeters?|in|inch|inches)$/i.test(value)) {
      return choices("Machine units", ["Millimeters (mm)", "Inches (in)"], /^m/i.test(value) ? 0 : 1);
    }
    if (/^machine bed orientation$/i.test(name) && /^(standard|x\/y swapped)$/i.test(value)) {
      return choices("Machine bed orientation", ["Standard", "X/Y Swapped"], /^standard$/i.test(value) ? 0 : 1);
    }
    const label = options ? "" : "<h3>Options</h3>";
    options = true;
    if (/^limit maximum feedrate$/i.test(name) && /^ticked$/i.test(value) && rows[i+1] && /^maximum feedrate$/i.test(rows[i+1][0])) {
      const speed = rows[i+1][1];
      return label + '<div class="option">' + tick(true) + escapeText(name) + '<strong>' + display(speed) +
        '</strong><small>' + (data.units ? escapeText(data.units) + '/min' : '') + '</small></div>';
    }
    if (/^maximum feedrate$/i.test(name) && rows[i-1] && /^limit maximum feedrate$/i.test(rows[i-1][0]) && /^ticked$/i.test(rows[i-1][1])) return "";
    return label + field([name, value]);
  }).join("");
}

function table(labels, rows) {
  return '<div class="scroll"><table><thead><tr>' + labels.map(label => '<th>' + escapeText(label) + '</th>').join("") +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + (row.length === 1 ?
      '<td colspan="' + labels.length + '">' + row[0] + '</td>' :
      row.map(cell => '<td>' + cell + '</td>').join("")) + '</tr>').join("") + '</tbody></table></div>';
}

function homing(rows) {
  const matrix = new Map();
  const extra = [];
  const axes = new Set();
  function cell(label, axis, value) {
    axes.add(axis);
    if (!matrix.has(label)) matrix.set(label, {});
    matrix.get(label)[axis] = value;
  }
  for (const [name, value] of rows) {
    const attr = name.match(/^([XYZAB])-Axis (Direction Invert|Sensor Pull-Off|Position After Homing)$/);
    if (/^Seq \d+$/i.test(name) && /^(?:[XYZAB]:\s*[01]\s*)+$/.test(value)) {
      const pattern = /([XYZAB]):\s*([01])/g;
      let match;
      while ((match = pattern.exec(value))) cell(name, match[1], tick(match[2] === "1"));
    } else if (attr) {
      const label = {"Sensor Pull-Off":"Pull-off distance", "Position After Homing":"Home position"}[attr[2]] || attr[2];
      cell(label, attr[1], label === "Direction Invert" && /^(ticked|unticked|)$/i.test(value) ? tick(/^ticked$/i.test(value)) : display(value));
    } else extra.push(field([name,value], name === "Homing Feedrate" && data.units ? data.units + "/min" : ""));
  }
  const cols = [..."XYZAB"].filter(a => axes.has(a));
  const grid = Array.from(matrix, ([label, cells]) => [escapeText(label), ...cols.map(a => cells[a] || "—")]);
  return (cols.length ? table(["Sequence", ...cols], grid) : "") + extra.join("");
}

function setupBody(s) {
  if (!s.rows.length) return '<p>No settings in this section.</p>';
  if (s.key === "general") return general(s.rows);
  if (s.key === "homing") return homing(s.rows);
  if (isAxis(s.key)) {
    const unit = s.rows.some(([k,v]) => k === "Angular Axis" && v === "Ticked") ? "deg" : data.units;
    return s.rows.map(row => {
      const label = row[0];
      if (!unit) return field(row);
      if (/Distance per revolution|Travel (Minimum|Maximum)|Backlash/i.test(label)) return field(row, unit);
      if (/^Maximum Feedrate$/i.test(label)) return field(row, unit + "/min");
      if (/^Acceleration$/i.test(label)) return field(row, unit + "/s²");
      return field(row);
    }).join("");
  }
  return s.rows.map(row => field(row)).join("");
}

function offsetsTable() {
  const names = new Set();
  for (const p of data.offsets) for (const [name] of p.fields) names.add(name);
  const axes = Array.from(names);
  return table(["Work offset", ...axes], data.offsets.map(p =>
    [escapeText(p.name + (p.note ? " " + p.note : "")), ...axes.map(axis =>
      display((p.fields.find(([name]) => name === axis) || [])[1]))]));
}

function toolsTable(print) {
  const rows = print || !configuredOnly ? data.tools : data.tools.filter(row =>
    row.length === 1 || row[1] || row[2] || row.slice(3).some(v => Number(v) !== 0));
  const controls = print ? "" : '<label class="filter"><input type="checkbox" id="configured"' +
    (configuredOnly ? " checked" : "") + '> Configured tools only</label>';
  return controls + (rows.length ? table(["Tool","Slot","Description","Z offset","Diameter","Dia. wear"],
    rows.map(row => row.map(display))) : "<p>No configured tools.</p>");
}


function ioTable(key, print = false) {
  const input = key === "inputs";
  const name = input ? "Input" : "Output";
  const rows = data ? [...data[key]] : [];
  if (!print) {
    // Retain physical pin order while leaving non-exported pins blank.
    const count = input ? 24 : 18;
    const pinPattern = new RegExp("^" + name + " (\\d+)$", "i");
    const number = row => {
      const match = pinPattern.exec(row[0]);
      return match ? Number(match[1]) : 0;
    };
    for (let pin = 1; pin <= count; pin++) {
      if (!rows.some(row => number(row) === pin)) rows.push([name + " " + pin, null, null]);
    }
    rows.sort((a,b) => number(a) - number(b));
  }
  const cells = rows.map(row => row.map((v,i) => {
    if (v === null) return "";
    if (i === 2 && /^yes$/i.test(v)) return '<b class="yes">' + escapeText(v) + '</b>';
    return display(v);
  }));
  const html = table([name + "s", "Function", "Invert"], cells);
  return print ? html : html.replace("<th>", "<th>" + icon(key));
}

function render(saved) {
  pages = data ? [...data.setup] : defaults.map(key => ({key, name:key[0].toUpperCase() + "-Axis"}));
  if (data && data.tools.length) pages.push({key:"tools", name:"Tool Table", extra:true});
  if (data && data.offsets.length) pages.push({key:"offsets", name:"Work Offsets", extra:true});
  $("#menu").innerHTML = pages.map((s,index) =>
    '<button data-index="' + index + '"' + (!data ? ' disabled' : '') + '>' +
    icon(s.key === "offsets" ? "offset" : s.key) + title(s) + icon("right") + '</button>').join("");
  $("#controller").innerHTML = data ? data.info.map(([key,value]) =>
    '<div><span>' + escapeText(key === "Settings file format" ? "File format" : key) +
    '</span> ' + display(value) + '</div>').join("") : "";
  for (const key of ["inputs","outputs"]) $("#" + key).innerHTML = ioTable(key);
  $("#status").innerHTML = icon("source") + '<span>' + (data ? escapeText(filename) : "No file loaded") + '</span>';
  $("#storage").textContent = data ? (saved ? "Saved locally" : "Storage unavailable · session only") : "";
  $("#clear").hidden = !data;
  $("#print").disabled = !data;
  $("#upload .dismiss").hidden = !data;
}

function body(s, print = false) {
  if (!s.extra) return setupBody(s);
  return s.key === "tools" ? toolsTable(print) : offsetsTable();
}

// Older WebKit treats <dialog> as an ordinary element. Keep one modal active
// and return keyboard focus to the opener when the fallback closes.
const nativeDialogs = typeof $("#upload").showModal === "function";
let openerElement;
if (!nativeDialogs) {
  document.body.classList.add("legacy");
  // Let the Files app show documents with unknown MIME types. openFile
  // still checks the extension and the parser verifies the contents.
  $("#file").removeAttribute("accept");
  const fitScreen = () => document.documentElement.style.setProperty("--visible-height", window.innerHeight + "px");
  fitScreen();
  window.addEventListener("resize", fitScreen);
  document.addEventListener("keydown", event => {
    const dialog = $("dialog[open]");
    if (!dialog) return;
    if (event.key === "Escape" && (dialog.id !== "upload" || data)) closeDialog(dialog);
    if (event.key !== "Tab") return;
    const controls = dialog.querySelectorAll("button:not([hidden]):not(:disabled), input, a[href]");
    const first = controls[0], last = controls[controls.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
}

function showDialog(dialog) {
  if (dialog.hasAttribute("open")) return;
  if (nativeDialogs) return dialog.showModal();
  openerElement = document.activeElement;
  document.body.classList.add("modal-open");
  $("#screen").setAttribute("aria-hidden", "true");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("open", "");
  dialog.querySelector("button:not([hidden]):not(:disabled), input").focus();
}

function closeDialog(dialog) {
  if (!dialog.hasAttribute("open")) return;
  if (nativeDialogs) return dialog.close();
  dialog.removeAttribute("open");
  document.body.classList.remove("modal-open");
  $("#screen").removeAttribute("aria-hidden");
  if (openerElement) openerElement.focus();
  dialog.dispatchEvent(new Event("close"));
}

function clearSelection() {
  const selected = $("#menu [aria-current]");
  if (selected) selected.removeAttribute("aria-current");
}

function showPage(index) {
  if (!pages[index] || !data) return;
  page = index;
  const s = pages[index];
  const slug = isAxis(s.key) ? "axis-settings" : (sections[s.key] || [])[1];
  const path = s.extra ? externalLinks[s.key] : "masso-settings" + (slug ? "/" + slug : "");
  $("#guide").innerHTML = guideLink(path);
  $("#section-name").innerHTML = icon(s.key === "offsets" ? "offset" : s.key) + title(s);
  configuredOnly = false;
  $("#fields").innerHTML = body(s);
  $("#fields").scrollTop = 0;
  $("#settings").className = s.key === "homing" || s.extra ? "wide" : "";
  $("#prev").disabled = index === 0;
  $("#next").disabled = index === pages.length-1;
  clearSelection();
  $('#menu [data-index="' + page + '"]').setAttribute("aria-current","true");
  showDialog($("#settings"));
}

function printContent() {
  if (!data) return;
  const blocks = [];
  function section(name, content) {
    blocks.push('<section><h2>' + name + '</h2>' + content + '</section>');
  }
  if (currentOnly) section(title(pages[page]), body(pages[page], true));
  else {
    for (const s of data.setup) section(title(s), setupBody(s));
    if (data.inputs.length) section("Inputs", ioTable("inputs",true));
    if (data.outputs.length) section("Outputs", ioTable("outputs",true));
    if (data.offsets.length) section("Work Offsets & Parking", offsetsTable());
    if (data.tools.length) section("Tool Table", toolsTable(true));
  }
  $("#paper").innerHTML = "<h1>" + escapeText(data.model) + " · " + escapeText(filename) +
    "</h1><p>" + data.info.map(row => escapeText(row.join(" "))).join(" · ") + "</p>" + blocks.join("");
}

function upload(message = "") {
  $("#error").textContent = message;
  $("#error").hidden = !message;
  showDialog($("#upload"));
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (saved) {
      data = parseSettings(saved.source);
      filename = saved.name;
    }
  } catch (error) {
    data = null;
  }
  render(true);
  if (!data) upload();
}

function readText(file, encoding) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reader.onabort = () => reject(new Error("Unable to read the file. Try saving a local copy first."));
    reader.readAsText(file, encoding);
  });
}

let request = 0;
async function openFile(file) {
  if (!file) return;
  const id = ++request;
  try {
    if (!/\.txt$/i.test(file.name)) throw new Error("Select a printable MASSO .txt file.");
    if (file.size > 2 * 1024 * 1024) throw new Error("This file exceeds the 2 MB viewer limit.");
    // FileReader supports iOS 12 and honors UTF-16 byte order marks.
    let source = await readText(file, "utf-8");
    if (source.includes("\uFFFD")) source = await readText(file, "windows-1252");
    if (id !== request) return;
    const parsed = parseSettings(source);
    let saved = false;
    try {
      localStorage.setItem(storeKey, JSON.stringify({source, name:file.name}));
      saved = true;
    } catch (error) {
      // Avoid restoring an older machine's settings if this file exceeds quota.
      try { localStorage.removeItem(storeKey); } catch (ignored) {}
    }
    data = parsed;
    filename = file.name;
    render(saved);
    closeDialog($("#upload"));
  } catch (error) {
    if (id === request) upload(error.message + (data ? " The previous file is unchanged." : ""));
  }
}

for (const id of ["open","print","help","browse","prev","print-one","machine","privacy"]) {
  const key = {browse:"open",prev:"left","print-one":"print",machine:"setup",privacy:"lock"}[id] || id;
  $("#" + id).insertAdjacentHTML("afterbegin", icon(key));
}
$("#next").insertAdjacentHTML("beforeend", icon("right"));
$("#upload-icon").innerHTML = icon("upload");
for (const link of [$("#manual"),$("#export")]) link.insertAdjacentHTML("beforeend", icon("external"));
for (const button of document.querySelectorAll(".dismiss,.cancel")) {
  if (button.classList.contains("dismiss")) button.innerHTML = icon("close");
  button.onclick = () => closeDialog(button.closest("dialog"));
}
$("#menu").onclick = event => {
  const button = event.target.closest("button");
  if (button) showPage(Number(button.dataset.index));
};
$("#fields").onchange = event => {
  if (event.target.id === "configured") {
    configuredOnly = event.target.checked;
    $("#fields").innerHTML = toolsTable(false);
    $("#configured").focus();
  }
};
$("#prev").onclick = () => showPage(page-1);
$("#next").onclick = () => showPage(page+1);
$("#settings").onkeydown = event => {
  if (event.target.closest(".scroll")) return;
  if (event.key === "ArrowRight") showPage(page+1);
  if (event.key === "ArrowLeft") showPage(page-1);
};
$("#settings").addEventListener("close", () => {
  clearSelection();
  $("#fields").textContent = "";
});
$("#help").onclick = () => showDialog($("#help-box"));
$("#open").onclick = () => upload();
$("#upload").oncancel = event => { if (!data) event.preventDefault(); };
$("#file").onchange = async event => {
  const input = event.target;
  const file = input.files[0];
  // Keep the selection alive until WebKit has finished reading the file.
  await openFile(file);
  if (input.files[0] === file) input.value = "";
};
$("#clear").onclick = () => showDialog($("#confirm"));
$("#remove").onclick = () => {
  request++;
  let warning = "";
  try { localStorage.removeItem(storeKey); }
  catch (error) { warning = "Browser storage is blocked. Clear site data in your browser to remove any saved file."; }
  data = null;
  filename = "";
  render(false);
  closeDialog($("#confirm"));
  upload(warning);
};

document.addEventListener("dragover", event => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  $("#screen").classList.add("drag");
  $("#drop").classList.add("drag");
});
function endDrag() {
  $("#screen").classList.remove("drag");
  $("#drop").classList.remove("drag");
}
document.addEventListener("dragleave", event => { if (!event.relatedTarget) endDrag(); });
document.addEventListener("drop", event => {
  event.preventDefault();
  endDrag();
  const dialog = document.querySelector("dialog[open]");
  if (dialog && dialog.id !== "upload") closeDialog(dialog);
  if (event.dataTransfer.files.length !== 1) return upload("Drop one printable settings file at a time.");
  openFile(event.dataTransfer.files[0]);
});

function printSettings(one) {
  currentOnly = one;
  // Safari versions without beforeprint need the printable DOM ready up front.
  printContent();
  window.print();
  currentOnly = false;
}
$("#print").onclick = () => printSettings(false);
$("#print-one").onclick = () => printSettings(true);
window.addEventListener("beforeprint", () => { if (!$("#paper").firstChild) printContent(); });
window.addEventListener("afterprint", () => { $("#paper").textContent = ""; });
restore();
