import { test } from "node:test";
import assert from "node:assert/strict";
import { S7Frame, S7ContractError, STAR8_SISTER_MODULUS, modEuclid, star8BandFromFrame } from "../src/lib/engine/s7";
import { keldBand, probe, s7BinaryRecovery } from "../src/lib/engine/processing";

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
  const x = 30031n * 1234567n + 23432n;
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



test("the named dependent sisters remain phase-locked without replacing S6", () => {
  const frame = S7Frame.ingress("named-sisters", "s7:v1", 123456789n, [
    { modulus: 2n, role: "parking-overflow" },
    { modulus: 11n, role: "crank-rank-shadow" },
    { modulus: 768n, role: "overflow-recumbent" },
  ]);
  assert.deepEqual(frame.snapshot.primary.map((r) => r.modulus), [2n, 3n, 5n, 7n, 11n, 13n]);
  assert.deepEqual(frame.snapshot.sisters.map((s) => [s.modulus, s.role]), [
    [2n, "parking-overflow"],
    [11n, "crank-rank-shadow"],
    [768n, "overflow-recumbent"],
  ]);
  assert.equal(frame.transduce(256n), 123456789n % 256n);
});

test("all 256 byte values are readable through the 768 sister's reduced period", () => {
  for (let sample = 0n; sample < 256n; sample++) {
    const frame = S7Frame.ingress("byte-domain", "byte-read:v1", sample, [768n]);
    assert.equal(frame.transduce(256n), sample);
  }
});

test("S7 exact binary recovery separates a shaded synthetic manuscript and retains its source shadow", () => {
  const width = 96, height = 64;
  const data = new Uint8ClampedArray(width * height * 4);
  const truth = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ink =
        (x >= 10 && x <= 13 && y >= 12 && y <= 50) ||
        (y >= 12 && y <= 15 && x >= 10 && x <= 35) ||
        (x >= 31 && x <= 34 && y >= 12 && y <= 50) ||
        (y >= 47 && y <= 50 && x >= 10 && x <= 35) ||
        (x >= 55 && x <= 58 && y >= 18 && y <= 45) ||
        (y >= 18 && y <= 21 && x >= 55 && x <= 78) ||
        (y >= 42 && y <= 45 && x >= 55 && x <= 78);
      const paper = 188 + ((x * 41 + y * 17) % 43);
      const intensity = ink ? 24 + ((x + y) % 7) : paper;
      const offset = (y * width + x) * 4;
      data.set([intensity, intensity, intensity, 255], offset);
      truth[y * width + x] = ink ? 1 : 0;
    }
  }
  const source = { width, height, data };
  const before = new Uint8ClampedArray(data);
  const recovered = s7BinaryRecovery(source, 0);
  let tp = 0, fp = 0, fn = 0;
  for (let p = 0; p < truth.length; p++) {
    const ink = recovered.mask.data[p * 4] === 0;
    if (ink && truth[p]) tp++;
    else if (ink) fp++;
    else if (truth[p]) fn++;
  }
  assert.ok(tp > 0);
  assert.equal(fp, 0);
  assert.equal(fn, 0);
  assert.ok(recovered.threshold >= 30 && recovered.threshold < 188);
  assert.equal(recovered.s7PixelReads, new Set(Array.from({ length: truth.length }, (_, p) => data[p * 4])).size);
  assert.equal(recovered.sourceShadow, source);
  assert.deepEqual(source.data, before);
  assert.equal(recovered.emissionLedger[0]?.operator, "Y");
  assert.equal(recovered.emissionLedger[0]?.hShadow, 0);
  assert.equal(recovered.emissionLedger[0]?.retainedSourceShadow, true);
});
