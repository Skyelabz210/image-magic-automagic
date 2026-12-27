import { test } from "node:test";
import assert from "node:assert/strict";
import { S7Frame, S7ContractError, STAR8_SISTER_MODULUS, modEuclid, star8BandFromFrame } from "../src/lib/engine/s7";
import { keldBand, probe } from "../src/lib/engine/processing";

test("S7 retains S6 and exactly reproduces the full STAR8 source range", () => {
  for (let x = 0n; x < 1332n; x++) {
    const frame = S7Frame.ingress("fixture:star8", "keld:v2", x, [STAR8_SISTER_MODULUS]);
    assert.deepEqual(frame.snapshot.primary.map((r) => r.modulus), [2n, 3n, 5n, 7n, 11n, 13n]);
    assert.equal(frame.transduce(36n), x % 36n);
    assert.equal(frame.transduce(37n), x % 37n);
    assert.equal(BigInt(star8BandFromFrame(frame)), modEuclid((x % 36n) - (x % 37n), 37n));
    assert.equal("input" in frame.snapshot, false);
    assert.equal("K" in frame.snapshot, false);
  }
});

test("GMI transduction works on nonzero winding sheets and fails closed without depth", () => {
  const x = 30030n * 1234567n + 29999n;
  const frame = S7Frame.ingress("large-source", "large-event", x, [1332n, 2664n]);
  assert.notEqual(frame.starliftWinding(), 0n);
  assert.equal(frame.transduce(36n), x % 36n);
  assert.equal(frame.transduce(37n), x % 37n);
  assert.equal(frame.transduce(1332n), x % 1332n);
  assert.equal(frame.transduce(2664n), x % 2664n);
  assert.equal(frame.transduceRecumbent(1332n), 1234567n % 1332n);
  assert.equal(frame.transduceRecumbent(2664n), 1234567n % 2664n);
  assert.throws(() => frame.transduce(4913n), S7ContractError);
  assert.throws(() => frame.transduceRecumbent(4913n), S7ContractError);
});

test("O8, T05 and T03f mutants are rejected", () => {
  const frame = S7Frame.ingress("fixture", "event", 123456n, [1332n]);
  const foreign = { ...frame.snapshot, star: { ...frame.snapshot.star, binding: { source: "foreign", event: "event" } } };
  assert.throws(() => S7Frame.admit(foreign), (e: unknown) => e instanceof S7ContractError && e.violations.some((v) => v.gate === "O8"));
  const sister = frame.snapshot.sisters[0]!;
  const overlap = { ...frame.snapshot, sisters: [{ ...sister, value: { ...sister.value, residue: (sister.value.residue + 1n) % sister.modulus } }] };
  assert.throws(() => S7Frame.admit(overlap), (e: unknown) => e instanceof S7ContractError && e.violations.some((v) => v.gate === "T05"));
  const defect = { ...frame.snapshot, sisters: [{ ...sister, quotient: { ...sister.quotient, residue: (sister.quotient.residue + 1n) % sister.modulus } }] };
  assert.throws(() => S7Frame.admit(defect), (e: unknown) => e instanceof S7ContractError && e.violations.some((v) => v.gate === "T03f"));
});

test("the affine successor updates all views and the recumbent carry atomically", () => {
  const frame = S7Frame.ingress("carry", "event-1", 30030n, [1332n, 2664n]);
  const next = frame.advanceAffine(1n, 7n, "event-2");
  const x = 30037n;
  assert.equal(next.snapshot.mainAddress.residue, x % 30030n);
  assert.equal(next.snapshot.star.residue, x % 30031n);
  for (const r of next.snapshot.primary) assert.equal(r.residue, x % r.modulus);
  for (const s of next.snapshot.sisters) {
    assert.equal(s.value.residue, x % s.modulus);
    assert.equal(s.quotient.residue, 1n % s.modulus);
  }
  assert.equal(next.transduce(36n), x % 36n);
  assert.equal(next.transduce(37n), x % 37n);
  assert.equal(next.transduceRecumbent(1332n), 1n);
});

test("the production KELD probe enters S7 and paints only the 8-bit STAR8 bands", () => {
  const values = [0, 1, 35, 36, 37, 72, 127, 128, 255];
  const data = new Uint8ClampedArray(values.flatMap((v) => [v, v, v, 255]));
  const result = probe({ width: values.length, height: 1, data }, "keld", 0);
  const palette = [
    [29, 48, 67], [42, 78, 92], [44, 114, 119], [76, 146, 138],
    [129, 173, 139], [194, 193, 127], [225, 162, 91], [235, 114, 74],
  ];
  for (let i = 0; i < values.length; i++) {
    const band = keldBand(values[i]!);
    assert.ok(band >= 0 && band <= 7);
    assert.deepEqual(Array.from(result.map.data.slice(i * 4, i * 4 + 3)), palette[band]);
    assert.equal(result.map.data[i * 4 + 3], 255);
  }
  assert.match(result.summary, /S7.*StarLift/i);
});
