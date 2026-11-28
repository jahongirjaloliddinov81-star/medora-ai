# Anatomy assets

## Selected asset: Open Anatomy 3D (male + female)

| | |
|---|---|
| Source | https://github.com/MervinR07/open-anatomy-3d (`packages/open-anatomy-3d/models/`) |
| Files used | `public/models/anatomy/anatomy-male.glb` (7.6 MB), `anatomy-female.glb` (8.1 MB), `src/config/anatomy-catalog.json` (147 structures) |
| Licence | Models + catalog: **CC BY 4.0** (commercial use, modification and redistribution allowed with attribution). Viewer code: MIT (not used). |
| Upstream | BodyParts3D © The Database Center for Life Science (CC BY 4.0 — verified on https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, updated 2025-02-27); HuBMAP Human Reference Atlas 3D organs (CC BY 4.0, female organs); MakeHuman (CC0, female skin) |
| Content | Real anatomical meshes: skin, skeleton (28), muscles (41), organs (34 male / 39 female), vessels (22), nerves (2), 12 joint centres. ~1M triangles per body, meshopt + quantization compressed, metres, Y-up, feet at y = 0, left = +x |
| Modifications by MEDORA | None to the files so far. Materials, lighting and highlighting are applied at runtime. |

**Required credit (must be shown wherever the model is displayed):**

> Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

Not suitable for diagnosis — educational visualisation only.

## Why this asset

| Source | Realism | Detail | Skin | Muscles | Organs | Selectable structures | Web integration | Licence |
|---|---|---|---|---|---|---|---|---|
| **Open Anatomy 3D** | Real scanned anatomy (BodyParts3D) | 147 named structures | Yes | Yes (41 groups) | Yes | Yes, one mesh per structure | Ready GLB, ~8 MB, meshopt | CC BY 4.0 ✅ |
| BodyParts3D (raw) | Real | ~2,200 meshes / 3,432 concepts | Partial | Yes | Yes | Yes | Raw OBJ zips (136 MB + 62 MB), needs heavy processing | CC BY 4.0 ✅ |
| Z-Anatomy | Real (BodyParts3D-derived) | Very high | Yes | Yes | Yes | Yes | Large Blender file; site could not be inspected (JS-only) | CC BY-SA 4.0 (share-alike) ⚠️ |
| Ana3D | High (aggregates BodyParts3D, Z-Anatomy, HRA, CT) | 24 atlases | Yes | Yes | Yes | Yes | No downloads; terms forbid bulk copying | Per source ⚠️ |
| Clara Atlas | Real (BodyParts3D) | 2,234 meshes, 15 layers | Incomplete | Yes | Yes | Yes | GLB packs not offered for download | BodyParts3D terms; app separate |
| Human Atlas (MCP app) | Detailed male/female | Systems, layers, cross-sections | Yes | Yes | Yes | Yes | Iframe via MCP tool only | Not stated ❌ |
| Visible Body | Premium | Very high | Yes | Yes | Yes | Yes | No | Proprietary — non-commercial personal use only ❌ |
| BioDigital Human | Premium | Very high | Yes | Yes | Yes | Yes | Paid Viewer/Content API | Proprietary — commercial use needs licence ❌ |

Visible Body and BioDigital were used only as visual-quality references. No proprietary assets were downloaded.

## Status

- [x] Research and licence verification
- [x] Model files downloaded from the official repository and inspected (node hierarchy, systems, orientation)
- [x] Region classifier mapping points on the real model to MEDORA symptom regions (`src/lib/anatomy/region-classifier.ts`, tested)
- [ ] New viewer (GLB loading, studio lighting, layers, hover/select highlighting, camera views) replacing the procedural figure
- [ ] Hero/landing images rendered from the real model; remove procedural body components
