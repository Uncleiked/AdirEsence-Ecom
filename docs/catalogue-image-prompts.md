# Catalogue image assets and prompts

All 15 raster assets below were created with the built-in **image_gen** tool. No alternate provider, CLI fallback or external image-generation API key was used. Garment edits used the supplied local images as references. Source originals were left untouched; the selected outputs were copied to these repository paths, inspected against a transparency checkerboard, and uploaded to Sanity by the catalogue preparation script.

| Saved asset                                         | Source / design                          |
| --------------------------------------------------- | ---------------------------------------- |
| `public/catalog/gowns/sunrise-pocket-gown.png`      | `dress-03-mustard-tie-dye.png`           |
| `public/catalog/gowns/starfall-kaftan-gown.png`     | `dress-04-burgundy-stars.png`            |
| `public/catalog/gowns/dara-pocket-gown.png`         | `dress-05-mustard-pocket-dress.png`      |
| `public/catalog/gowns/festival-pocket-gown.png`     | `dress-07-red-violet-pockets.png`        |
| `public/catalog/gowns/crosscurrent-gown.png`        | `dress-09-green-red-navy-chevron.png`    |
| `public/catalog/corsets/contour-adire-corset.png`   | New indigo stone-resist corset           |
| `public/catalog/corsets/lattice-lace-up-corset.png` | New burgundy star-lattice corset         |
| `public/catalog/patterns/stone-resist.png`          | Existing jorts' pebble resist motif      |
| `public/catalog/patterns/sunburst-lines.png`        | Mustard folded starbursts and fine lines |
| `public/catalog/patterns/star-lattice.png`          | Burgundy eight-point stars               |
| `public/catalog/patterns/fine-trellis.png`          | Mustard fine resist lines                |
| `public/catalog/patterns/festival-ripple.png`       | Red, violet and yellow ripples           |
| `public/catalog/patterns/chevron-weave.png`         | Green, red and navy chevrons             |
| `public/catalog/patterns/split-sunburst.png`        | Existing olive/red sunburst shirt        |
| `public/catalog/patterns/golden-cloud.png`          | Existing brown/gold dip-dyed shirt       |

## Gown background-removal prompt

The following common edit specification was applied separately to each of the five supplied gown images, with the appropriate source filename:

> Precise object edit. Image 1 is the edit target. Remove ONLY the white/light background and cast floor shadow. Make every empty space transparent, including between straps. Preserve the exact garment silhouette, sleeves, straps, pockets, hem, original dye colours and pattern, stitching, texture and lighting. Keep white cloth opaque. No person, mannequin, hanger, text or props. Show the complete front-view garment, centred on a transparent 4:5 canvas at approximately 86% of its height, with balanced empty margins and no cropping.

`transparent_background: true` was set for each edit.

## New corset prompts

**Contour Adire Corset**

> One realistic e-commerce front-view ghost-mannequin photograph of an Adire corset: sweetheart neckline, wide shoulder straps, boned panels, a shaped waist and gently pointed curved hem. Indigo and off-white rounded stone-resist pattern with feathered dye edges on a cotton-like fabric. Keep the garment construction and texture readable. No person, skin, hanger, logo, text, props, background, floor or cast shadow. Complete garment centred on a transparent 4:5 canvas, occupying approximately 84% of its height.

**Lattice Lace-Up Adire Corset**

> One realistic e-commerce front-view ghost-mannequin photograph of a structured hourglass Adire corset. Square neckline, wide shoulder straps, front dark lacing through eyelets, curved cropped hem. Burgundy eight-point star-lattice resist marks over off-white fabric, with realistic woven texture and seams. No person, skin, mannequin, hanger, text, props, background, floor or cast shadow. Complete garment centred on a transparent 4:5 canvas, approximately 84% of its height.

`transparent_background: true` was set for both generated corsets.

## Shared textile prompts

Each swatch used the relevant garment as a reference and this common instruction, followed by the motif below:

> Extract only the referenced Adire textile motif into a seamless square, full-bleed, flat fabric texture map. Preserve its characteristic hand-dyed marks, feathered edges and off-white resist areas. Subtle fine cotton-like grain. No garment silhouette, folds, pockets, seams, perspective, cast shadows, lighting gradient, border, text, props or transparency. The off-white areas must be opaque undyed fabric, suitable for recolouring only the pigmented areas.

| Texture         | Motif instruction                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Stone resist    | Irregular off-white pebble islands on deep indigo, soft feathered resist edges; follow the existing blue/white jorts.                     |
| Sunburst lines  | Fine vertical resist lines alongside large folded mustard diamond/radial sunbursts; follow the first mustard gown.                        |
| Star lattice    | Burgundy eight-point starbursts arranged in a loose square lattice; follow the burgundy kaftan's lower panel.                             |
| Fine trellis    | Thin mustard vertical lines with small horizontal stitch-like marks and soft diamonds; follow the mustard pocket gown.                    |
| Festival ripple | Violet and red horizontal ripples/lozenges with yellow accents and off-white resist marks; follow the colourful pocket gown.              |
| Chevron weave   | Green, red and navy nested V/herringbone strokes with off-white resist marks; follow the chevron gown.                                    |
| Split sunburst  | Olive and brick-red regions with feathered white radial sunbursts; follow the existing multicolour shirt.                                 |
| Golden cloud    | Brown bands with soft off-white cloud-like resist marks, feathered white transitions into gold bands; follow the existing dip-dyed shirt. |

`transparent_background: false` was used for the eight textile maps. Garment transparency comes from the original product image's alpha mask when rendering the selected textile.
