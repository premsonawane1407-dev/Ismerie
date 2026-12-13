# Asset Sources & Licensing Log

**Date:** 2026-12-10 · **Revision 2 (paper-cut direction)** · **Status:** research only. **No asset has been downloaded.** The "Downloaded assets" table in §7 is intentionally empty.

> **What changed in revision 2.** The art direction is now a handcrafted paper-cut theatre (`ART_DIRECTION.md`). That changes what we need to source:
> - **Demoted:** the 3D prop shortlist (formerly §3). Realistic photogrammetry-style props no longer belong in the scene. They are kept only as *proportion and silhouette reference* for hand-drawn paper pieces.
> - **Promoted:** paper and cardboard material scans (§4), and, above all, **who paints the faces, scenery and book spines** (§6). That is now the critical path of the whole project.
> - **Reduced:** Blender and 3D-model sourcing. The librarian is no longer a sculpted 3D model.

Every asset entering this project must be recorded in `public/assets/manifest.json` (template in §8) *at the time it is fetched*, and summarised in §7 of this file. "It was downloadable" is not a licence.

---

## 1. Rules (from the brief, made operational)

1. **Verify the licence on the source's own licence page or API before downloading.** Record the URL.
2. **Only CC0, public-domain-dedicated, or explicitly commercial-use-permitted licences**, plus licences we can satisfy (for example CC-BY with the credit shown on a Credits page).
3. **No paid or copyrighted material without authorisation**, and no "free download" sites that do not state a licence.
4. **Per-asset record:** source, author, licence, attribution text, format, resolution, intended use, retrieval date, checksum.
5. **Downloads happen only from a named URL or API ID**, never from a search-result redirect, and are saved into a fresh folder before being processed.
6. **Do not execute anything that arrives with an asset** (scripts, add-ons, installers).
7. **AI-generated imagery is not planned for anything user-visible.** Its copyright status and the generator's terms vary, and it is a poor fit for a "handcrafted" brief whose whole point is a human hand. The three installed generator skills (Tripo, Gemini image, ElevenLabs) need paid keys and are not to be used without your explicit approval (see `CLAUDE_TOOLS_AND_SKILLS.md`).
8. **Reference images stay private and are never traced or shipped.** This covers `theatre-mood.webp.png`, the 12 images added later, and anything from Righteous Robot / GRUFF. They inform composition, palette and construction only (`ART_DIRECTION.md` §8).

---

## 2. Source evaluation

"Verified" means I read the source's own licence page or queried its official API in this session. "Search only" means a web-search summary, to be re-checked on the source's own page before downloading.

| Source | Licence | Verification | Fit for the paper-cut direction |
|---|---|---|---|
| **ambientCG** — PBR materials | **CC0 1.0** | **Verified**: licence page read earlier; API queried again this revision for paper and cardboard | **Primary source for paper grain.** Ten matching materials (§4). |
| **Poly Haven** — models, PBR textures, HDRIs | **CC0 1.0** | **Verified** on `polyhaven.com/license`; API queried (522 models, 875 textures, 1,002 HDRIs) | **Secondary now.** Its texture list has **no paper or cardboard** (searched: paper, card, cork, canvas, linen, felt, parchment, foil). Useful for fabric weave, plaster and wood *reference*; HDRIs are probably unneeded. |
| **Smithsonian Open Access** | CC0 for items marked CC0; others have conditions | *Search only* | Possible source of **real antique paper, book-cover, marbled-paper and toy-theatre scans** for texture or ornament. No specific item chosen. Check each item's CC0 flag. |
| **Europeana / museum open-access collections** | Rights vary per item | **Not verified** | Candidates for toy-theatre and engraved-ornament *reference*. Check each item's rights statement. |
| **Sketchfab** | Per model | *Search only* | **Dropped** for this direction: its value was 3D props, which are no longer the plan. |
| **BlenderKit** | Mixed; some paid | **Not verified** | Do not use. |
| **Kenney** | CC0 (per publisher) | **Not verified** | Style mismatch. Do not use. |
| **Fonts (Google Fonts and similar)** | Mostly SIL OFL 1.1 | **Not verified** this session | The paper UI needs a hand-lettered or typewriter-style face (§5). Verify each font's own licence file before use; OFL generally permits web embedding. |
| **Your own scans and photographs** | You own them | n/a | **Best fit for "handcrafted".** A few real sheets of paper, scanned flat under raking light, beat any library (see §6). |

---

## 3. Poly Haven 3D props — *demoted to proportion reference (not downloaded)*

