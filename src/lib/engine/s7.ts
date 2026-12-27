/**
 * Fixed-primary S7 frame for exact image probes.
 * S7 = unchanged ordered S6 plus the adjacent StarLift observation mod 30031.
 * This stores residues only: never X, K, an epoch, or a rollover counter.
 * ingress() is the explicit source boundary; transduce() is fifth-operator I/O.
 */
export const S6_MODULI = [2n, 3n, 5n, 7n, 11n, 13n] as const;
export const S6_PRODUCT = 30030n;
export const STARLIFT_MODULUS = 30031n;
export const STAR8_SISTER_MODULUS = 1332n;
export const BYTE_READ_SISTER_MODULUS = 768n;

export type SourceEvent = Readonly<{ source: string; event: string }>;
export type BoundResidue = Readonly<{ modulus: bigint; residue: bigint; binding: SourceEvent }>;
export type SisterRole = "generic" | "parking-overflow" | "crank-rank-shadow" | "overflow-recumbent" | "hot-pass" | "prime-adic";
export type SisterSpec = Readonly<{ modulus: bigint; role: SisterRole }>;
export type SisterInput = bigint | SisterSpec;
export type SisterReading = Readonly<{ modulus: bigint; role: SisterRole; value: BoundResidue; quotient: BoundResidue }>;
export type S7Snapshot = Readonly<{
  primary: readonly BoundResidue[];
  mainAddress: BoundResidue;
  star: BoundResidue;
  sisters: readonly SisterReading[];
}>;
export type Gate = "configuration" | "O8" | "T05" | "T03f" | "T08" | "T08b" | "H_shadow" | "readability";
export type GateViolation = Readonly<{ gate: Gate; view: string; detail: string }>;

export class S7ContractError extends Error {
  readonly violations: readonly GateViolation[];
  constructor(violations: readonly GateViolation[]) {
    super(violations.map((v) => v.gate + ":" + v.view + ":" + v.detail).join("; "));
    this.name = "S7ContractError";
    this.violations = violations;
  }
}

const abs = (x: bigint) => x < 0n ? -x : x;
export function modEuclid(x: bigint, m: bigint): bigint {
  if (m <= 0n) throw new RangeError("Modulus must be positive.");
  const r = x % m;
  return r < 0n ? r + m : r;
}
export function gcdBigInt(a: bigint, b: bigint): bigint {
  a = abs(a); b = abs(b);
  while (b !== 0n) { const r = a % b; a = b; b = r; }
  return a;
}

/* Positive integer division via shift/subtract; no true-division operator. */
function divmodPositive(n: bigint, d: bigint): { q: bigint; r: bigint } {
  if (n < 0n || d <= 0n) throw new RangeError("Expected n >= 0 and d > 0.");
  let chunk = d, weight = 1n;
  while ((chunk << 1n) <= n) { chunk <<= 1n; weight <<= 1n; }
  let q = 0n, r = n;
  while (weight !== 0n) {
    if (r >= chunk) { r -= chunk; q += weight; }
    chunk >>= 1n; weight >>= 1n;
  }
  return { q, r };
}
function divmodEuclid(n: bigint, d: bigint): { q: bigint; r: bigint } {
  if (d <= 0n) throw new RangeError("Expected positive divisor.");
  if (n >= 0n) return divmodPositive(n, d);
  const pair = divmodPositive(-n, d);
  return pair.r === 0n
    ? { q: -pair.q, r: 0n }
    : { q: -(pair.q + 1n), r: d - pair.r };
}
function exactQ(n: bigint, d: bigint): bigint {
  const pair = divmodEuclid(n, d);
  if (pair.r !== 0n) throw new RangeError("Quotient is not exact.");
  return pair.q;
}
function inverseMod(a: bigint, m: bigint): bigint {
  if (m === 1n) return 0n;
  let oldR = modEuclid(a, m), r = m, oldS = 1n, s = 0n;
  while (r !== 0n) {
    const qr = divmodPositive(oldR, r);
    [oldR, r] = [r, qr.r];
    [oldS, s] = [s, oldS - qr.q * s];
  }
  if (oldR !== 1n) throw new RangeError("Reduced multiplier is not a unit.");
  return modEuclid(oldS, m);
}
function lcm(a: bigint, b: bigint): bigint {
  return a === 0n || b === 0n ? 0n : exactQ(a, gcdBigInt(a, b)) * b;
}
function bind(m: bigint, r: bigint, tag: SourceEvent): BoundResidue {
  return Object.freeze({ modulus: m, residue: modEuclid(r, m), binding: tag });
}
function sameTag(a: SourceEvent, b: SourceEvent): boolean {
  return a.source === b.source && a.event === b.event;
}
function reducedPeriod(a: bigint): bigint {
  return exactQ(a, gcdBigInt(S6_PRODUCT, a));
}
function solveK(r: bigint, s: bigint, anchor: bigint): { residue: bigint; modulus: bigint } {
  const d = gcdBigInt(S6_PRODUCT, anchor);
  const h = exactQ(anchor, d);
  if (h === 1n) return { residue: 0n, modulus: 1n };
  const delta = s - r;
  if (modEuclid(delta, d) !== 0n) {
    throw new S7ContractError([{ gate: "T05", view: anchor.toString(), detail: "No compatible winding class on the shared factor." }]);
  }
  const inv = inverseMod(exactQ(S6_PRODUCT, d), h);
  return { residue: modEuclid(exactQ(delta, d) * inv, h), modulus: h };
}
function merge(a: bigint, m: bigint, b: bigint, n: bigint): { residue: bigint; modulus: bigint } {
  if (m === 1n) return { residue: modEuclid(b, n), modulus: n };
  if (n === 1n) return { residue: modEuclid(a, m), modulus: m };
  const d = gcdBigInt(m, n), delta = b - a;
  if (modEuclid(delta, d) !== 0n) {
    throw new S7ContractError([{ gate: "T05", view: "CRT", detail: "Congruences conflict on a shared factor." }]);
  }
  const mr = exactQ(m, d), nr = exactQ(n, d);
  const step = modEuclid(exactQ(delta, d) * inverseMod(mr, nr), nr);
  const modulus = lcm(m, n);
  return { residue: modEuclid(a + m * step, modulus), modulus };
}
function affine(x: bigint, m: bigint, c: bigint, n: bigint): bigint {
  return modEuclid(m * x + c, n);
}

