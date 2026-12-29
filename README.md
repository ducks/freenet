# Freenet Field Guide

Independent map and index of Moist's Freenet projects at freenet.getmoist.dev.
The site uses plain HTML, CSS and optional JavaScript.

## Build and preview

Run from this directory with Python 3.10 or newer.

```sh
python3 build.py
python3 preview.py
```

Open http://127.0.0.1:8081/ or http://127.0.0.1:8081/projects/.
The preview serves dist/ and returns 404.html with status 404 for missing paths.
On a static host, use the domain root, directory indexes and the same error
document. The build rejects unexpected output files. Inspect any such files
before moving them out of dist/.

The theme follows the OS until you choose one. Shift-click the theme control
or press Escape while it has focus to resume automatic switching.

## Fonts

By default the build reads just the three WOFF2 files from
~/Downloads/Freenet-Field-Guide.zip. Alternatively use
`FONT_DIR=/path/to/private-fonts python3 build.py` with the owner's authorized
webfonts named vault-alarm-regular.woff2, atkinson-hyperlegible-regular.woff2
and berkeley-mono-regular.woff2. The build requires these files. If a font
request fails, display text falls back to Impact or sans-serif, body text to
Arial or sans-serif, and technical text to monospace.

Keep the kit and generated dist/ tree out of version control. The owner confirmed coverage for freenet.getmoist.dev. The Atkinson notice
is included in assets/Atkinson-OFL.txt.

## Browser checks

With the preview running, use Node 24 and Chromium in another terminal.

```sh
npm install --no-save --no-package-lock playwright@1.66.1
CHROMIUM=/usr/bin/chromium node test.cjs
```

The tests write screenshots/ for both themes at 320, 390, 768, 960, 1024,
1280, 1536 and 1920 CSS pixels. They check links, page structure, asset
requests, project parity, marker and duck targets, keyboard interaction,
theme persistence, missing images, blocked storage, disabled scripts and
deep error paths. Compare the 1536 map captures with reference/Field-Guide-Light.png
and reference/Field-Guide-Dark.png from the kit. Also check both routes at
200% browser zoom. External availability is checked separately.

## Editing

Edit projects.json in display order. For another project append a record
with the next two-digit number, name, short description, absolute HTTPS url
and numeric x and y percentages measured from the top left of the art to
the label center. Update the count in build.py and check spacing at every
width. The shared page.html and map.html templates generate all links.
Rebuild and rerun the browser checks after changes.

Export both lossless originals from the private kit as matching 1942 × 809
WebPs without labels or cropping. Replace assets/day.webp and assets/night.webp
together. Keep the same shoreline and landmark positions or remeasure the
project coordinates and the duck position in assets/field.css. Keep the
original PNGs and reference renders outside the site.

## GitHub Pages

Pushes to main publish dist/ to https://freenet.getmoist.dev/.
The workflow decodes the three base64 WOFF2 Actions secrets
VAULT_ALARM_WOFF2, ATKINSON_HYPERLEGIBLE_WOFF2 and BERKELEY_MONO_WOFF2
into private-fonts/ on the runner. Only the generated site is uploaded.
The browser downloads each font from the site. The files stay out of Git.

For a local preview without the kit, use the system font build.

```sh
SYSTEM_FONTS=1 python3 build.py
SYSTEM_FONTS=1 python3 preview.py
```

Open http://127.0.0.1:8082/ and run `SYSTEM_FONTS=1 node test.cjs` in a second terminal.