In revision 1 this was the prop shortlist. Under the paper-cut direction these meshes would clash with the flat painted-paper look, so **none is planned for the scene.** I keep the table because their *proportions and silhouettes* are useful when designing hand-drawn paper furniture (for example how tall a library ladder is relative to a chair). All CC0. Authors and polycounts came from Poly Haven's API on 2026-12-10.

| Poly Haven ID | Author(s) | Tris (approx.) | Use as reference for |
|---|---|---:|---|
| `wooden_bookshelf_worn` | Ulan Cabanilla | 10,106 | Bookshelf proportions |
| `GothicCabinet_01` | Kirill Sannikov | 12,170 | Wing furniture silhouette |
| `book_encyclopedia_set_01` | John Malcolm | 67,306 | Book sizing and spine variety |
| `fancy_picture_frame_01` | Rob Tuytel, Rico Cilliers | 938 | Ornate frame profile |
| `ClassicConsole_01` | Kirill Sannikov | 7,566 | Side table / desk silhouette |
| `ArmChair_01` | Kirill Sannikov | 5,626 | Reading armchair |
| `vintage_oil_lamp` | Monsta3D | 7,208 | Desk lamp |
| `vintage_grandfather_clock_01` | Yann Kervran, James Ray Cock | 12,604 | Tall background clock |
| `marble_bust_01` | Rico Cilliers | 17,456 | Shelf decoration |
| `antique_ceramic_vase_01` | James Ray Cock | 9,408 | Shelf decoration |

**Not found in Poly Haven's model list** (searched for *globe, bell, quill, ink, scroll, telescope, typewriter, ladder-library*): a **globe, bell, quill/inkwell, library ladder, antique writing desk**. Under the paper direction these are drawn and cut by hand anyway.

**One exception worth keeping open:** if a cut-paper prop turns out to need a *3D* hero object (for example a real brass-like globe on the desk), a CC0 mesh could be rendered flat-shaded and painted over. Nothing is planned; decide at M4.

## 4. Paper and cardboard materials *(verified in the ambientCG API on 2026-12-10; not downloaded)*

All are **CC0 1.0 on ambientCG**. Sizes are the zip download sizes the API reports, so one 1K JPG set is about 3–8 MB. I have **not looked at the images**; each needs a visual check, because "paper" in a PBR library usually means a *packaging* look.

| ambientCG ID | Tags (from the API) | Creation | 1K JPG | 2K JPG | Possible use |
|---|---|---|---:|---:|---|
| `Paper001` | paper, white | approximated | 5 MB | 16 MB | Main cut-out sheet, white |
| `Paper003` | creased, paper, white | approximated | 3 MB | 8 MB | **Creased** layer for the folded-curtain and skirt panels |
| `Paper006` | beige, brown, paper | approximated | 5 MB | 18 MB | Warm paper for ground, props |
| `Paper002` | brown, cartonage, paper | approximated | 6 MB | 20 MB | Board for set pieces |
| `Paper004` | brown, package, packing, paper | approximated | 8 MB | 29 MB | Heavier brown packing paper |
| `Paper005` | brown, cardboard, packaging, paper | approximated | 5 MB | 18 MB | Cardboard flats |
| `Cardboard002` / `Cardboard004` | brown, clean, smooth | procedural | 6 MB | 23 MB | Clean card edges and backs |
| `Cardboard001` / `Cardboard003` | broken, torn | procedural | 6–7 MB | 23–25 MB | **Torn / exposed-core edge** detail |

**How these are used.** They do not become the *picture*. The picture is painted art (§6). Instead they supply three things: (1) a subtle **grain/roughness/normal** pass multiplied over the painted colour, (2) the **edge material** of the extruded side faces (cut card shows a pale, fibrous edge), and (3) detail for folds. Memory budgets are in §9: *texture memory, not triangle count, is the cost* of this style.

**Other CC0 material still to look for:** fabric weave for the *printed* look of costume paper (`quatrefoil_jacquard_fabric`, `rough_linen` exist in Poly Haven, as detail maps only), and a **gold-foil / metallic paper** pattern for the proscenium (none found yet; a shader or a hand-painted gilt texture may be better than a scan).

## 5. UI and lettering

The paper-styled UI (`ART_DIRECTION.md` §5.5) needs fonts and a few paper textures.

| Need | Plan | Status |
|---|---|---|
| Title and caption lettering | Choose one display face that looks hand-lettered or letterpress, and one plain readable body face. | **Not chosen; licences not verified.** Verify each font's licence file (SIL OFL 1.1 or equivalent) before use. Self-host the files so no request leaves the page. |
| Paper-label and button textures | Reuse the §4 paper maps or a scanned sheet; cut shapes in SVG/CSS | Minimal at M1; grows at M4 and M7; polish at M9 |
| Icons | Draw as cut-paper SVGs | M4 onwards |