function freezeSnapshot(s: S7Snapshot): S7Snapshot {
  const copyReading = (r: BoundResidue): BoundResidue => Object.freeze({
    modulus: r.modulus, residue: r.residue, binding: Object.freeze({ ...r.binding }),
  });
  return Object.freeze({
    primary: Object.freeze(s.primary.map(copyReading)),
    mainAddress: copyReading(s.mainAddress),
    star: copyReading(s.star),
    sisters: Object.freeze(s.sisters.map((v) => Object.freeze({
      modulus: v.modulus, role: v.role,
      value: copyReading(v.value), quotient: copyReading(v.quotient),
    }))),
  });
}

function audit(s: S7Snapshot): GateViolation[] {
  const bad: GateViolation[] = [];
  if (s.primary.length !== 6) bad.push({ gate: "configuration", view: "S6", detail: "Exactly six ordered primary lanes are required." });
  if (s.mainAddress.modulus !== S6_PRODUCT) bad.push({ gate: "configuration", view: "main", detail: "Expected modulus 30030." });
  if (s.star.modulus !== STARLIFT_MODULUS) bad.push({ gate: "configuration", view: "StarLift", detail: "Expected modulus 30031." });
  const tag = s.mainAddress.binding;
  const views: Array<[string, BoundResidue]> = [
    ...s.primary.map((r, i) => ["S6." + i, r] as [string, BoundResidue]),
    ["main", s.mainAddress], ["StarLift", s.star],
  ];
  s.sisters.forEach((v, i) => views.push(["sister." + i + ".value", v.value], ["sister." + i + ".Q", v.quotient]));
  for (const [name, r] of views) {
    if (r.modulus < 2n || r.residue < 0n || r.residue >= r.modulus) {
      bad.push({ gate: "configuration", view: name, detail: "Invalid modulus or noncanonical residue." });
    }
    if (!sameTag(r.binding, tag)) bad.push({ gate: "O8", view: name, detail: "Source/event tag mismatch." });
  }
  if (views.some(([, r]) => r.modulus < 2n || r.residue < 0n || r.residue >= r.modulus)) return bad;
  for (let i = 0; i < 6; i++) {
    const r = s.primary[i];
    if (!r || r.modulus !== S6_MODULI[i]) bad.push({ gate: "configuration", view: "S6." + i, detail: "S6 modulus/order changed." });
    else if (r.residue !== s.mainAddress.residue % r.modulus) bad.push({ gate: "T05", view: "S6." + i, detail: "Primary lane does not match main address." });
  }
  const kappa = modEuclid(s.mainAddress.residue - s.star.residue, S6_PRODUCT);
  for (let i = 0; i < s.sisters.length; i++) {
    const v = s.sisters[i]!, a = v.modulus;
    if (a < 2n || v.value.modulus !== a || v.quotient.modulus !== a) {
      bad.push({ gate: "configuration", view: "sister." + i, detail: "Value/Q modulus mismatch." });
      continue;
    }
    const d = gcdBigInt(S6_PRODUCT, a);
    if (modEuclid(v.value.residue - s.mainAddress.residue, d) !== 0n) bad.push({ gate: "T05", view: "sister." + i, detail: "Primary overlap mismatch." });
    if (modEuclid(v.quotient.residue - kappa, d) !== 0n) bad.push({ gate: "T05", view: "sister." + i + ".Q", detail: "Recumbent overlap mismatch." });
    if (modEuclid(v.value.residue - s.star.residue - STARLIFT_MODULUS * v.quotient.residue, a) !== 0n) {
      bad.push({ gate: "T03f", view: "sister." + i, detail: "Adjacent-anchor defect is nonzero." });
    }
    const ds = gcdBigInt(STARLIFT_MODULUS, a);
    if (modEuclid(v.value.residue - s.star.residue, ds) !== 0n) bad.push({ gate: "T05", view: "sister." + i + ".StarLift", detail: "StarLift overlap mismatch." });
  }
  for (let i = 0; i < s.sisters.length; i++) for (let j = i + 1; j < s.sisters.length; j++) {
    const a = s.sisters[i]!, b = s.sisters[j]!, d = gcdBigInt(a.modulus, b.modulus);
    if (modEuclid(a.value.residue - b.value.residue, d) !== 0n) bad.push({ gate: "T05", view: "sisters." + i + "." + j, detail: "Sister values conflict." });
    if (modEuclid(a.quotient.residue - b.quotient.residue, d) !== 0n) bad.push({ gate: "T05", view: "sisters." + i + "." + j + ".Q", detail: "Recumbent values conflict." });
  }
  return bad;
}

