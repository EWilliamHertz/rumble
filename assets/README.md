# Official GlimmerFall art and model renders

## Logo and realm icons

These files come from the official GlimmerFall asset store on Vercel Blob. They are the real GlimmerFall game logo and the four realm faction icons. They are used with the founder's permission.

| Local file | Source |
| --- | --- |
| `logo.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/logos/glimmerfall-logo.png` |
| `logo-256.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/logos/glimmerfall-logo-256.png` |
| `factions/solari.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/factions/solari_nobg.png` |
| `factions/aether.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/factions/aether_nobg.png` |
| `factions/terra.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/factions/terra_nobg.png` |
| `factions/umbri.png` | `https://wqnuijtdmorxprhl.public.blob.vercel-storage.com/glimmerfall/factions/umbri_nobg.png` |

## Entity figure renders

`srites/*.webp` are sprite sheets (7 x 2 frames of 192 px: 4 idle, 6 run, 4 attack) rendered from the official MOBA 3D models in `https://github.com/EWilliamHertz/moba` (`public/models/entities/`). `portraits/*.webp` are 192 px head-and-shoulder renders from the same models.

| Rumble Entity | MOBA model | Files |
| --- | --- | --- |
| Emberwing Courier | `courier.glb` | `sprites/emberwing.webp`, `portraits/emberwing.webp` |
| Solari Vanguard | `vanguard.glb` | `sprites/vanguard.webp`, `portraits/vanguard.webp` |
| The Seraph | `seraph.glb` | `sprites/seraph.webp`, `portraits/seraph.webp` |
| Umbral Assassin | `umbri-thrall.glb` | `sprites/assassin.webp`, `portraits/assassin.webp` |
| Void Stalker | `void-stalker.glb` | `sprites/stalker.webp`, `portraits/stalker.webp` |

The other five Entities (Crown Bearer, Aether Sprite, Prism Courier, Bramble Stag, Granith Behemoth) are drawn in code in `src/figures.js` to match their GlimmerFall cards (Solari Standard Bearer AWK_131, Aether Sprite AWK_076, Prism Courier AWK_086, Bramble Stag AWK_072, Granite Behemoth AWK_053).

The game loads only these WebP files at runtime; it does not load three.js or any GLB file. See `docs/entity-art.md` for the render pipeline.
