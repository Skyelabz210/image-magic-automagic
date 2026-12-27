# Powerful image tools with tested presets

## Goal

Integrate the useful Archimedes image machinery into ENHANCE! as a substantial local image-processing toolkit—not a research administration application.

The main flow is: open an image, select a tested baseline preset, compare the result, then fine-tune. “Research-grade” means correct implementations, preserved source precision, reproducible settings, declared limitations, and actual local tests. It does not mean adding provenance dashboards, review-paper screens, certification badges, or mathematical demonstrations.

## Agreed boundaries

- Presets lead; tested results supply selectable baselines with fine-tuning afterward.
- Preserve originals and baseline settings separately from adjustments.
- Research documents and calibration files stay local development references. Users open their own files; do not publicly serve the uploads or create a hosted library.
- Keep the Spectral theme and existing browser-first processing architecture.
- Do not expand Provenance or introduce new tracking requirements. Keep existing historical receipts intact and backward compatible; users should not have to open them to enhance an image.
- Preserve exact arithmetic and bounds where claimed, credentials, access controls, and useful local tests. No new hosted CI or administrative research gates.
- Retain optional Gemini assistance with explicit permission for preview transmission; ordinary preset use works without AI.

## Verified source findings

The machinery archive provides JavaScript image operators and Python recovery recipes. Python-only recipes need porting and parity tests; their names alone do not establish equivalent browser results.

The new archive, DOR-2 HTML, and review PDF uploads are byte-identical to their earlier counterparts. Use one implementation/reference copy of each, not duplicate tool pages.

The JavaScript catalog includes geometry, tone, filters, segmentation, reversible transforms, relighting, and band differences/ratios. Spectral Lab currently displays reference plates; the existing shared workspace and workers process RGBA images and probes.

The supplied NPZ contains 15 named 700 × 700 uint16 bands. Preserve their original values separately from display previews.

The older suite supplies a Python/FFmpeg video workflow, not a drop-in browser exporter. The review PDF remains a development reference, not proof of improved recovery on a user's image.

## Implementation order

### 1. Import and test the usable image engine

Inspect and import only required source from the machinery package, excluding repository metadata, temporary output, and embedded datasets. Adapt the JavaScript modules for the existing worker architecture. Keep required arithmetic helpers and remainder handling internal; do not expose their research demonstrations as pages.

Create an internal operator compatibility list. Run existing tests and add small independent integer-oracle checks for imported operations, edge cases, parameter ranges, transparent pixels, and declared reversibility. Compare browser ports with Python implementations where the intended recipe comes from Python. Repair defects by operation while continuing independent tools.

### 2. Tested preset library—the first usable milestone

Place a preset chooser at the start of Enhance. Each preset shows its purpose, short explanation, relevant controls, and the scope of testing. Keep an original/no-change reference.

Candidate recovery presets from the source:

- Natural colors: improve painted/written content against the ground.
- Faint marks: stronger treatment for washed-out marks and paint.
- Handwritten page: photographed writing with uneven lighting.
- Dense paint: a page largely covered by paint.
- Faint lines: local contrast and sharpening for line work.
- Paint layers: separate black, red, and blue reading views.
- Separate colors: false-color separation, explicitly labelled as such.
- White layer: isolate a supported brightness class; report when none is distinct.

Use exact source steps/defaults after inspection. Port missing Python-only operators instead of substituting loosely similar tools under the same recipe name. Offer a preset as a “Tested baseline” only after its implementation and documented quality claim have been checked on reproducible fixtures. Keep experimental candidates separate and make no blanket recovery guarantee.

Also integrate the existing JavaScript preset catalog: negative, value inversion, red/blue channel stretch, channel rotation, gentle/strong ground reveal, and relighting combinations. Label infrared-style and wavelength-themed RGB mixes as simulations, not actual spectral measurements.

Flow:

```text
Open image → Select baseline → Run → Compare original/result
                                  → Fine-tune → Rerun → Export
                                  → Reset to baseline
```

Changing presets resets only the recipe's adjustments. Changing the source invalidates prior results. Cancellation or an older result must not overwrite a newer source/run. There is no mandatory confirmation dialog.

### 3. Substantial Image Tools workspace

Organize real supplied operations into searchable categories, with clear explanations instead of mathematical jargon:

| Category | Tools |
|---|---|
| Geometry | Crop, flip, quarter-turn rotation, straighten, four-corner perspective correction, resize; advanced composed warp |
| Tone and color | Grayscale, invert, band/channel selection, channel mixing, levels, auto-levels, histogram equalization, channel stretch, contrast, value inversion |
| Detail and cleanup | Smooth, unsharp sharpening, difference-of-smooths band-pass, background flattening, manuscript reading view, median despeckle, CLAHE |
| Separation | Manual/Otsu/adaptive threshold, Sobel edges, dilation, erosion, top-hat/bottom-hat |
| Light and bands | Per-channel gain, relighting mixes, ground reveal, signed band difference, band ratio with explicit zero-denominator handling |
| Advanced reversible | Channel permutation, reversible color transform and inverse, invertible modular mapping with validated parameters |