export class S7Frame {
  private constructor(private readonly state: S7Snapshot) {}

  /** Explicit image/source ingress. The scalar is not retained in state. */
  static ingress(source: string, event: string, x: bigint,
                 sisterModuli: readonly SisterInput[] = [STAR8_SISTER_MODULUS],
                 role: SisterRole = "prime-adic"): S7Frame {
    const sisters: readonly SisterSpec[] = sisterModuli.map((entry) =>
      typeof entry === "bigint" ? { modulus: entry, role } : entry
    );
    if (!source || !event || sisters.some((entry) => entry.modulus < 2n)) {
      throw new S7ContractError([{ gate: "configuration", view: "ingress", detail: "Nonempty tags and sister moduli >= 2 are required." }]);
    }
    const tag = Object.freeze({ source, event });
    const star = modEuclid(x, STARLIFT_MODULUS);
    const q = divmodEuclid(x, STARLIFT_MODULUS).q;
    const snapshot: S7Snapshot = {
      primary: S6_MODULI.map((m) => bind(m, x, tag)),
      mainAddress: bind(S6_PRODUCT, x, tag),
      star: bind(STARLIFT_MODULUS, star, tag),
      sisters: sisters.map(({ modulus, role: sisterRole }) => Object.freeze({
        modulus, role: sisterRole, value: bind(modulus, x, tag), quotient: bind(modulus, q, tag),
      })),
    };
    return S7Frame.admit(snapshot);
  }

  static admit(snapshot: S7Snapshot): S7Frame {
    const frozen = freezeSnapshot(snapshot), violations = audit(frozen);
    if (violations.length) throw new S7ContractError(violations);
    return new S7Frame(frozen);
  }

  get snapshot(): S7Snapshot { return this.state; }
  starliftWinding(): bigint {
    return modEuclid(this.state.mainAddress.residue - this.state.star.residue, STARLIFT_MODULUS);
  }
  windingResolution(): bigint {
    return this.state.sisters.reduce((r, s) => lcm(r, reducedPeriod(s.modulus)), reducedPeriod(STARLIFT_MODULUS));
  }

  /** Fifth operator: read X mod target without materializing X or K. */
  transduce(target: bigint): bigint {
    if (target <= 0n) throw new S7ContractError([{ gate: "configuration", view: "target", detail: "Target modulus must be positive." }]);
    if (target === 1n) return 0n;
    const needed = reducedPeriod(target);
    let known = 0n, knownModulus = 1n;
    const observations = [
      { modulus: STARLIFT_MODULUS, residue: this.state.star.residue },
      ...this.state.sisters.map((s) => ({ modulus: s.modulus, residue: s.value.residue })),
    ];
    for (const observation of observations) {
      const k = solveK(this.state.mainAddress.residue, observation.residue, observation.modulus);
      const shared = gcdBigInt(k.modulus, needed);
      if (shared === 1n) continue;
      const combined = merge(known, knownModulus, modEuclid(k.residue, shared), shared);
      known = combined.residue; knownModulus = combined.modulus;
    }
    if (knownModulus !== needed) {
      throw new S7ContractError([{ gate: "readability", view: target.toString(), detail: "Attached reduced periods do not cover this target." }]);
    }
    return modEuclid(this.state.mainAddress.residue + (S6_PRODUCT % target) * (known % needed), target);
  }

