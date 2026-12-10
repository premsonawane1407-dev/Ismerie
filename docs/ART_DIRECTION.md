# Art Direction — Handcrafted Paper-Cut Library Theatre

**Date:** 2026-12-10 · **Status:** authoritative. This document records the most recent explicit art direction and how it reconciles with earlier material. Where it conflicts with the original master brief, `lesgo1.txt` or `character appearance.txt`, **this document wins** (see §2).

> **One-line vision:** someone built a tiny European library theatre by hand out of paper, cardstock and cardboard, put hand-painted paper puppets in it on real strings, photographed it under warm cinematic light, and then made it interactive.

---

## 1. The directive (your "Critical Art Direction Update", preserved)

The theatre adopts a **handcrafted paper-puppet film aesthetic**, inspired by the *medium and craftsmanship* of paper filmmakers such as Righteous Robot (Julian Curi). The creator's own characters, designs, sets and artwork must **not** be reproduced.

**1 · Visual language.** An elaborate miniature world physically built from paper, cardstock, cardboard and hand-painted materials, feeling like a handcrafted animated short. *Avoid:* conventional realistic 3D game graphics, generic low-poly characters, flat vector illustration, generic cartoon art. *Communicate:* handmade craftsmanship, hand-painted surfaces, layered paper construction, cut-out silhouettes, visible paper edges, slightly imperfect geometry, rich miniature environments, expressive paper characters, cinematic light and shadow.

**2 · The librarian.** A beautiful adult **female** librarian as a handcrafted articulated **paper** marionette: attractive stylised face, expressive almond-shaped eyes, carefully painted brows, defined lips, delicate nose, subtle painted blush, **dark chestnut layered paper hair**, elegant vintage European librarian outfit (cream blouse, burgundy *or* forest-green waistcoat, long vintage skirt), delicate miniature accessories. She must look physically constructed from separate paper pieces; facial features look hand-painted or separately applied; hair is *layered cut-paper shapes*, not a single smooth mesh; clothing shows paper folds, overlaps and texture. **She must not look like a normal human game character with paper textures applied.**

**3 · Construction.** Separate articulated components: head, facial features, hair layers, neck, torso, waistcoat, upper arms, forearms, hands, pelvis, thighs, lower legs, feet. Each part has independent geometry, **pivot, local position, rotation, layer order, material, thickness**. Overlapping artwork hides gaps during movement.

**4 · Paper material system.** Reusable paper materials: fine grain, cardstock, watercolour paper, painted paper, slightly rough cut edges, layered thickness, folded cardstock, hand-painted surfaces. Not plastic, not smooth vector art. Subtle roughness, normal detail and edge shading; small imperfections; **don't overdo noise or distressing.**

**5 · Environment.** The whole set follows the same aesthetic: paper-cut bookshelves, layered books, paper window, painted walls, cardboard furniture, paper decorations, handcrafted desk, miniature chair, paper books and accessories, layered stage scenery. Independent layers create real depth.

**6 · Hybrid rendering.** Textured 2D paper cut-outs, thin extruded paper geometry, independent 3D objects, layered planes, hand-painted textures. Three.js provides depth, perspective, shadows, lighting, parallax, camera, interaction and animation. **Do not flatten the environment into one image; do not make everything a conventional realistic 3D model; the paper construction must stay visually apparent.**

**7 · Puppetry.** Keep the traditional marionette: visible fine strings and an overhead wooden control bar; a coherent mechanical rig using pose animation, joint constraints, string constraints, physics and secondary motion. The paper character bends and rotates naturally without looking like a rigid flat picture.

**8 · Animation aesthetic.** Preserve the handmade physicality. Avoid overly fluid, rubbery or cartoonish motion. Prefer **slightly stepped handcrafted movement**, expressive head turns, small body sways, natural joint rotations, subtle paper-part overlap, gentle settling, carefully timed gestures. Support scripted performance and direct control.

**9 · Depth layers.** Back wall · window · painted background scenery · bookshelves · furniture · puppet · foreground props · curtains · stage frame — with depth, occlusion and lighting making it feel like a photographed physical miniature.

**10 · Quality bar.** An exceptionally detailed handmade paper puppet film transformed into an interactive browser experience, where every object could physically be cut, painted and assembled; the paper aesthetic is consistent across character, theatre, props, backgrounds **and the visual interface**.

