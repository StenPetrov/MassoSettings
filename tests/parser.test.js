"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const parse = require("../docs/parser.js");

test("checkboxes, precision, duplicate labels and nested colons", () => {
  const data = parse(`\uFEFFMASSO G3 Touch
Serial No: TEST
Settings file format: v2.30
=====General Settings=====
- Machine units: mm
- Disable Soft Limits:
- Request Home on startup: Ticked
=====X-Axis=====
- Motor: Distance per revolution: 5.030000
- Drive: Pulses per revolution: 1600.000000
=====B-Axis=====
- Slaved to Y axis
=====Homing Settings=====
- Seq 1: X: 0 Y: 1 Z: 0
=====Tool Changer=====
- Tool changer in use: 1: Manual Tool Change
=====Multi Head Settings=====
- Dry Run: Enabled
- X Offset: 1
- Camera (T118): Enabled
- X Offset: 2`.replaceAll("\n", "\r\n"));
  assert.equal(data.meta["Serial No"], "TEST");
  assert.equal(data.units, "mm");
  const [general,x,b,homing,changer,heads] = data.setup;
  assert.equal(general.rows[1][1], "");
  assert.equal(general.rows[2][1], "Ticked");
  assert.equal(x.rows[0][1], "5.030000");
  assert.equal(x.rows[1][1], "1600.000000");
  assert.deepEqual(b.rows[0], ["Slaved to Y axis"]);
  assert.equal(homing.rows[0][1], "X: 0 Y: 1 Z: 0");
  assert.equal(changer.rows[0][1], "1: Manual Tool Change");
  assert.deepEqual(heads.rows.filter(([k]) => k === "X Offset").map(row => row[1]), ["1","2"]);
});

test("separates pin functions, tools, work offsets and parking", () => {
  const data = parse(`MASSO G3 Touch
=====INPUTS=====
Analog: Input 1, Invert:
Input 7: Probe, Invert: Yes
=====OUTPUTS=====
Spindle: CCW, Invert:  No
=====TOOLS DATA=====
Tool-2, Slot: 7, Bit, round, Z Offset: -1.500000, Tool Dia: 3.000000, Tool Dia wear 0.000000
- Workoffset - G54:
- X: 12.500000
- Parking:
- X: 0.000000`);
  assert.equal(data.inputs[0][2], "");
  assert.equal(data.inputs[1][2], "Yes");
  assert.equal(data.outputs[0][2], "No");
  assert.deepEqual(data.tools[0], ["2","7","Bit, round","-1.500000","3.000000","0.000000"]);
  assert.deepEqual(data.offsets.map(p => p.name), ["G54","Parking"]);
  assert.equal(data.offsets[0].fields[0][1], "12.500000");
});

test("rejects unrelated, empty and binary files", () => {
  for (const bad of ["", "hello", "MASSO G3 Touch\n", "MASSO G3\n=====INPUTS=====\n\0"]) {
    assert.throws(() => parse(bad));
  }
});