  /** Read Q mod target from kappa mod M and all recumbent sister views.
   * This exposes overflow precision to a later hot pass without rebuilding X or Q.
   */
  transduceRecumbent(target: bigint): bigint {
    if (target <= 0n) throw new S7ContractError([{ gate: "configuration", view: "Q-target", detail: "Target modulus must be positive." }]);
    if (target === 1n) return 0n;
    const kappa = modEuclid(this.state.mainAddress.residue - this.state.star.residue, S6_PRODUCT);
    let residue = kappa, modulus = S6_PRODUCT;
    for (const sister of this.state.sisters) {
      const combined = merge(residue, modulus, sister.quotient.residue, sister.modulus);
      residue = combined.residue; modulus = combined.modulus;
    }
    if (modulus % target !== 0n) {
      throw new S7ContractError([{ gate: "readability", view: "Q:" + target.toString(), detail: "Primary plus recumbent sisters do not cover this quotient target." }]);
    }
    return modEuclid(residue, target);
  }

  /** Atomic bijective affine successor of every S6, StarLift, sister and Q view. */
  advanceAffine(multiplier: bigint, offset: bigint, nextEvent: string): S7Frame {
    const oldTag = this.state.mainAddress.binding;
    if (!nextEvent || nextEvent === oldTag.event) throw new S7ContractError([{ gate: "O8", view: "event", detail: "A fresh event is required." }]);
    const moduli = [...S6_MODULI, S6_PRODUCT, STARLIFT_MODULUS, ...this.state.sisters.map((s) => s.modulus)];
    const nonunits = moduli.filter((m) => gcdBigInt(multiplier, m) !== 1n);
    if (nonunits.length) throw new S7ContractError(nonunits.map((m) => ({ gate: "H_shadow" as const, view: m.toString(), detail: "Affine slope is not a unit." })));
    const tag = Object.freeze({ source: oldTag.source, event: nextEvent });
    const starStep = divmodEuclid(multiplier * this.state.star.residue + offset, STARLIFT_MODULUS);
    const primary = this.state.primary.map((r) => bind(r.modulus, affine(r.residue, multiplier, offset, r.modulus), tag));
    const mainAddress = bind(S6_PRODUCT, affine(this.state.mainAddress.residue, multiplier, offset, S6_PRODUCT), tag);
    const star = bind(STARLIFT_MODULUS, starStep.r, tag);
    const sisters = this.state.sisters.map((s) => Object.freeze({
      modulus: s.modulus, role: s.role,
      value: bind(s.modulus, affine(s.value.residue, multiplier, offset, s.modulus), tag),
      quotient: bind(s.modulus, multiplier * s.quotient.residue + starStep.q, tag),
    }));
    return S7Frame.admit({ primary, mainAddress, star, sisters });
  }

  /** Full-snapshot admission; operation-specific shared-quotient/A2 proof stays with producer. */
  commitHeterogeneousBatch(next: S7Snapshot): S7Frame {
    const old = this.state.mainAddress.binding, fresh = next.mainAddress.binding;
    const violations: GateViolation[] = [];
    if (fresh.source !== old.source) violations.push({ gate: "O8", view: "source", detail: "Source changed." });
    if (!fresh.event || fresh.event === old.event) violations.push({ gate: "O8", view: "event", detail: "Event did not advance." });
    if (next.sisters.length !== this.state.sisters.length) violations.push({ gate: "T08b", view: "sisters", detail: "Not all sisters were advanced." });
    for (let i = 0; i < Math.min(next.sisters.length, this.state.sisters.length); i++) {
      const after = next.sisters[i]!, before = this.state.sisters[i]!;
      if (after.modulus !== before.modulus || after.role !== before.role) {
        violations.push({ gate: "T08b", view: "sister." + i, detail: "Sister shape changed." });
      }
    }
    const frozen = freezeSnapshot(next);
    violations.push(...audit(frozen));
    if (violations.length) throw new S7ContractError(violations);
    return new S7Frame(frozen);
  }
}

export function star8BandFromFrame(frame: S7Frame): number {
  return Number(modEuclid(frame.transduce(36n) - frame.transduce(37n), 37n));
}
