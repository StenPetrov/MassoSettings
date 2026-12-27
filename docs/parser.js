"use strict";

// Keep source strings intact. In particular, do not convert controller decimals
// to JS numbers or interpret a missing value as zero.
function parseSettings(source) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n?|\n/).map(line => line.trim());
  const model = lines.find(Boolean) || "";
  if (!/^MASSO\s+G3\b/i.test(model) || source.includes("\0")) {
    throw new Error("Choose a MASSO G3 printable .txt export. Binary .htg backups cannot be displayed.");
  }

  const data = { model, source, info: [], setup: [], inputs: [], outputs: [], tools: [], offsets: [] };
  let group = { kind: "info", rows: data.info };
  for (const line of lines) {
    if (!line || line === model) continue;
    const heading = line.match(/^={3,}\s*(.+?)\s*={3,}$/);
    if (heading) {
      const name = heading[1];
      const key = name.toLowerCase().replace(/[\s-]/g, "").replace(/settings$/, "");
      const kind = ({ inputs: "inputs", outputs: "outputs", toolsdata: "tools", tooltable: "tools",
        workoffsets: "offsets" })[key];
      group = kind ? {kind, rows: data[kind]} : {kind: "setup", key, name, rows: []};
      if (!kind) data.setup.push(group);
      continue;
    }

    const text = line.replace(/^-\s*/, "");
    const offset = text.match(/^(?:Work\s*offset\s*-?\s*(G[\d.]+(?:\s+P\d+)?)|(Parking))\s*:\s*(.*)$/i);
    if (offset) {
      const position = {name: offset[1] || offset[2], note: offset[3], fields: []};
      data.offsets.push(position);
      group = { kind: "position", rows: position.fields };
      continue;
    }
    if (group.kind === "inputs" || group.kind === "outputs") {
      const io = text.match(/^([^:]+):\s*(.*?),\s*Invert:\s*(.*)$/i);
      group.rows.push(io ? io.slice(1) : [text]);
    } else if (group.kind === "tools") {
      const tool = text.match(/^Tool[- ](\d+),\s*Slot:\s*([^,]*),\s*(.*?),\s*Z Offset:\s*([^,]*),\s*Tool Dia:\s*([^,]*),\s*Tool Dia wear:?\s*(.*)$/i);
      group.rows.push(tool ? tool.slice(1) : [text]);
    } else if (group.kind === "offsets") {
      group.rows.push({ name: text, fields: [] });
    } else {
      // Some axis labels contain a colon. Other values (tool changer
      // descriptions and homing sequences) contain colons themselves.
      const pair = text.match(/^((?:(?:Motor|Drive):\s*)?[^:]+):\s*(.*)$/i);
      group.rows.push(pair ? [pair[1].trim(), pair[2]] : [text]);
    }
  }

  if (![...data.setup.map(s => s.rows), data.inputs, data.outputs, data.tools, data.offsets].some(rows => rows.length)) {
    throw new Error("No settings found. Select the complete printable settings file.");
  }
  data.meta = Object.create(null);
  for (const [name, value] of data.info) data.meta[name] = value;
  const general = data.setup.find(s => s.key === "general");
  const units = general && general.rows.find(([k]) => /^machine units$/i.test(k));
  data.units = units && units[1];
  return data;
}

if (typeof module !== "undefined") module.exports = parseSettings;