Add a recipe stack: add, remove, reorder, enable/disable steps, edit parameters, reset, and compare outputs. Recompute from the preserved source; do not repeatedly apply adjustments to an already processed image. Allow portable recipe settings to be exported/imported as local files, with validated schemas and version compatibility.

Show only relevant controls and support full-resolution processing within explicit memory limits. Geometry-changing operations must invalidate or correctly transform dependent regions/masks; never retain misleading coordinates. Keep alpha semantics explicit and tested across imported operators.

### 4. Better viewer and efficient batch use

Add a before/after comparison, synchronized zoom/pan, fit-to-view, and accessible controls that work on phones. Show original, baseline, and tuned output distinctly.

Use the same recipe runner in Enhance, Image Tools, and Batch. Batch applies a chosen preset/recipe consistently with per-item progress, cancellation, and isolated failures. Provide processed images and a convenient grouped download with the chosen settings—not a forensic reporting workflow.

### 5. Full-precision band tools

Turn Spectral Lab into an operational band workspace while retaining useful reference plates.

Support local NPZ/NPY loading with bounded archive expansion, shape/dtype/byte-order checks, and rejection of object/pickled arrays. Preserve uint16 source planes; display scaling affects previews only. Show band selection, dimensions, sample range, and simple display-range controls.

Add band comparisons, differences, ratios, and compatible multi-band operations. Require matching dimensions, explain alignment assumptions, and never relabel a normal RGB photo as UV/NIR evidence. Validate all 15 supplied calibration bands locally without publishing the file. Do not infer sensor calibration, units, or physical wavelength accuracy from a label alone.

### 6. Useful DOR-2 algorithms, without research dashboards

Bring only image-producing or image-measuring tools into the advanced toolkit:

- Exact delayed-emission smoothing and integer kernels with declared boundary handling.
- Local summed-area statistics, variance, and orientation maps.
- Cross-band structure comparisons.
- Fraction-free cross-band prediction and exact residual views, where sufficient compatible bands are present.

Keep capacity checks, arithmetic helpers, and relevant test controls internal. Separate approximate analysis/display calculations from exact operator paths. Explain insufficient bands, invalid ranges, or unsupported settings plainly.

Do not add shell–anchor calculators, RRNS fault-injection dashboards, NTT planning screens, fiber research tables, phantom-study pages, Eclipse rune protocols, review-paper readers, or Merkle receipt interfaces. The Eclipse upload remains a development/design reference; useful color ideas may inform tool displays without creating a separate research section.

### 7. AI that recommends usable presets

Extend optional assistance to recommend only eligible, registered preset IDs and valid fine-tuning ranges. Explain what to try and why using permitted previews and supplied local measurements. Preserve the selected baseline when applying suggestions.

AI does not mark a preset as tested, invent measurements, recover unreadable text as fact, or claim pigments/tampering/physical wavelengths from a photo. Reject invalid recipe IDs and settings; handle unavailable/rate-limited AI without blocking local tools.

Retain Gemini as the preferred provider. Consult current Gateway SDK guidance before changing any Lovable Gateway calls and use the required SDK. No promise of free-tier availability or silent provider switch.

### 8. Local video support after the image toolkit

Add local video selection and user-selected frame preview with eligible fixed-setting recipes, comparison, and cancellation. Ordinary video remains RGB evidence.

Test browser codec, memory, timing, and audio handling before offering browser export. Where reliable local export is unavailable, provide a settings handoff and instructions for the supplied Python/FFmpeg workflow. Disclose re-encoding and support limits; do not upload videos or imply the browser directly runs the desktop Python suite. Image tools remain the first priority.

## Technical approach

Keep TanStack Start, the shared workspace, and the worker-based engine. Add a typed, versioned operator/preset registry, a single recipe runner, full-precision band representations, and bounded concurrency. Use tiling only where output parity has been established. Guard safe-integer calculations and use BigInt where the declared capacity requires it.

No new database, accounts, hosted storage, provenance subsystem, or research-report module is needed. Preserve current receipt functionality without extending it or requiring it in the main workflow.

## Acceptance checks

- Existing local tests pass; no additional hosted CI.
- Each tested preset has reproducible fixtures, stated test scope, real expected values, baseline parameters, and deterministic output. Known-answer synthetic tests and visual checks on real images are distinguished.
- Fine-tuning, reset, preset/source changes, cancellation, step ordering, and batch parity are exercised in the running app.
- Imported operators match independent oracles; exact/reversible claims have inverse/reconstruction checks, range guards, and boundary cases.
- NPZ import preserves source precision and rejects unsafe or incompatible inputs.
- Source images remain untouched; display conversions and simulations are clearly distinguished from measured data.
- AI output validation rejects unsupported IDs/settings/claims, and local tools work without AI.
- Viewer and tools are checked at the required desktop size and narrow phone layout; exports and batch downloads are exercised.
- Video support is reported per tested capability rather than promised universally.
- Private uploaded files are absent from publicly served assets and exported source bundles.
- Existing historical receipts remain readable; no new tracking or research-report workflow is introduced.

## Completion standard

Deliver the preset-first image toolkit before secondary band/video additions. Provide powerful usable controls with truthful test scope, not administrative research screens. Fix local correctness defects and keep research moving; external certification is not a condition for implementation.
