# S7-backed exact image probes

The browser KELD/STAR8 probe uses the fixed-primary S7 frame, not a standalone pair of residue calculations.

## Frame shape

- S6 remains the immutable ordered primary {2, 3, 5, 7, 11, 13}, with address period M = 30,030.
- The seventh coordinate is the adjacent StarLift observation X mod 30,031. It is not a replacement seven-prime basis.
- KELD attaches a dependent sister modulo 1,332. Its reduced period is 1,332 / gcd(30,030, 1,332) = 222, covering target reads 36 and 37.
- The frame stores each sister's value residue and its distinct recumbent quotient Q. The image probes explicitly include the phase-locked modulus-2 parking/overflow view and modulus-11 crank-rank/shadow view, plus their task-specific sister (1,332 for STAR8 or 768 for byte recovery). These are dependent views, not replacements for the six primary lanes. It never stores X, K, epoch, or rollover state.

## Probe path

For each distinct 8-bit channel value, the KELD probe creates one same-source/same-event S7 frame. The fifth operator reads X mod 36 and X mod 37 from the S6 address, StarLift winding and sister reduced-period information. The band index is (X mod 36 - X mod 37) mod 37.

A per-image cache means no more than 256 frames are needed. The raster fingerprint is an in-process binding tag, not a cryptographic authenticity claim. SHA-256 provenance remains the separate integrity receipt.

## Admission and update

The frame validates fixed S6 ordering, O8 source/event binding, T05 overlaps and sister-pair locks, and T03f using the recumbent quotient. `transduceRecumbent(target)` separately reads Q mod target from kappa mod M plus all recumbent sister views, using compatible CRT and an LCM readability gate; a caller can pass that result to a later hot-pass operation without reconstructing X or Q. The sequential successor API applies one affine map to every S6 lane, the S6 address, StarLift, each sister value and every recumbent quotient from one prior snapshot. It refuses a non-unit slope or stale event. The general heterogeneous commit API requires a complete successor snapshot; operation-specific shared-quotient and A2 proofs remain the producer's obligation.

## Exactness boundary

The S7 module uses BigInt integer arithmetic and no floating-point calculations, tolerance, true division, Garner, mixed-radix conversion, DynCRT or mid-stream scalar-X emission. Ingress is the explicit source boundary. The existing entropy/sharpening and manuscript-reading features remain separate standard-processing paths; they are not silently relabelled CRAM operations.

The 1,332-element STAR8 source range is exhaustively checked for target reads 36 and 37. Regression tests also cover nonzero winding, insufficient target precision, O8/T05/T03f controls and a simultaneous carry into the recumbent rail. This repository retires hosted CI, so the tests remain local and no workflow is added.


## S7 binary recovery proof-of-path

The current branch also adds an exact global Otsu binary recovery function. It reads each distinct opaque channel byte through S7 target 256, using the modulus-2 parking/overflow and modulus-11 crank-rank/shadow views together with a 768 recumbent sister (reduced period 128), then computes the histogram and Otsu rational score using BigInt cross-products. There is no floating threshold, true division or tolerance. The binary Y branch includes a Materialization receipt and retains the untouched source raster as its shadow.

A local synthetic manuscript with a horizontal paper gradient and dark geometric strokes is used as a known-answer fixture. The regression test checks the recovered mask against the ground-truth mask, confirms the source is unchanged, and confirms that the receipt is present. This is a proof-of-path and not a DIBCO leaderboard claim; global Otsu remains less adaptive than a validated local Sauvola route on difficult illumination.