## 6. The art-production problem *(the new critical path)*

Procedural code can produce shapes, fold geometry, shadows and grain. It **cannot** produce a charming painted face, a convincing painted library backdrop, or a few hundred varied book spines in a hand-made style. Those need an illustrator's hand. Options, with their trade-offs:

| Option | Pros | Cons / risks |
|---|---|---|
| **You (or a collaborator) paint or draw them** and I build the pipeline | Best fit for "handcrafted"; clear ownership; no licence questions | Needs an artist's time; I can only specify, slice and assemble |
| **Commissioned illustrator** | Highest quality ceiling | Cost and lead time; a written licence is needed |
| **I author procedural placeholder art** (flat painted shapes with hand-wobble, seeded colour variation) | Unblocks M1/M2 at once; fully ours; zero licence risk | Reads as "programmer art" at close range; **must be labelled as placeholder** and replaced |
| **Scan real paper and hand-cut pieces yourself** (physical) | Most authentic; gives real cut edges, fibres and fold shadows | Needs time, a phone or scanner and a table |
| **AI image generation** | Very fast | **Not recommended.** Poor fit for a handcrafted brief; copyright and terms uncertain; needs a paid key; the style would drift between pieces. Only with your explicit approval |

**Recommended plan:** procedural placeholders at M1–M2 to prove the pipeline and the look, with the face and key set pieces replaced by real painted art as soon as you choose a route. Judge the face first (spike **S1**, the face-first spike at the start of M2; see `ARCHITECTURE_AND_ROADMAP.md` §6) before the body is built.

### 6b. Librarian sourcing options (replaces the old 3D-modelling table)

| Option | Notes |
|---|---|
| **Painted face plates and hair layers by an artist, built into paper parts in code** | Recommended. Six expression pieces plus a neutral base; brows, eyes and mouths are separate swappable cut-outs. |
| Procedural face (vector shapes) as an interim | Good enough to prove expression logic and parallax; not good enough to ship. |
| Sculpted 3D head in Blender | **No longer the plan.** `character appearance.txt` assumed it; the paper-cut directive replaced it (`PROJECT_AUDIT.md` C10). Blender remains optional for baking and packing only. |
| AI text/image-to-3D (the Tripo skill) | **Not recommended.** Blob topology, no clean part separation, paid key, uncertain terms. |

---

## 7. Downloaded assets

