# Handwrite

Personalized handwriting document studio that runs in your browser. Write or paste content, import a private handwriting profile, preview A4 pages, and export PDF or PNG. No backend, account, online inference, paid API, or document uploads.

## Run locally

Requirements: Node.js 24+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production bundle is static in `dist/`. It can be served at a root or subpath. GitHub Pages deployment is configured in `.github/workflows/pages.yml`. In the repository's Settings → Pages, choose GitHub Actions as the publishing source. Vercel or Amplify can use `npm run build` with `dist` as the output directory.

## Personal handwriting

The default **Owner’s handwriting** preset contains the owner’s explicitly approved isolated character images. Choose **Your handwriting** or **Handwriting → Import your handwriting (.json)** to use your own private profile. The profile contains individual masked character images with separate body and heading variants and optional measured character-pair and word spacing. The owner preset is calibrated from clearly isolated notebook letters and measured natural line proportions. The public repository includes only the owner-approved preset of isolated glyphs; no original documents, personal identifiers, visitor profiles, or model weights are included. Your imported profile and document are saved in browser local storage, subject to browser storage limits. Save a local profile backup before clearing site data.

**Add a character from photo** allows you to import a local image, select a single handwritten character, assign a label/style, tune the ink cutoff and baseline, and add it to your profile. The photo never leaves the browser. Use only your own handwriting or samples you have consent to use.

The fallback uses the open-source Caveat font (SIL Open Font License, bundled via Fontsource). When a personalized profile lacks a character, the app identifies the fallback characters in the preview. It never claims the demo font is your personal handwriting.

## Supported content

- Editable assignment header: Submitted to, Submitted by, Roll-Number, Section, Subject and Context. The owner preset uses extracted generic marker labels and handwritten values; no personal names or IDs are bundled.
- Plain text, headings (#, ##, ###), and numbered/bulleted lists
- Fenced code, preserving indentation
- Markdown-style tables
- `$$ x^2 + y^2 = r^2 $$`, common math symbols, numerical super/subscripts and standalone fractions
- Vertical flows in a fenced `flow` block: `Start -> Process -> End`
- Branching node diagrams in a fenced `diagram` block: one `Node -> Node` edge or chain per line
- Nonnegative horizontal bar charts in a fenced `chart` block: one `Label: 12` line per value
- `[pagebreak]` on its own line to start a new page
- Configurable A4 paper, margins, line spacing, ink color, ink intensity, pen thickness, page numbers and captured alternate letterforms
- High-resolution A4 PDF and current-page PNG export

A4 PDF rendering uses the same Canvas layout as preview and exports roughly 300 DPI images into physical 210 × 297 mm PDF pages. PDF text is rasterized, not searchable. Document and profile stay local, and exports work without networking after assets load.

## Offline profile creation (optional)

The separate offline utilities do OCR-assisted candidate collection and character mask construction from a ZIP of scanned PDF pages. Use a private local directory for inputs, candidate sheets, review maps and output profile. The utilities require Python, PyMuPDF, Pillow, NumPy, SciPy, and Tesseract. They are starter tooling, not a neural handwriting training pipeline.

```sh
python tools/collect_candidates.py private/samples.zip private/candidates
# Visually inspect the generated numbered contact sheets. Write an explicit
# JSON map of style -> character -> approved indices (see below).
python tools/build_profile.py private/candidates/candidates.json private/approved.json private/my.profile.json
```

Example review-map structure: `{"body":{"a":[0,2],"b":[1]},"heading":{"A":[1]}}`. OCR can misread or crop handwritten glyphs incorrectly; inspect every selected candidate. The browser calibration tool can supplement missing forms.

## Scope and limitations

This is a working v0.1 character-based renderer rather than a trained sequence handwriting synthesis model. It captures actual isolated ink shapes and alternate forms without claiming exact reproduction of cursive joins, writer dynamics, unseen symbols or pressure. Fallback characters are visible in the UI. Full LaTeX, arbitrary mathematical matrices, unconstrained diagrams, freehand sketches, rich document import and automated browser-side training are not implemented. The diagram feature currently supports simple graph/flow layouts; verify more complex connections. Use for personal documents and permitted digital handwriting, not falsified signatures or misrepresented authorship.

## Verification

`npm test` covers parser, math shorthand, diagram topology, chart data and profile validation. `tests/smoke.py` runs browser end-to-end checks against a locally served build (Python Playwright + Chromium):

```sh
npm run build
python -m http.server 8765 --directory dist
# separate shell:
python tests/smoke.py http://127.0.0.1:8765 /path/to/private.profile.json /tmp/handwrite-test
```

It checks profile import, mixed two-page layout, PDF and PNG download while offline, persistence and mobile layout. Use `CHROMIUM_PATH` to override Chromium's executable path.