---

## 2. Authority order and the conflicts it resolves

Three documents describe the character and the look. Their timestamps and content:

| Source | When | What it says |
|---|---|---|
| Master brief (the long prompt) | first | **Older male** librarian; 3D modelled, skinned/rigged GLB marionette; PBR walnut/brass/velvet theatre; "do not use flattened images" |
| `character appearance.txt` | 14:31 | **Female** adult librarian; "a detailed 3D head", "proper 3D model with a reusable skeleton", wooden or crafted joints; outfit, hair, expression list, personality |
| This directive | latest | **Female** adult librarian built from **layered paper parts**; hybrid 2.5D/3D paper theatre |

| # | Conflict | Resolution |
|---|---|---|
| A1 | Older male → adult female | **Female** (two later sources agree). The old "grey hair, round spectacles, older man" spec is retired. |
| A2 | "Detailed 3D head / 3D model with skeleton" (file) vs "layered paper parts" (directive) | **Directive wins.** Her head is a *stack of layered paper pieces with real depth*, not a sculpted mesh (§5). The file's goals (expressive eyes, beautiful face, personality, outfit, "unmistakably a physical puppet") are all kept. |
| A3 | "Wooden or crafted joints, visible mechanical connections" (file) | **Kept, in paper-craft form:** brass-paper-fastener (brad) joints with small ring washers, visible at shoulders, elbows, hips, knees. Fits the paper medium *and* the brief's "visible mechanical connections". |
| A4 | Original brief: "do not use a single flattened character image / do not divide a photograph into pieces" | **Reinterpreted.** Disallowed: *one* flat picture, or a photo sliced into parts. Allowed and required: separate painted paper parts, each a **thin extruded body with real thickness and parallax**, assembled as a layered puppet. |
| A5 | Original brief: PBR walnut, brass, velvet | **Reinterpreted as paper analogues:** walnut-brown painted cardstock with printed grain; gold-foil paper; folded, painted burgundy paper curtains with gilt paper fringe. Real wood stays for the **control bar** (the directive says wooden). |
| A6 | Earlier planning chat: "2.5D flat planes, orthographic" (rejected by the master brief) | **Partly restored.** The directive explicitly re-admits layered planes, at real depth, under a perspective camera. |
| A7 | Skinned GLB character + Blender as primary character tool | **Mostly retired.** A paper puppet is a hierarchy of **rigid pieces**; no skinning. The character's *art* becomes the critical asset, not a modelled mesh (see `ASSET_SOURCES.md`). Blender is optional. |
| A8 | Facial expression list | **Merged:** the file's six (gentle smile, curious, focused reading, surprise, delight, thoughtful) replace the older six; delivered by **swapping hand-painted face pieces**, as real paper puppets do. |
| A9 | Mood image (warm amber vs violet) vs the new references | Kept as the *lighting* reference (warm key, cool violet shadow, practicals). The paper references govern *materials and construction*. |

---

## 3. What I could and could not study

Studied the *medium*, not the creator's designs. I have not copied or traced anything.