| ID | Source | Licence | Local path | Date | Notes |
|---|---|---|---|---|---|
| `@mediapipe/tasks-vision` 1.3.0 (WebAssembly runtime, `vision_wasm_internal.js/.wasm`) | npm | Apache-2.0 | copied from `node_modules` into `public/mediapipe/wasm/` by `tools/copy-mediapipe.mjs` (git-ignored) | 2026-12-10 | Hand tracking (M8). Self-hosted, pinned. About 15 MB; loaded only when the camera is turned on. |
| **Enhanced assets set for Ismerie** (nine PNG sheets: expression faces, blink and mouth stages, hands, hair, blouse, waistcoat, sleeves, skirt, legs, shoes, and an assembled reference figure) | **Supplied by the user** (the file names show they were made with an image generator); in `references/the enhanced assets set for ismerie/`, private, git-ignored | The user's own material; not published | Cut by `tools/ismerie/build-assets.mjs` into `public/ismerie/*.png` + `manifest.json` (**committed from 2026-12-13 with the user's go-ahead: only the 51 pictures the app draws with, about 4.5 MB; the sheets themselves stay private**) | 2026-12-13 | Used only for the optional textured librarian (`src/puppet/ismerie/`). Shipped with the app now that the user has allowed the cut pictures in use to be published; the sheets are not. Added 2026-12-13 (later): `Smile stages (clean background).png`, the six smile faces again on a transparent background, converted from a WebP you attached; it replaces the grey-background copy (`Gemini_Generated_Image_h1a6nwh1a6nwh1a6.png`, now unused) and gives the delighted face. Added 2026-12-13: `Forest Green Inner-Leg Garment Panels.png` (the inner layer under the skirt, used), `Gemini_Generated_Image_h1a6nwh1a6nwh1a6.png` (six smile-stage faces, used) and `2.png` (a byte-for-byte copy of the gaze sheet, ignored). Used: the six expression faces, the five blink faces, the five mouth-stage faces and the five gaze-and-brow faces (as transition frames), the hands, hair, blouse, waistcoat, sleeves, forearms, skirt, legs and shoes. Not used (and not saved): the six side skirt strips, the first mouth and gaze stages (a gentle smile again) and the assembled figure. |
| `hand_landmarker.task` (MediaPipe hand model, float16, version 1) | `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`; **download approved by the user in chat, 2026-12-10** | Apache-2.0 (Google, published with MediaPipe) | `public/mediapipe/hand_landmarker.task` (committed) | 2026-12-10 | 7,819,105 bytes, SHA-256 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`. A zip bundle of the hand detector and landmark models. Loaded only when the camera is turned on. |

## 8. Manifest record template (`public/assets/manifest.json`)

```jsonc
{
  "id": "ambientcg:Paper001",
  "name": "Paper 001",
  "source": "ambientCG",
  "sourceUrl": "https://ambientcg.com/view?id=Paper001",
  "apiUrl": "https://ambientcg.com/api/v2/full_json?id=Paper001",
  "author": "(as listed on the asset page)",
  "license": "CC0-1.0",
  "licenseUrl": "https://docs.ambientcg.com/license/",
  "attributionRequired": false,
  "attributionText": "Optional courtesy credit: ambientCG (CC0)",
  "retrievedOn": "YYYY-MM-DD",
  "originalFormat": "zip of JPG maps",
  "originalResolution": "2K",
  "processedFile": "assets/materials/paper-01.ktx2",
  "processing": ["pick colour/roughness/normal", "tile-check", "resize to 1k", "KTX2 (UASTC for normal, ETC1S for colour)"],
  "sha256": "…",
  "intendedUse": "Grain and edge detail for cut paper pieces",
  "notes": "Licence page URL to be re-read at fetch time."
}
```

For hand-made art the same record applies with `source: "original"`, `author`, `license: "owned"` (or the commissioning agreement), and the source file (SVG, PSD, KRA) kept under `art-source/`.

## 9. Optimisation pipeline and proposed budgets

Tools verified on npm: `@gltf-transform/cli` 4.5.1 (MIT), `gltfpack`/`meshoptimizer` 1.3.0 (MIT). Textures are converted to **KTX2 (Basis)** or WebP; geometry is small enough that compression is secondary.

**Why the numbers changed.** A paper-cut scene has *few triangles and a lot of unique painted pixels*. An uncompressed 2048×2048 RGBA texture is about **16.8 MB** of GPU memory (about **22 MB with mipmaps**); KTX2 cuts that roughly 4–8×. So the budget is expressed in **texture memory**.

**Proposed targets** (to be validated on real devices, not measured yet):

| Budget | Desktop | Mobile |
|---|---|---|
| First-load transfer | ≤ 25 MB | ≤ 15 MB |
| GPU texture memory (compressed, with mips) | ≤ ~250 MB | ≤ ~100 MB |
| Largest single painted texture | 2048² | 1024² |
| Librarian: separate parts | ~60–120 pieces sharing 1–3 atlases | ~60–120, 1 atlas at 2048² |
| Whole-stage triangles (extruded pieces; instanced books) | ≤ ~150k | ≤ ~60k |
| Draw calls | ≤ ~200 (merge or batch by atlas) | ≤ ~100 |

Many separate paper layers means many *materials*; the plan is to **share atlases and one paper shader** so draw calls stay low.

**Measured at M9 (2026-12-11), and the limits the tests now hold** (desktop, one AMD integrated card, headless Chrome at 1440×900; run `npm run test:browser` and `npm run test:budget` to check them):

| Budget | Design target (M1 guess) | Measured | Limit in the tests |
|---|---|---:|---:|
| First-load transfer | ≤ 25 MB | **427 kB** gzipped (physics 1.6 MB and the hand tracker load later, on demand) | 600 kB |
| GPU texture memory | ≤ ~250 MB | **about 42 MB** (28 shared pictures behind 739 texture objects) | 100 MB |
| Draw calls a frame | ≤ ~200 | **about 760** (1,930 before baking; the librarian alone is about 380) | 1,000 |
| Triangles a frame (shadow pass included) | ≤ ~150k | **about 365k** (512k before) | 520k |
| Meshes / materials | "a handful" of materials | **376 / 260** (584 / 1,100 before) | 420 / 320 |
| Script time a frame | — | **about 9 ms** (22 ms before), 60 fps | 25 ms |

The draw-call and triangle targets were set before the librarian was designed as about 190 separate cut pieces, and are replaced by what is measured and defended here. The cost that mattered was not triangles but the renderer's per-material set-up, which baking and material sharing removed.

## 10. Credits
CC0 assets need no credit, but I recommend a "Credits" page listing each source and author as a courtesy and as an audit trail. It is **mandatory** for any CC-BY asset, and every commissioned or collaborator-made asset should be credited as agreed.
