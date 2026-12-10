# Claude Code Tools, Skills, MCP Servers and Dependencies

**Date:** 2026-12-10 · **Revision 2 (paper-cut direction)** · **Status:** research only. **Nothing in this document has been installed or run.**

> **What changed in revision 2.** With the handcrafted paper-cut direction (`ART_DIRECTION.md`), the toolchain shifts from *3D modelling* to *2D art and materials*:
> - **Blender and Blender MCP become optional** (there is no sculpted character any more).
> - **Shader and texture skills become core** (paper material, soft inter-layer shadows, translucency, fold geometry).
> - **No new runtime dependency is needed.** SVG-to-geometry (`SVGLoader`), `ExtrudeGeometry` and the KTX2 loader all ship inside the `three` package's `examples/jsm` folder (to be confirmed after install).
> - The AI-image caution is stronger: the whole point of the look is a human hand.

Commands below were checked against primary sources (package READMEs, the npm registry, the `claude` CLI's own `--help`). Where I could not verify something it is marked **unverified**. I have not invented any package, command or MCP name.

The four categories are kept separate, as the brief asks:
1. Application dependencies (npm)
2. Claude Code skills
3. Claude Code plugins
4. MCP servers
5. Blender add-ons

---

## 0. Executive summary

| Question | Answer |
|---|---|
| Do we need to install skills? | **No.** 45 three.js and R3F skills are *already installed* globally in `~/.claude/skills` (dated 2 Dec 2026). They cover everything the brief lists. The work is to *use the right ones* and ignore game-specific ones. |
| Do we need MCP servers? | **Not for M1.** **Playwright MCP** (testing) is the only one I would consider. **(rev 2)** Blender MCP is now *optional and low priority*: it was for 3D character modelling, which the paper direction removes. It exposes an arbitrary-code tool and needs your explicit go-ahead. |
| Any credentials required? | Only if you choose the optional AI generator skills (Tripo, Gemini, ElevenLabs): **not recommended**, and for the image one, **actively discouraged** by the handcrafted brief. Nothing else needs a key. |
| What would I install for M1? | A handful of runtime packages plus three dev packages (§1). Not the whole list in your pasted instructions. |
| **(rev 2)** What tools does the *art* need? | A vector/paint tool of your choice for faces and scenery (Inkscape, Krita and Affinity are the usual choices; **I have not installed or evaluated any**), and optionally a phone or flatbed scanner for real paper. These are *your* choice of workflow, not something I install. |

---

## 1. Application dependencies (npm)

Versions are the registry values on 2026-12-10. All installs are **proposed**, to be run only after approval.

### Phase M1 — install now (after approval)
| Tool | Purpose | Installation | Security / licence | Benefit |
|---|---|---|---|---|
| `react`, `react-dom` 19.3.1 | UI framework | via Vite template | MIT | Required by R3F 9 (peer `>=19 <19.4`) |
| `three` 0.187.0 | 3D engine | `npm i three` | MIT | Core renderer |
| `@react-three/fiber` 9.8.2 | React renderer for three | `npm i @react-three/fiber` | MIT | Component-based scene; frame loop via `useFrame` |
| `@react-three/drei` 10.7.9 | Helpers (loaders, environment, soft shadows) | `npm i @react-three/drei` | MIT | Saves custom plumbing |
| `zustand` 5.1.0 | UI-level state | `npm i zustand` | MIT | Tiny; lets physics bypass React state |
| `@react-three/postprocessing` 3.2.2 | Depth of field, vignette, subtle bloom | `npm i @react-three/postprocessing` | MIT | The "photographed miniature" look. **(rev 2)** Keep it light: bloom only on backlit paper and footlights, and a gentle tilt-shift/DOF. A heavy filter would fight the handmade look. |
| `vite` 8.4.2 + `typescript` 7.0.2 | Build and types | via template | MIT / Apache-2.0 | **Caution:** TypeScript 7 is a new major; if lint or editor tooling misbehaves, pin TypeScript 5.x |
| `@types/three` 0.187.0 *(dev)* | Types | `npm i -D @types/three` | MIT | |
| `@playwright/test` 1.65.2 *(dev)* | Repeatable browser/screenshot tests | `npm i -D @playwright/test` + `npx playwright install chromium` | Apache-2.0; the browser download is ~100s of MB | Responsive and visual regression tests |
| `@gltf-transform/cli` 4.5.1 *(dev)* | Optimise GLB and textures (prune, resize, KTX2) | `npm i -D @gltf-transform/cli` | MIT | **(rev 2)** Less urgent: there are no heavy 3D props any more. Still the easiest route to KTX2-compress painted texture atlases. Could wait until M2. |

**(rev 2) Already inside `three`, no install needed (to be confirmed after install):** `SVGLoader` (turn SVG paths into `Shape`s), `ExtrudeGeometry` (thin paper bodies), `KTX2Loader` with its Basis transcoder. Paper outlines are therefore authored as SVG and loaded with no extra package.

**Compatibility check before first install:** confirm the Vite template resolves to React within `>=19 <19.4` so R3F's peer range is satisfied.

### Later milestones — **do not install yet**
| Tool | When | Why deferred |
|---|---|---|
| `@react-three/rapier` 2.2.0 + `@dimforge/rapier3d-compat` 0.21.0 | M6 (props) | Puppet uses a custom solver; Rapier adds ~4 MB of WASM. Licences: MIT (per repo) and Apache-2.0. |
| `@mediapipe/tasks-vision` 1.3.0 | M8 | Apache-2.0. Also needs the `hand_landmarker.task` model file (see §5). |
| `leva` 0.10.1 | Optional, dev-only | Live tuning panel for lights and physics constants; MIT |
| `gsap` 3.15.1 | **Not recommended** | Custom non-OSI licence; see `PROJECT_AUDIT.md` C4. |
| `@react-three/a11y` 3.0.0 | M9 if useful | MIT; accessibility for 3D UI. Unevaluated. |

> **About the install block in your pasted instructions.** It installs Rapier, MediaPipe and GSAP immediately. The brief's rule 8 is "do not install unnecessary dependencies", and each of those belongs to a later milestone (or, for GSAP, is not recommended). I would stage the install per milestone.

### Setup items from your pasted instructions — status
| Instruction | Status |
|---|---|
| `mkdir references docs reference-repos` | **Done** |
| Copy the image to `references/theatre-mood.webp` | The image was already there as `theatre-mood.webp.png`. Left unchanged. |
| Clone Peppy | **Done** (shallow clone) |
| `npm install …` | **Not run** (see above) |
| `git lfs install` + asset folders | **Not run** (the folder is not a git repo; will run at scaffold time) |
| `curl -L <URL> -o public/assets/…` | Only for verified direct URLs recorded in `ASSET_SOURCES.md`; none downloaded |

---

## 2. Claude Code skills

### 2.1 What is already installed
`C:\Users\PREM SONAWANE\.claude\skills\` contains **45 skill folders (129 files)**, installed in two batches on 2026-12-02. They are *user-level*, so they are active in every project on this machine.

**What I checked:** the folder listing, all file names, every script file, the declared network endpoints and credential names, and the frontmatter of every skill.
**Findings:**
- **No** `hooks` or `allowed-tools` frontmatter in any skill. They cannot auto-run commands or widen permissions.
- Skill bodies are plain Markdown instructions. I read descriptions for all and sampled one body in full (`r3f-physics`).
- **Provenance is not recorded** locally (no lock or manifest file). I cannot tell you the upstream repository. Their folder layout (an `agents/openai.yaml` in several) suggests a cross-agent skill bundle.
- The skills' descriptions are always loaded into Claude's context. 45 of them is a lot, many are for games, and they overlap. Trimming the irrelevant ones reduces noise.

### 2.2 Classification for *this* project

**Core — use these:**
| Skill | Purpose | Benefit here |
|---|---|---|
| `r3f-fundamentals`, `threejs-r3f`, `threejs-scene` | Scene, Canvas, hooks, hierarchy, camera framing, resize/lifecycle | M1 architecture |
| `r3f-lighting`, `threejs-lighting` | Direct lights, environment, shadows | The theatre lighting rig. **(rev 2)** Soft shadows *between* paper layers are the key depth cue. |
| `r3f-materials`, `threejs-materials`, `r3f-textures` | PBR, transparency, colour-space, texture memory | **(rev 2)** Paper material, backlit translucency, cut-edge colour, KTX2 atlases (previously: walnut, brass, velvet) |
| `r3f-shaders`, `threejs-shaders` | Custom GLSL/TSL | **(rev 2) Promoted to essential:** one shared paper shader (grain, edge tint, translucency, stepped-light flicker), fold shading, string ribbons |
| `r3f-loaders`, `threejs-assets` | GLB loading, caching, compression, disposal | Asset pipeline, correct disposal |
| `r3f-interaction`, `threejs-interaction` | Picking, dragging, pointer events | M4 bar and string dragging |
| `r3f-animation`, `threejs-animation` | Frame-independent motion, clips | Curtains, M5 |
| `r3f-geometry`, `threejs-geometry` | Procedural geometry, instancing | **(rev 2)** SVG shapes to extruded paper, accordion-fold curtains and skirts, instanced paper book spines |
| `r3f-postprocessing`, `threejs-postprocessing` | DOF, vignette, bloom | Atmosphere |
| `threejs-performance`, `threejs-debugging`, `threejs-testing`, `threejs-accessibility` | Profiling, bug diagnosis, tests, reduced motion and keyboard | M1 acceptance and M9 |

**Useful later:**
| Skill | Why |
|---|---|
| `r3f-physics`, `threejs-physics` | M6 props with Rapier. **Not** for the puppet solver. |
| `threejs-aaa-graphics-builder` | Art-direction critique, material libraries, a visual scorecard. **(rev 2)** Its default bias is toward *photoreal PBR and procedural realistic models*, which is the opposite of this direction. Use only its critique and scorecard ideas, and override its aesthetic with `ART_DIRECTION.md`. |
| `threejs-qa-release`, `threejs-debug-profiler`, `threejs-deployment` | Release checks, performance and bundle review |
| `threejs-audio`, `threejs-particles`, `threejs-game-ui-designer`, `threejs-html` | M7 sound, paper-confetti or dust motes, **paper-styled overlay UI**, responsive HTML integration |

**Not relevant (game, XR, GIS, etc.) — ignore:**
`threejs-game-director`, `threejs-gameplay-systems` (its `create_threejs_game.py` would scaffold a *game* template and conflict with our structure — **do not run it**), `threejs-aaa-vfx-builder` (combat VFX), `threejs-xr`, `threejs-webgpu`, `threejs-spatial-data`, `threejs-product-viewer`, `threejs-web`.

**Credential-gated external services — recommend NOT using:**
| Skill | Calls | Needs | Why avoid |
|---|---|---|---|
| `threejs-3d-generator` | Tripo (`openapi.tripo3d.ai`) | `TRIPO_API_KEY`, a paid API | **(rev 2)** Now irrelevant: there is no 3D character mesh. Also, AI meshes have uncertain terms and poor topology. |
| `threejs-image-generator` | Google Gemini image API | `GEMINI_API_KEY` | Sends prompts/images off-machine; generated art's copyright is uncertain. **(rev 2)** This is the skill most likely to be *tempted* now that painted art is the bottleneck. A handcrafted paper look is defined by a human hand and by consistent construction; generated faces would drift between pieces. Only with your explicit approval (`ASSET_SOURCES.md` §6). |
| `threejs-audio-generator` | ElevenLabs (`api.elevenlabs.io`) | `ELEVENLABS_API_KEY` | Third-party service and cost; revisit only for M7 if you want it |
| `threejs-game-director` → `probe_asset_credentials.sh` | none | none | Benign: prints only `KEY=SET` or `KEY=MISSING`, never values. It does source your shell rc files. |

None of those keys are needed for anything in this plan, and **no key should be placed in the project**.

### 2.3 Finding more skills (not needed now)
The `skills` CLI (`vercel-labs/skills`, README verified) offers:

| Command | Meaning |
|---|---|
| `npx skills find <query>` | Search the public registry (skills.sh) |
| `npx skills add <owner/repo> --skill <name> -a claude-code` | Install one skill; project scope by default, `-g` for global |

**Security:** `npx` downloads and runs third-party code, and the CLI sends anonymous usage data. Set `DISABLE_TELEMETRY=1` (or `DO_NOT_TRACK=1`) to turn off telemetry and its security-audit requests. A skill is an instruction set that runs with your permissions, so read its `SKILL.md` and every script *before* enabling it.
I **did not run** `npx skills find …` (it executes code from npm). With 45 installed there is no capability gap, so I recommend skipping it. For the brief's "Blender" and "frontend-design" searches: I believe Anthropic's public skills repository includes a frontend-design skill, but I could not verify that here; I would check its source before installing.

**Scoping skills to this project:** project skills live in `.claude/skills/<name>/SKILL.md` (checked into the repo). To keep this project light, I suggest copying only the "Core" skills into the project's `.claude/skills/` at scaffold time (with your approval) rather than relying on 45 global ones.

---

## 3. Claude Code plugins
| Item | State |
|---|---|
| `/plugin` | Opens the plugin manager inside Claude Code. Plugins can bundle skills, agents, hooks and MCP servers. |
| Installed for this project | None. `~/.claude/plugins` exists with a plugin store and directory cache. |
| Recommendation | **None needed.** Skills plus the two MCP servers below cover the brief. A plugin can bundle *hooks*, which run commands automatically, so each would need a source review. I did not search the plugin catalogue for this report; run `/plugin` if you want to browse. |

---

## 4. MCP servers

Claude Code's CLI help confirms the syntax: `claude mcp add [options] <name> <commandOrUrl> [args...]`. The default scope is *local* (private to you in this project). Project scope writes `.mcp.json` at the repo root and Claude asks for approval before using servers from it.

| Tool | Purpose | Installation | Security | Benefit |
|---|---|---|---|---|
| **Blender MCP** — PyPI/uvx package **`mcp-for-blender`** (renamed from `blender-mcp`; old name still works). **(rev 2) Optional, low priority.** | Lets Claude drive a live Blender: scene inspection, modelling, materials, GLB export, Poly Haven imports. *Under the paper direction there is nothing to model in 3D;* the remaining uses are baking, atlas packing and checking paper-fold geometry. | 1) Install Blender (not installed). 2) Install `uv` with `winget install --id=astral-sh.uv -e`. 3) `claude mcp add blender uvx mcp-for-blender`. 4) `uvx mcp-for-blender install-addon`, then enable the add-on in Blender Preferences. | **Includes `execute_blender_code`: arbitrary Python in your Blender session**, so save work first. **GPLv3** from v2.4.0 (MIT ≤ 2.3.4; fine for *using* it as a tool). **Default-on minimal anonymous telemetry** (install ID, tool names, OS, versions; opt-in for prompts/code/screenshots). Disable fully with env `DISABLE_TELEMETRY=true`. Remote access mode has **no authentication**: never expose it. Optional Poly Haven/Sketchfab/AI-generator features need keys or paid plans: leave them off. **Avoid the README's one-line `irm … \| iex` installer**; use the winget route. Pin an exact version after checking PyPI (not done here). | **(rev 2)** Modest: I would skip it until a concrete need appears. |
| **Playwright MCP** — `@playwright/mcp` 0.0.86 (Apache-2.0, `microsoft/playwright-mcp`) | Lets Claude drive a browser: load the app, click/drag, screenshot | `claude mcp add playwright npx @playwright/mcp@latest` (verified in its README). Prefer pinning `@0.0.86` over `@latest`. | README says it is **not a security boundary**; `--allowed-origins` and `--blocked-origins` are explicitly *not* boundaries. Use `--isolated` to avoid a persistent profile. Runs a real browser with network access. | Real interaction tests of drag/touch; screenshots at mobile and desktop sizes |

**Alternatives that need no install**
- The **built-in browser pane** in this app (already available): good for visual checks and read-only inspection of the dev server.
- `@playwright/test` (dev dependency): deterministic regression tests that don't need an MCP at all. I recommend this as the main test route and the MCP as a convenience.
- **Headless Blender scripts** (`blender --background --python script.py`): the script lives in the repo, is reviewable, and runs under the normal command-permission prompts. **(rev 2)** Only worth it if we later bake or pack in Blender; it is no longer on the critical path.
- **Node scripts for the 2D art pipeline** (for example a script that slices a layered SVG into parts, packs an atlas and writes a manifest). These are plain files in the repo, reviewable, and need no extra service.

**Not recommended / none found:** I did not verify any MCP server specific to three.js or R3F, and I will not recommend one I cannot verify.

---

## 5. Other tools

| Tool | Purpose | Installation | Security / privacy | Benefit |
|---|---|---|---|---|
| **MediaPipe Hand Landmarker** (`@mediapipe/tasks-vision`) | M8 hand tracking | `npm i @mediapipe/tasks-vision` plus the Google-hosted `hand_landmarker.task` model, **self-hosted in `public/`** | Camera permission must be **optional**, with a no-camera path. The docs' example loads WASM from a jsDelivr URL with `@latest`: **self-host the WASM and pin the version** to avoid a third-party CDN request. The docs warn it blocks the main thread; run it in a worker. | Pinch-to-grab and hand-to-bar mapping |
| **gltf-transform / gltfpack** | Optimise GLB: prune, dedupe, resize, KTX2, meshopt | `npm i -D @gltf-transform/cli` or `gltfpack` | Local only | Hits the size budgets in `ASSET_SOURCES.md` |
| **Chrome DevTools / `renderer.info`** | Draw calls, triangles, texture memory, leaks | built in | none | Verifies disposal and budgets |

## 6. Blender add-ons *(all optional in rev 2)*

| Add-on | Purpose | How | Notes |
|---|---|---|---|
| **glTF 2.0 Importer/Exporter** | GLB export | Ships with Blender | Verify it is enabled in your version |
| **Rigify** | Human-type armature generator | Ships with Blender (confirm in Preferences) | **(rev 2) Not needed:** the paper puppet is rigid pieces on a particle rig with no skinning. |
| **MCP for Blender add-on** | Connects the MCP server | `uvx mcp-for-blender install-addon` | See §4 for the security notes |
| Blender itself | Modelling, rigging, baking | Download from blender.org, or `winget search blender` to confirm a package ID **(unverified: I did not confirm one)** | The installer is a large download; verify the source |

## 7. Proposed install order (all need approval)

```text
M1   npm scaffold + the "M1 phase" table in §1;  `git init`, `git lfs install`
M2   (rev 2) nothing new required. Blender only if you want it; the Blender MCP only if a concrete need appears (telemetry off)
M3   (nothing — custom solver; Rapier spike optional)
M6   @react-three/rapier + @dimforge/rapier3d-compat
M8   @mediapipe/tasks-vision + self-hosted model
```