| Reference | Accessed? | What it contributed |
|---|---|---|
| righteousrobot.com/about | ✔ text read | The creator describes themselves as best known for **paper puppetry and animation**, with a Directing and Fine Art background and a childhood of building worlds from toys, tape and cardboard. Nothing technical about method. |
| YouTube — *GRUFF | A Short Film* | Title and description only (I can't watch video) | Describes it as a **handmade paper short film designed, built, puppeteered and edited by one person over almost three years.** It is physical stop-motion, not simulation. This is why "slightly stepped handcrafted movement" is in the directive. |
| YouTube Shorts (two) | Titles and captions only | One is a making-of for paper characters for a stop-motion project; the other a wrap-up note. **No footage was viewed.** |
| *"How Paper Puppets TALK"* / *"Making detailed paper faces"* (named in the directive) | **Not located** — the links you gave point to the channel page, not to specific videos | If you send the video links, or describe the technique, I'll incorporate it. Until then the face-swapping approach in §5 is my proposal from general paper-puppet practice, not from those videos. |
| 13 images in `references/` | ✔ all viewed (six more arrived mid-session; five are `.avif`, which I rendered through the browser pane because my image reader can't open that format) | See §4 |
| A frame of the *Making PAPER People…* Short | ✔ one frame seen while the page played | A paper gunslinger puppet, with an on-screen caption saying the show is shot "primarily through stop motion". Confirms the medium. |
| Saved "Puppet Theatre Website Design" page | ✔ read | It is the full ChatGPT conversation that produced `idea.txt`, `lesgo1.txt` and the master brief. Contains **no T001 spec** and no decisions beyond those two files plus the brief. |

> **Not accessed:** the video frames. If motion references matter (cadence, how the face swaps look), a short screen recording or frame grabs from you would help far more than my reading of titles.

---

## 4. The reference images (all private references; none may ship)

Provenance is unknown for all but R7. Several look like generated or composited images. I cannot confirm that, and it doesn't change how they're used.

| ID | File (shortened) | What it shows | What we take |
|---|---|---|---|
| R1 | `theatre-mood.webp.png` (1024×768) | Warm key, cool violet shadows, practical glows, hanging cables | **Lighting**: warm/cool contrast, practicals, strings catching light, motes, shallow depth of field |
| R2 | `ZA_FD3OV…pJA-.jpg` (1024²) | Grand stage: burgundy swag curtains with gold fringe and tassels, arched moonlit window flanked by two bookshelves topped with medallion portraits, wall candle-sconces, writing desk with quill and papers, green tufted armchair, overhead spot beams, plank floor | **Composition target for M1.** It matches the brief's list almost item for item. Palette confirms burgundy + forest green + gold + walnut. |
| R3 | `0WZehIEU…QRVg.jpg` (1031×580) | **Photographed physical miniature** village, lit windows, cobbled street, cotton-wool clouds, a puppet in a window | The "real photographed set" feel: warm window practicals, tactile plaster/wood/stone, depth through layered buildings |
| R4 | `e649pXxd…X4kK.jpg` (980×549) | **Layered paper-cut diorama stage**: stacked cut trees, houses, bunting lights, glowing windows, folded cloud shapes | **Primary paper-set reference:** layered cut shapes, visible edges, warm interior glow, bunting, rich small details |
| R5 | `WT3nrlCy…CzsQ.jpg` (1200×686) | Toy theatre in a hinged case: painted proscenium, velvet-look curtains with tassels, painted backdrop, small dolls, spot beams on a plank floor | Toy-theatre *structure*: ornate frame, swagged valance, tie-backs, painted flat backdrop, hinged wings |
| R6 | `c1FaySZw…G1-2.jpg` (1192×850) | A 3D-editor view of **three flat planes at different depths** (background / middle / foreground) with a character plane (labels are in Russian) | The **layered-plane technique** itself: separated depth planes in one 3D space |
| R7 | `qR0htKc3…wVo0.jpg` (1200×675) | Promotional still from *GRUFF* (Righteous Robot): paper puppets, painted faces, creased paper clothing, layered desert backdrop | **Craft quality bar:** large almond eyes with painted lids and lashes, painted brows, visible paper grain, folded and creased garments, rolled/layered paper hair, cut-paper silhouettes, rim light. **Do not reproduce these characters, costumes or the logo.** |
| R8 | `Screenshot 2026-12-10 144300.png` (240×362) | Close-up of a physical paper puppet's head and upper body on a cutting mat, an animator's fingers at the edge | Painted face detail, glossy black paper clothing, scale of the pieces |
| R9 | `hq720.avif` (405×720) | **Assembly in progress:** hands place the face plate with tweezers on a paper puppet in a purple textured-paper blouse and dark crumpled-paper trousers; scissors, markers and a craft knife on an orange mat | **The best construction evidence:** the face is a *separate plate*, hair/hat are separate layers, garments are separate cut pieces of different papers |
| R10 | `oardefault.avif` (405×720) | Full-length puppet in a long white **folded-paper gown** with a front split, a layered hat, a hand-made paper bouquet, an animator's hand, green backdrop | Gown built from **creased panels**, which supports hinged skirt panels; tiny paper props (flowers) as hand-made objects |
| R11 | `oardefault (1).avif` (405×720) | Puppet in a black paper suit with glossy lapels; face with painted eyeshadow; layered hat; hand adjusting it; blue backdrop | **Paper variety:** matte cut suit versus *glossy* paper highlights on the lapels |
| R12 | `oardefault (2).avif` (405×720) | A male paper gunslinger: angular layered face, moustache of layered paper, wide-brimmed hat, ammunition belt with tiny cut pieces, **real twine** used as rope | **Real materials mixed in** (twine); cut fingers; hats built from stacked pieces |
| R13 | `oardefault (3).avif` (405×720) | Extreme close-up of a painted face: almond eyes with lids and eyeshadow, brows, lips, blush; hair and hat as stacked layers; a small **pivot pin/eyelet** visible on a hair piece | **Face target for the librarian's quality bar:** hand-painted features, soft tonal blush, visible pin-through joints |

R8–R13 are making-of thumbnails of the same creator's characters. They are **craft references only**; no character, costume or face may be reproduced (see §8).

**Seven more files arrived while M1 was starting** (15:05–15:09; named here by the first characters of their long file names). The two `.webp` files are byte-identical. I also made two copies from your chat attachments, `R14-outfit-photo.webp` and `R15-paper-puppet-design.webp`. They duplicate R16 and R19 below. **I have not deleted or renamed any of these files.**

| ID | File | What it shows | What we take |
|---|---|---|---|
| R14 | `wOhwme…jpg` (794²) | Paper dolls with separate cut-out outfits laid on a carved walnut table, with an old encyclopedia, compass, ink bottle and quill, magnifying glass, dried leaves, scissors | **Costume as separate layered pieces**; the prop vocabulary (compass, quill, magnifier, books with gilt tooling); carved walnut as a texture reference |
| R15 | `YmD9E3…jpg` (794²) | A second paper-doll sheet: school-style outfit with a bow and long dark skirt, a heavy gown, a handbag, a hairband, a fountain pen, a sealed scroll in a bottle | More costume-piece ideas; dark-academia palette (forest, aubergine, brown, cream) |
| R16 | `AEqlL2…jpg` (734×855), also `R14-outfit-photo.webp` | Photo: cream blouse with lace collar and ribbon bow, burgundy pinafore with lace-up waist, holding an old book | **Outfit reference** for blouse, ribbon and silhouette |
| R17 | `s5L-Di…jpg` (880²) | Photo from behind: burgundy waistcoat and bustled skirt, flat boater hat with bow, in a **forest-green panelled library** with candelabra, framed botanical prints, a turquoise tile frieze and a plaid armchair | **Set reference: green panelled walls, glazed cabinets, tile frieze, candelabra, prints** |
| R18 | `vzNGkG…jpg` (650×975) | Photo: burgundy waistcoat with brass buttons and a brooch, puffed cream sleeves with lace cuffs, long skirt with lace and a frill, boater hat, in front of green glazed cabinets | **Outfit reference** for the waistcoat, brooch, cuffs and skirt hem |
| **R19** | `8245ff2c…webp` = `3120d419…webp` (864×1152), also `R15-paper-puppet-design.webp`; **you also sent it in chat twice** | **A flat-laid paper puppet design:** wavy chestnut bob in layered strips with a hairpin, almond eyes, soft blush, high lace collar with a brooch, burgundy waistcoat with four brass buttons, **accordion-pleated forest-green skirt**, jointed arms with brass fasteners at the shoulders and elbows, Mary Jane shoes. Likely the "attached female paper character image" in the directive | **The primary costume and construction reference for our librarian** (you asked for it explicitly). Not copied: our face, hair and proportions differ (see §10) |

R14–R19 look like a mix of e-commerce photos and AI-style compositions. Provenance is unknown, so they are private references only, like the rest.

### What R8–R13 show (observations, not assumptions)
- **Faces are plates.** A flat, hand-painted face plate sits *on* the head, with hair and hat as separate stacked layers above and behind it.
- **Different papers for different jobs:** matte cut paper, glossy paper for shiny fabric, textured paper for knit-like cloth, crumpled paper for trousers.
- **Folded gowns are panelled** (R10), not smooth cloth.
- **Real small materials** (twine, miniature paper flowers) are mixed in for props.
- **Joints are pins/eyelets** under overlapping pieces (R13), consistent with the brass-fastener joints in §5.2.
- **Focus and light in close-ups:** shallow depth of field, soft key, saturated flat colour backdrops.

Also relevant: the saved page records you explicitly ruling out "Marionette Theatre, Back in 3D". The Librarian concept is therefore a deliberate rollback to your own idea.

---

## 5. Technical translation (proposed)

### 5.1 Paper as a rendering system
| Element | Approach |
|---|---|
| **Cut shapes** | Author silhouettes as vector outlines (SVG paths). Convert each to a `Shape` and `ExtrudeGeometry` with a **paper-thickness depth** (miniature-scale fractions of a millimetre up to ~1.5 mm for legibility). Real cut edges, real side faces, exact shadows, no alpha sorting. (three.js ships an `SVGLoader` for this; confirm at install.) Alpha-cut quads only for tiny details such as fringe. |
| **Front/back vs edge** | `ExtrudeGeometry` gives separate material groups for the faces and the sides, so the **painted face** and the **paper core colour** can differ. White core for painted cardstock; brown for kraft; corrugated flute lines on thick cardboard edges. |
| **Surface** | Painted colour map + paper-grain normal/roughness detail (tileable CC0 paper scans exist, see `ASSET_SOURCES.md`) + a subtle hand-painted unevenness. Roughness high (~0.85–0.95); no gloss except deliberate gold foil. |
| **Layering and z** | Each piece belongs to a depth plane. Separation is at least the paper thickness, with a tight camera near/far range to avoid z-fighting. **To be validated in the M1 spike.** |
| **Shadows between layers** | This is the single most important cue for "physical paper". Every layer casts and receives soft shadows from the key light. Static layers get baked or contact AO where cheap. |
| **Backlit paper** | Windows, lanterns and paper lamps use an emissive translucency approximation, not full transmission (too costly), plus a warm glow bleed. |
| **Folds** | Curtains, skirt, valance and waistcoat use **accordion/pleat geometry with crisp creases**, faceted normals and a printed or painted tonal ramp, not smooth cloth simulation. |
| **Imperfection** | Seeded per-piece variation: slightly uneven outlines, tiny edge nicks, hand-painted colour wobble, occasional glue seams. Strict restraint, as the directive says. |
| **Light** | Warm key, desaturated cool shadows, practicals (sconces, lamp, window), footlights; shallow depth of field on distant layers. |

### 5.2 The paper librarian
**Hierarchy of rigid pieces.** No skinning. Each piece has a pivot, a local transform, a layer order, a material and a thickness, exactly as the directive requires:

```
pelvis ─ torso ─ neck ─ head-assembly
   │        ├─ upper-arm L/R ─ forearm ─ hand (swappable)
   │        └─ waistcoat, collar, blouse layers, brooch
   └─ thigh L/R ─ shin ─ foot (shoe)         skirt: 4–5 hinged panels over the legs
```

| Design question | Proposal |
|---|---|
| **Head turns** | A flat paper head becomes edge-on when it turns. So the head is a **stack**: back hair, head plate, face plate, front hair layers, ears, nose, spectacles and fringe at slightly different depths. Rotation gives real parallax up to about ±30°; beyond that swap the face plate for a 3/4 view. |
| **Expressions** | **Swappable hand-painted pieces**: eyes (open, narrowed, wide, down-cast), brows, mouths (smile, soft "o", small neutral) and blush. The six required expressions are combinations. Motion energy (from the solver) can nudge brow and mouth choice, the idea borrowed from Peppy. |
| **Joints** | Overlapping rounded discs at shoulder, elbow, hip and knee hide gaps, plus a visible **brass fastener** on each. |
| **Hands** | Small paper hands with 3–4 pose variants (open, point, hold, relaxed), swapped by action. |
| **Hair** | Dark chestnut **layered cut-paper strips** (bun or waves) as separate layers, with a few loose paper locks that sway as secondary motion. |
| **Skirt** | A long skirt hides the legs. A real paper puppet would use **hinged panels** that swing with the hip and knee motion, and fold when she sits. Shoes peek out below. This is also how a walk stays legible. |
| **Accessories** | Brooch, buttons and spectacles are tiny separate pieces. |
| **Strings** | Fine thread to hidden or visible tabs on head, shoulders, wrists, waist and knees (skirt panels). The wooden control cross stays real wood. |

### 5.3 Physics stays; it just drives paper
The custom particle skeleton from `ARCHITECTURE_AND_ROADMAP.md` still resolves the body. Each paper piece simply follows its bone's transform, so the paper puppet **bends and swings as a rigid-piece assembly** and can never look like one flat picture. Mass distribution, string slack/taut behaviour and joint limits are unchanged.

### 5.4 Handcrafted cadence ("stepped" motion)
GRUFF is physical stop-motion, so the directive asks for slightly stepped movement. Proposal: a **cadence setting that quantises how often the paper pieces' transforms are updated**, while physics, input and the camera stay smooth.

| Mode | Piece update rate | Use |
|---|---|---|
| Smooth | every frame | accessibility / reduced-motion alternative |
| **Subtle (proposed default)** | ~24 Hz, with a tiny timing irregularity | gentle handmade feel, still responsive |
| Stop-motion | ~12 Hz ("on twos") | strong stop-motion look; may feel laggy while dragging, so reduce during direct control |

Strings follow the same cadence at the puppet end so attachments never visibly disagree.

### 5.5 Interface in paper
The UI uses the same material language: paper tabs, ribbon labels, stitched or taped edges, hand-lettered headings from a **licence-checked** font. **Not** glassy dashboard panels. No fonts have been chosen or verified yet.

### 5.6 Performance advantage and risk
Flat painted pieces are cheaper than realistic meshes: tens of pieces for the puppet, and static scenery layers can be merged per depth plane. The cost shifts to **texture memory** (many painted layers), so use atlasing and KTX2/WebP compression, and budget texture megapixels instead of triangles.

---

## 6. The art-production problem (the new critical path)

Under this direction the quality bar depends mostly on **2D artwork**: the librarian's face, hair, clothing prints, book spines, wall and window paintings, ornamental borders.

| Option | Fit | Risks |
|---|---|---|
| **Procedural, in code** (vector shapes + paper/paint shading) | Strong for scenery, shapes, folds, book spines, borders; fully reproducible; no licensing issue | A *beautiful hand-painted face* is difficult to get from code alone |
| **You or an illustrator paint the art** (digital, or real paper scanned) | Best authenticity and best match to "physically made"; **you could also physically cut and scan paper textures**, which is on-brand | Needs an artist or time |
| **AI image generation** (a Gemini image skill is installed) | Fast | Copyright and terms uncertain; no clean layer separation; undermines the "handmade" premise. **Not used without your explicit approval.** |
| Public-domain/CC0 paintings or ornaments for borders and wall art | Authentic period decoration | Each item's rights must be verified (see `ASSET_SOURCES.md`) |

**Recommended path:** procedural paper scenery and construction in code; a **face spike** for the librarian (vector-painted features with paper shading), judged by you; fall back to a commissioned face sheet if it doesn't reach the bar. I will not claim a face is "beautiful" without your sign-off; it's your call.

---

## 7. Effect on the plan
| Area | Change |
|---|---|
| M1 | Becomes a **paper-cut theatre set** (cardstock proscenium, folded paper curtains, layered backdrop flats, paper bookshelves with layered books, cardboard furniture). Composition target is R2, material target is R4/R3. |
| M2 | Becomes **paper puppet construction + face spike** (no 3D character modelling, no skinning). Blender no longer on the critical path. |
| M3–M9 | Unchanged in structure; the solver drives rigid paper pieces; cadence setting added; paper UI in M9. |
| Assets | Realistic 3D prop shortlist is demoted to *silhouette/proportion reference*. New priority: paper/cardboard material scans, fonts, ornament sources. |
| Risk | The top risk moves from "3D face modelling" to "hand-painted face and scenery artwork quality". |

## 8. IP and ethics
- No GRUFF characters, costumes, set designs or logo are to be reproduced, traced or closely imitated. Technique and medium only.
- All thirteen reference images are private. R7 is promotional artwork from a copyrighted film, and R8–R13 are making-of frames of that creator's characters.
- Nothing from `references/` is embedded, textured or shipped.

## 9. Open questions
1. Links to the two specific videos named in the directive ("How Paper Puppets TALK", "Making detailed paper faces"), or a short screen recording.
2. ~~Which image is the "attached female paper character image"?~~ Likely answered by R8–R13 (the female paper puppets) and R7. **Confirm**, and tell me which single image is closest to the face style you want for our librarian.
3. Who makes the painted faces: me procedurally (with your review), you, or an illustrator?
4. Cadence default: **Subtle (~24 Hz)** or full stop-motion (~12 Hz)?
5. Do you want to **physically make and scan** any paper textures?
6. Rename the reference images to descriptive names (R1–R19)? I've left them untouched.

---

## 10. Decisions recorded (2026-12-10, from your answers)

| # | Question | Your answer | What I do with it |
|---|---|---|---|
| 1 | Who makes the painted art? | **"You make it"** | I author all art procedurally in code (vector shapes, paint-like variation, seeded wobble) and you review it. No illustrator, **no AI image generation**. Every piece stays swappable behind the `PaintSource` interface (`ARCHITECTURE_AND_ROADMAP.md` §5.3). |
| 2 | Closest face style | **R9 (`hq720`), but "a little different" to avoid copyright issues** | Same *family* (a hand-painted face plate, almond eyes with painted lids and lashes, slim brows, small nose, small defined lips, soft blush). Deliberately different in the specifics, see below. |
| 3 | Cadence default | **Subtle (~24 Hz)** | D12 confirmed. |
| 4 | "Pull the Strings" URL and the two videos | "I don't know what you're referring to" | Dropped. Nothing depends on them; Peppy plus the paper references carry the design. |
| 5 | Target devices | **Desktop only first** | Landscape layout first. The stage is widened (see `ARCHITECTURE_AND_ROADMAP.md` §5.4), and phone and portrait work is deferred past M9. |

**How our face differs from R9** (written down now so the later art can be checked against it): a rounder face with a soft chin (R9 is angular and pointed), warm hazel-green eyes (R9: brown with red), softly arched brows (R9: straight and heavy), no hat or fringe piece, a side-parted chestnut wave pinned low (R9: a short dark fringe), a gentle closed smile, and freckle-light blush. The costume follows R19, R16 and R18: cream blouse with a lace collar and ribbon, burgundy waistcoat with brass buttons, a long pleated skirt. *(Superseded later on 2026-12-10, see §10.1: you asked for the puppet to match R19 exactly, so R19's bob and hairpin are now used.)*

**Set palette from R17 and R18.** A forest-green panelled library (green wainscot, glazed cabinets, gilt frames) alongside the burgundy and gold of R2. I will use green panelling for the back wall instead of the olive wallpaper assumed earlier.

**Assumption I am making.** You answered the questions but did not answer the closing question about starting M1, `git init`, the install and the downloads. I read the answers and the new references as "go ahead with M1". I am **not downloading any assets**: paper grain is generated in code for now, so the ambientCG scans are optional later.

### 10.1 Revision: match the R19 design sheet, with an hourglass figure (2026-12-10)

You pasted a description and said the puppet should "look exactly like" the image `R15-paper-puppet-design.webp` (this is **R19** in the table above; it is your own design sheet, so it overrides my earlier choice to differ from it), and asked for an **hourglass figure**. The M2 build was reworked to follow it, by eye and in code only. The sheet is a private reference: nothing was traced, sampled or embedded. The ochre craft mat, tweezers, knife and scissors in the sheet are photography context and are not part of the stage.

| Part | As built now |
|---|---|
| Head | Heart-shaped face plate, widest across the cheekbones, with a small soft chin. Matte peach skin, rosy cheek blush, a warm wash above the eyes. **Brown** almond eyes with a large dark pupil and two catchlights and a **sharp winged liner** that tapers to a fine point. **Blinks are stop-motion lids:** nine cut lid and lash shapes from open to closed, swapped by blink amount, so the lid edge flattens as it drops and the closed eye is a clean lash line along the lower lid. **Bold, dark, arched brows.** A small, smooth, two-layer nose with soft nostril dots. A rose smile with a cupid's bow, one corner slightly higher. |
| Hair | A chestnut **bob that stops at the chin and stays close to the head** (about 1.4 times the face width, and the whole head is drawn at 94% of the sheet so the face never swamps the figure). A deep side part at audience-left. About **forty** cut strips in cool plum-browns: a dark back mass with a scalloped lower edge, a cap over the forehead, two side curtains, a family of **12 fine sweeping strips** to the audience's right, **9** to the left and **6** rolling over the crown, each with an S-wave, six thin lighter highlight strands, four lower locks that **flick outward at the jaw**, and a swaying curl on each side. A **gold leaf slide** at the audience-left temple. |
| Neck and collar | A slender neck; a high stand collar in ivory with a scalloped lace trim; an **oval gold cameo brooch** with a tiny bust. No ribbon bow. |
| Torso | An ivory blouse with a **pin-tucked placket** and pearl buttons showing in the V; a fitted **burgundy waistcoat** with a deep V neckline, a **broad, gently lifted bust** that curves smoothly in to the waist and out over a flared peplum, ending in a **pointed V at the front**. Princess seams from shoulder to waist, slanted welt pockets and **four gold buttons**. |
| Arms | **Slim** ivory sleeves (about 0.047 m wide at the shoulder, tapering to 0.033 m at the elbow) with **brass rivets**, slender pale-peach forearms narrowing to the wrist, ivory **cuff bands**, narrower hands with four swappable poses. At rest the hands hang **close to the body** (rest raise 0.13 rad). |
| Skirt | A **forest-green knife-pleated A-line**, calf length: five hinged panels of **three overlapping layered pleats** each (fifteen in all, every one a flat card tipped slightly so its edge tucks under the next, with a lit edge and a darker edge painted in), over a dark petticoat. The **hem is a soft curve**, lowest at the centre. |
| Legs and shoes | Pale stockings with a calf taper; **brown Mary Jane heels** with an instep strap and a brass button, toes turned outward; a **brass eyelet** at each ankle. |
| Proportions | About 0.95 m tall; head and hair about 1 : 4.5 of the height (the sheet is about 1 : 4.3). **Hourglass:** bust 0.161 m wide, **waist 0.119 m**, hips 0.152 m, with a smooth chest, waist and hip curve. |

**The R9 rule still holds.** The face follows your R19 sheet, not R9 (a GRUFF reference). The heart-shaped face, brown eyes with winged liner, thick arched brows, bob and slide all come from your design, and nothing from R9's face, hat or fringe is used.

### 10.2 Refinement after the close-up crops (2026-12-10)

You sent three close-up crops of the sheet (vest and arms, face and hair, skirt and legs) and asked for ten changes. All ten are done, again by eye and in code only:

1. **Slimmer arms.** Sleeve width down about 22% and forearm about 17%; smaller rivets, cuffs and palms.
2. **Rounded skirt hem.** The hem and the petticoat now curve, lowest at the centre.
3. **Hair matched to the sheet.** Narrower (the widest point fell from 156 to about 140 sheet pixels, and the crown is tighter still) and finished at the chin, with many fine layered strips, S-waves, lighter highlight strands and outward-flicked ends. See the Hair row above.
4. **Hands closer in idle.** Rest raise 0.26 to 0.13 rad, elbow 0.10 to 0.05; the head also sits slightly lower on the neck (headCentre 0.057 to 0.053).
5. **Blinking fixed.** The old lid was a thin crescent that slid down; it never covered the top half of the eye window and left the lash line as an upside-down arc under the eye. Now the lid and the lash line are nine cut stages (open to closed) swapped in stop-motion. A blink takes about 0.26 s (fast down, slower up), and about one blink in six is a double.
6. **Wider waist.** Waistcoat waist half-width 0.052 to 0.0595 m, blouse 0.051 to 0.057, skirt waist 0.048 to 0.054; the figure is still an hourglass.
7. **Layered pleats.** See the Skirt row above.
8. **V-hem waistcoat, broader chest.** See the Torso row above. The side curve is a smoothed spline, so there are no angular segments.
9. **Sharper liner and a smoother nose.** The wing tapers to a fine point at both ends; the nose is a rounded tip with a soft, low-contrast bridge.
10. **Dev hook:** `?blink=0..1` on the URL holds the eyes at that blink amount, for checking the lid shapes.

**Still true:** the sheet is private and never traced or embedded; R9 (GRUFF) is not used.
