"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const parse = require("../docs/parser.js");
const {windowRows, axisReadouts} = require("../docs/fields.js");

function settings(name, lines) {
  const section = parse("MASSO G3 Touch\n====" + name + " Settings====\n" + lines).setup[0];
  return Object.fromEntries(windowRows(section));
}

test("v5.07 homing has a linear rate and no reported angular rate", () => {
  const rows = settings("Homing", "- Homing Feedrate: 1016");
  assert.equal(rows["Feedrate Linear"], "1016");
  assert.equal(rows["Feedrate Angular"], null);
});

test("explicit linear and angular rates retain their precision", () => {
  for (const lines of [
    "- Linear Homing Feedrate: 123.000\n- Angular Homing Feedrate: 45.000",
    "- Feedrate Linear: 123.000\n- Feedrate Angular: 45.000",
    "- Homing Feedrate: Linear: 123.000, Angular: 45.000"
  ]) {
    const rows = settings("Homing", lines);
    assert.equal(rows["Feedrate Linear"], "123.000");
    assert.equal(rows["Feedrate Angular"], "45.000");
  }
});

test("an absent spindle flag is distinct from an explicit unticked box", () => {
  const label = "Spindle Auto Stop/Resume on Feedhold";
  assert.equal(settings("Spindle", "- Spindle RPM at 10 volts: 9000")[label], null);
  assert.equal(settings("Main Spindle", "- Spindle Auto Stop/Resume on Hold:")[label], "");
  assert.equal(settings("Spindle", "- Spindle Auto Stop/Resume on Feed Hold: Ticked")[label], "Ticked");
});

test("missing tool setup fields do not receive numerical defaults", () => {
  const rows = settings("Auto Tool Zero", "- Auto tool zero: Disabled");
  assert.equal(rows["Enable auto tool zero"], "Disabled");
  assert.equal(rows["Tool setter X position"], null);
  assert.equal(rows["Tool zero feedrate"], null);
  assert.equal(windowRows({key:"touchprobe",rows:[]})[0][1], null);
});

test("axis readouts use the saved motion parameters and never fill in a slaved axis", () => {
  const axis = {key:"xaxis", rows:[
    ["Motor: Distance per revolution", "5"], ["Drive: Pulses per revolution", "400"], ["Maximum Feedrate", "1500"]
  ]};
  assert.deepEqual(axisReadouts(windowRows(axis)), {resolution:0.0125, frequency:2});
  const slave = {key:"baxis", rows:[["Slaved to Y axis"]]};
  const rows = windowRows(slave);
  assert.equal(Object.fromEntries(rows)["Slaved to Y axis"], "Ticked");
  assert.deepEqual(axisReadouts(rows), {resolution:null, frequency:null});
  assert.deepEqual(slave.rows, [["Slaved to Y axis"]]);
});
