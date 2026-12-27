"use strict";

// Match the fields shown on G3 Touch setup windows to printable-file labels.
// null means no matching line. An empty string is an actual exported value.
function windowRows(section) {
  const rows = section.rows.slice();
  const result = [];
  function take(label, pattern, type, unit) {
    const index = rows.findIndex(([name]) => pattern.test(name));
    const row = index < 0 ? [label, null] : rows.splice(index, 1)[0];
    if (row.length === 1) {
      result.push(row);
      return;
    }
    result.push([label || row[0], row[1], type, unit]);
    return row[1];
  }

  switch (section.key) {
    case "general":
      take("Machine units", /^machine units$/i);
      take("Screen orientation", /^(?:screen(?: orientation| layout)?|display orientation|horizontal.*vertical screen)$/i);
      take("Machine bed orientation", /^machine bed orientation$/i);
      take("Load 'autoload.nc' on power up", /^load .*autoload\.nc.*power up$/i, "check");
      take("Disable Soft Limits", /^disable soft limits$/i, "check");
      take("Disable Hard Limits", /^disable hard limits$/i, "check");
      take("Enable Cycle Start on door close", /^enable cycle start on door close$/i, "check");
      take("Limit maximum feedrate", /^limit maximum feed\s*rate$/i, "check");
      if (rows.some(([name]) => /^maximum feed\s*rate$/i.test(name))) {
        take("Maximum Feedrate", /^maximum feed\s*rate$/i, "", "speed");
      }
      take("Keyboard layout", /^keyboard(?: layout)?$/i);
      break;
    case "homing": {
      // v5.07 writes a single feedrate. Never reuse it for an angular axis.
      const rates = { linear: null, angular: null };
      for (const [label, value] of rows) {
        if (value === undefined || !/feed\s*rate/i.test(label)) {
          result.push([label, value]);
          continue;
        }
        const pair = value.match(/^linear\s*[:=]?\s*(.+?)\s*[,;&]?\s*angular\s*[:=]?\s*(.+)$/i);
        if (pair && rates.linear === null && rates.angular === null) {
          rates.linear = pair[1];
          rates.angular = pair[2];
          continue;
        }
        const kind = /angular|rotary|deg(?:ree)?s?\s*\/\s*min/i.test(label) ? "angular" :
          /linear|^homing feed\s*rate(?:\s*\(.*\))?$/i.test(label) ? "linear" : "";
        if (kind && rates[kind] === null) rates[kind] = value;
        else result.push([label, value]);
      }
      result.push(["Feedrate Linear", rates.linear, "rate", "speed"],
        ["Feedrate Angular", rates.angular, "rate", "deg/min"]);
      return result;
    }
    case "spindle":
    case "mainspindle":
      take("Encoder (pulses per revolution)", /^encoder.*pulses per revolution/i);
      const method = take("Spindle Control Method", /^spindle control method$/i);
      if (!method || /vfd|10\s*v/i.test(method) || rows.some(([key]) => /rpm.*10\s*v/i.test(key))) {
        take("Maximum RPM (at 10 volts)", /rpm.*10\s*v/i);
      }
      take("Spin UP delay", /^spin up delay/i, "", "ms");
      take("Spin DOWN delay", /^spin down delay/i, "", "ms");
      take("Spindle Auto Stop/Resume on Feedhold", /auto.*stop.*(?:resume|feed\s*hold)/i, "check");
      break;
    case "lubrication":
      take("Lubricate after", /^lubricate after$/i, "time");
      take("Lubricate for", /^lubricate for$/i, "time");
      break;
    case "toolchanger":
      take("Tool changer in use", /^tool changer(?: in use)?$/i);
      take("Tool setter air blast time", /^tool setter air blast time/i, "", "ms");
      break;
    case "touchprobe":
      take("Tool number for touch probe", /tool (?:number|no\.?)|^touch probe$/i);
      break;
    case "autotoolzero":
      take("Enable auto tool zero", /^(?:enable )?auto tool zero$/i, "check");
      take("Only auto tool zero when manually requested", /manual/i, "check");
      for (const axis of ["X", "Y"]) {
        const pos = "Tool setter " + axis + " position";
        take(pos, new RegExp("^tool setter " + axis + "(?: position)?$", "i"), "", "distance");
        take("Enable tool setter " + axis + " position",
          new RegExp("enable.*setter " + axis + "|setter " + axis + ".*enable", "i"), "check");
      }
      take("Z safe distance to tool setter", /z safe|safe z/i, "", "distance");
      take("Tool zero feedrate", /feed\s*rate/i, "", "speed");
      break;
    default:
      if (/^[xyzab]axis$/.test(section.key)) {
        take("Motor: Distance per revolution", /^(?:motor: )?distance per revolution$/i, "", "distance");
        take("Drive: Pulses per revolution", /^(?:drive: )?pulses per revolution$/i);
        take("Maximum Feedrate", /^maximum feed\s*rate$/i, "", "speed");
        take("Acceleration", /^acceleration$/i, "", "acceleration");
        take("Travel Minimum", /^travel minimum$/i, "", "distance");
        take("Travel Maximum", /^travel maximum$/i, "", "distance");
        take("Backlash", /^backlash$/i, "", "distance");
        take("Invert Direction", /^(direction invert|invert direction)$/i, "check");
        if (/^[ab]/.test(section.key)) {
          take("Angular Axis", /^angular axis$/i, "check");
          const slave = rows.findIndex(([key]) => /^slaved? to [xy] axis$/i.test(key));
          if (slave >= 0 && rows[slave].length === 1) rows[slave] = [rows[slave][0], "Ticked"];
          if (slave >= 0) take("", /^slaved? to [xy] axis$/i, "check");
          else take("Slave to " + (section.key === "aaxis" ? "X" : "Y") + " Axis", /^slave axis$/i, "check");
        }
      }
  }
  // Never discard firmware-specific fields or repeated values.
  return result.concat(rows);
}

function axisReadouts(rows) {
  const value = label => Number((rows.find(([name]) => name === label) || [])[1]);
  const distance = value("Motor: Distance per revolution");
  const pulses = value("Drive: Pulses per revolution");
  const speed = value("Maximum Feedrate");
  const resolution = distance / pulses;
  const frequency = speed / resolution / 60000;
  return {
    resolution: Number.isFinite(resolution) && resolution > 0 ? Number(resolution.toPrecision(6)) : null,
    frequency: Number.isFinite(frequency) && frequency > 0 && resolution > 0 ? Number(frequency.toPrecision(5)) : null
  };
}

if (typeof module !== "undefined") module.exports = {windowRows, axisReadouts};
