<h1 align="center">
  <img src="docs/assets/banner.svg" width="100%" alt="Handwrite — Your words, in your handwriting">
</h1>

<p align="center">
  <a href="package.json"><img src="docs/assets/badges/version.svg" alt="Version 0.1.0"></a>
  <a href="#privacy-and-storage"><img src="docs/assets/badges/browser.svg" alt="Runs entirely in the browser"></a>
  <a href="#export"><img src="docs/assets/badges/export.svg" alt="A4 PDF and PNG export"></a>
  <a href="https://github.com/H0NEYP0T-466/Handwrite/actions/workflows/pages.yml"><img src="https://github.com/H0NEYP0T-466/Handwrite/actions/workflows/pages.yml/badge.svg?branch=main" alt="GitHub Pages build and deployment workflow"></a>
</p>

<p align="center">Turn typed notes, assignments, equations and simple diagrams into printable A4 pages using a captured handwriting profile.</p>

<p align="center">
  <a href="https://h0neyp0t-466.github.io/Handwrite/"><strong>Try Handwrite</strong></a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#your-own-handwriting">Your handwriting</a> ·
  <a href="#requirements">Requirements</a> ·
  <a href="#dependencies">Dependencies</a>
</p>

![Handwrite editor and live A4 preview showing a synthetic assignment with black marker labels and blue handwritten text](docs/assets/assignment-preview.webp)

*Actual app preview using the built-in owner profile and fictional assignment details. The left panel contains the editable source; the right panel displays the rendered page.*

## Quickstart

1. Open [Handwrite](https://h0neyp0t-466.github.io/Handwrite/).
2. In **Edit**, paste or write your content. Click **Example** to try a sample with tables, code and math.
3. Pick **Owner's handwriting** to try the built-in profile or import your own.
4. Use **Page setup** to adjust paper, spacing, margins and ink. The live preview automatically paginates the content.
5. Select **Download PDF** to export printable A4 pages, or **PNG** for the selected page.

No backend, API key, account or paid service is needed.

## Features

| Feature | What you can do |
| --- | --- |
| Personalized characters | Use the built-in captured glyphs or import your own handwriting profile. |
| Assignment header | Insert six editable fields with black marker labels, handwritten values and a divider. |
| Structured content | Render text, bold black marker headings, lists, tables, fenced code, basic equations, fractions, flowcharts, branching diagrams and horizontal bar charts. |
| Page setup | Choose plain, ruled or grid paper; adjust size, margins, spacing, ink colors, intensity and pen thickness. |
| Page preview and export | Preview A4 portrait pages, jump to any page and export PDF or PNG. Document text and page count have no fixed application cap. |
| Local editing | Retain the document and custom handwriting profile in browser storage. |

### Assignment header

Choose **+ Assignment header** from the editor. Fill in **Submitted to**, **Submitted by**, **Roll-Number**, **Section**, **Subject** and **Context**. Clicking **Insert header at top** adds the template without removing your document. Reopen the dialog to change existing fields.

The built-in handwriting profile uses extracted black marker forms of the generic field labels. Values use your selected handwriting. No original assignment pages or personal identifiers are bundled.

### Supported formatting

The editor accepts Markdown-style blocks. Headings (`#`, `##`, `###`) use a bold marker nib with black ink by default, while body text retains its selected pen color. Change the heading color in Page setup. It is not a full Markdown or LaTeX engine.

| Content | Syntax |
| --- | --- |
| Heading | `# Heading`, `## Subheading`, `### Heading` |
| List | `- Item` or `1. Item` |
| Table | Pipe-separated header, separator and rows |
| Code | Fenced block with a language such as Python (indentation preserved) |
| Equation | `$$ x^2 + y^2 = r^2 $$` |
| Fraction | Standalone math block containing `\frac{a+b}{c}` |
| Flow | Fenced `flow` block, e.g. `Start -> Process -> End` |
| Branching diagram | Fenced `diagram` block with one edge or chain per line |
| Bar chart | Fenced `chart` block with `Label: 12` per line; nonnegative values |
| Page break | `[pagebreak]` on its own line |

Try this in the editor:

~~~text
# Database Systems
## Normalization
Normalization reduces data repetition.

- A primary key identifies a row.
- A foreign key links related tables.

| Table | Rows |
| --- | --- |
| Student | 25 |
| Course | 4 |

```flow
Collect data -> Validate records -> Store results
```

$$ x^2 + y^2 = r^2 $$
~~~

### Your own handwriting

- Open **Handwriting** and select **Import your handwriting (.json)** if you already have a Handwrite profile.
- To build one manually, select **Add a character from photo**. Choose a clear local photo of your own writing, drag a box around an individual character, assign the character and its body or heading style, adjust the ink cutoff and baseline, and select **Add to profile**. Repeat for the characters you need.
- **Download profile backup** saves your custom character data as JSON. Keep a copy before clearing browser data.

The profile represents individual masked character images, optional alternate forms, measured advances and spacing. A missing glyph uses the bundled [Caveat](https://www.npmjs.com/package/@fontsource/caveat) fallback font (SIL Open Font License); the preview identifies fallback characters and the percentage using the selected profile.

For larger batches of scanned PDFs, see [offline profile creation](docs/profile-creation.md).

### Export

PDF export generates physical 210 × 297 mm pages, using the same Canvas layout as the preview at approximately 300 DPI. The resulting PDF contains rasterized page images rather than searchable text. PNG export saves the current page. Exports can work offline after the app and necessary assets have loaded.

## Requirements

<p align="center">
  <a href="https://nodejs.org/"><img src="docs/assets/badges/node.svg" alt="Node.js 24 or later"></a>
  <a href="https://docs.npmjs.com/"><img src="docs/assets/badges/npm.svg" alt="npm"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API"><img src="docs/assets/badges/platform.svg" alt="Modern browser with Canvas"></a>
</p>

- **Hosted application:** a modern browser with JavaScript, Canvas 2D and local storage.
- **Local development:** Node.js 24+ (the Pages workflow uses Node.js 24), npm and Git.
- **Optional profile extraction:** Python 3 and Tesseract OCR. See the [profile guide](docs/profile-creation.md).
- No GPU or server is required to render a document.

### Run locally

```bash
git clone https://github.com/H0NEYP0T-466/Handwrite.git
cd Handwrite
npm ci
npm run dev
```

Open the local URL printed by Vite, then follow the [quickstart](#quickstart).

```bash
npm test          # run parser and profile unit tests
npm run build     # type-check and create the static production bundle
npm run preview   # serve the production build locally
```

## Dependencies

Direct npm dependencies are listed below. The exact installed versions are pinned in [package-lock.json](package-lock.json); ranges come from [package.json](package.json).

**Runtime and bundled assets**

<p align="center">
  <a href="https://www.npmjs.com/package/react"><img src="docs/assets/badges/react.svg" alt="React 19.3.1"></a>
  <a href="https://www.npmjs.com/package/react-dom"><img src="docs/assets/badges/react-dom.svg" alt="React DOM 19.3.1"></a>
  <a href="https://www.npmjs.com/package/jspdf"><img src="docs/assets/badges/jspdf.svg" alt="jsPDF 4.2.1"></a>
  <a href="https://www.npmjs.com/package/@fontsource/caveat"><img src="docs/assets/badges/caveat.svg" alt="Fontsource Caveat 5.3.1"></a>
</p>

| Package | Declared range | Locked | Purpose |
| --- | --- | --- | --- |
| `react` | ^19.2.0 | 19.3.1 | UI components and state |
| `react-dom` | ^19.2.0 | 19.3.1 | Render React UI in the browser |
| `jspdf` | ^4.0.0 | 4.2.1 | A4 PDF generation |
| `@fontsource/caveat` | ^5.2.8 | 5.3.1 | Bundled handwriting fallback font |

**Development**

<p align="center">
  <a href="https://www.npmjs.com/package/vite"><img src="docs/assets/badges/vite.svg" alt="Vite 7.3.8"></a>
  <a href="https://www.npmjs.com/package/typescript"><img src="docs/assets/badges/typescript.svg" alt="TypeScript 5.9.3"></a>
  <a href="https://www.npmjs.com/package/@vitejs/plugin-react"><img src="docs/assets/badges/plugin-react.svg" alt="Vite React plugin 5.2.0"></a>
  <a href="https://www.npmjs.com/package/@types/react"><img src="docs/assets/badges/types-react.svg" alt="React types 19.3.4"></a>
  <a href="https://www.npmjs.com/package/@types/react-dom"><img src="docs/assets/badges/types-react-dom.svg" alt="React DOM types 19.3.0"></a>
</p>

| Package | Declared range | Locked | Purpose |
| --- | --- | --- | --- |
| `vite` | ^7.3.0 | 7.3.8 | Development server and bundler |
| `typescript` | ^5.9.3 | 5.9.3 | Type checking |
| `@vitejs/plugin-react` | ^5.1.1 | 5.2.0 | React integration |
| `@types/react` | ^19.2.0 | 19.3.4 | React type definitions |
| `@types/react-dom` | ^19.2.0 | 19.3.0 | DOM type definitions |

**Optional offline tooling and browser tests**

<p align="center">
  <a href="https://www.python.org/"><img src="docs/assets/badges/python.svg" alt="Python 3"></a>
  <a href="https://pypi.org/project/PyMuPDF/"><img src="docs/assets/badges/pymupdf.svg" alt="PyMuPDF, unpinned"></a>
  <a href="https://pypi.org/project/Pillow/"><img src="docs/assets/badges/pillow.svg" alt="Pillow, unpinned"></a>
  <a href="https://pypi.org/project/numpy/"><img src="docs/assets/badges/numpy.svg" alt="NumPy, unpinned"></a>
  <a href="https://pypi.org/project/scipy/"><img src="docs/assets/badges/scipy.svg" alt="SciPy, unpinned"></a>
  <a href="https://tesseract-ocr.github.io/"><img src="docs/assets/badges/tesseract.svg" alt="Tesseract OCR"></a>
  <a href="https://pypi.org/project/playwright/"><img src="docs/assets/badges/playwright.svg" alt="Playwright, optional"></a>
</p>

| Tool | Version | Purpose |
| --- | --- | --- |
| [PyMuPDF](https://pypi.org/project/PyMuPDF/) | Not pinned | Render scanned PDF pages |
| [Pillow](https://pypi.org/project/Pillow/) | Not pinned | Image processing |
| [NumPy](https://pypi.org/project/numpy/) | Not pinned | Numeric pixel operations |
| [SciPy](https://pypi.org/project/scipy/) | Not pinned | Image processing operations |
| [Tesseract](https://tesseract-ocr.github.io/) | System installation | OCR-assisted candidate collection |
| [Playwright](https://pypi.org/project/playwright/) + Chromium | Not pinned | End-to-end browser tests |

Install the profile packages with `python -m pip install -r requirements-profile.txt`. Browser testing and profile creation are optional and separate from the hosted app.

## How it works

```mermaid
flowchart LR
    A["Document source"] --> B["Parse content blocks"]
    P["Character profile"] --> C["Glyphs and spacing"]
    B --> D["Canvas A4 layout"]
    C --> D
    S["Page settings"] --> D
    D --> E["Live preview"]
    D --> F["PDF / PNG export"]
```

The source parser separates structured blocks. The profile loader prepares character variants, and the layout engine selects characters and their spacing before drawing ink shapes to Canvas. Preview and export use the same layout logic.

| Path | Purpose |
| --- | --- |
| [src/main.tsx](src/main.tsx) | Editor, handwriting modes, assignment dialog, export |
| [src/document.ts](src/document.ts) | Document blocks and assignment template |
| [src/profile.ts](src/profile.ts) | Profile validation, loading and local image calibration |
| [src/render.ts](src/render.ts) | Text layout, handwriting and diagrams |
| [src/assignment-labels.ts](src/assignment-labels.ts) | Approved generic marker label masks |
| [public/owner-profile.json](public/owner-profile.json) | Approved built-in example glyph profile |
| [tools/](tools/) | Optional offline OCR and profile construction |
| [tests/](tests/) | Unit and browser smoke tests |
| [.github/workflows/pages.yml](.github/workflows/pages.yml) | GitHub Pages build and deployment |
| [docs/](docs/) | Documentation and preview assets |

## Deploy

The production output is static in `dist/`. The [Pages workflow](.github/workflows/pages.yml) runs `npm ci`, tests and builds on pushes to `main`, then deploys the bundle through GitHub Actions. For a fork, select **Settings → Pages → GitHub Actions** as the publishing source. For Vercel or another static hosting service, use `npm run build` with `dist` as the output directory.

## Privacy and storage

Document text, assignment details, photos imported for character calibration and custom profiles are processed locally in the browser. Local storage is used to retain document text, settings, selected profile mode and the custom profile. The repository publishes only the approved owner glyph profile and generic marker labels, not source scans or private documents. Keep a downloaded backup of your profile and export important documents before clearing site data or changing browsers.

Use handwriting samples you own or have permission to use. Handwrite is intended for permitted digital handwriting, not falsified signatures or misrepresented authorship.

## Scope and limitations

Handwrite v0.1 is a **character-based renderer**, not a neural handwriting synthesis model. It preserves captured ink shapes and measured spacing but does not recreate exact cursive joins, continuous pen motion or the writer's pressure dynamics. Unseen characters fall back to a font and are identified in the UI. Table grids, flowchart and branching-diagram borders and arrows, and chart outlines have gently irregular, repeatable pen strokes. Full LaTeX, arbitrary matrices, freehand sketches, unrestricted diagram layouts, rich-document imports and automated browser-side profile training are not implemented. Very large documents remain subject to available browser memory, export processing time and local storage capacity.

| Symptom | What to do |
| --- | --- |
| Some characters look different | Check the fallback list and add those characters to your profile. |
| Ink looks too light or heavy | Adjust Ink intensity and Pen thickness in Page setup. |
| Custom profile does not load | Check it is a Handwrite JSON profile and re-export it if possible. |
| Changes disappear after clearing site data | Reimport your saved profile and restore the document text. |
| Content does not fit or diagram overlaps | Adjust margins or spacing, split the content or simplify the diagram. |

## Verification

Node tests cover parsing, math shorthand, diagram topology, chart data and profile validation. To exercise the browser workflows, build the app, install Python Playwright and Chromium, and run the smoke tests against the static bundle. The long-document test also requires `pdfinfo` from Poppler.

```bash
python -m pip install playwright
python -m playwright install chromium
npm run build
python -m http.server 8765 --directory dist
```

From a separate terminal inside the repository:

```bash
python tests/smoke.py http://127.0.0.1:8765 public/owner-profile.json /tmp/handwrite-smoke
python tests/assignment-smoke.py http://127.0.0.1:8765 /tmp/handwrite-assignment
python tests/marker-smoke.py http://127.0.0.1:8765 /tmp/handwrite-marker
python tests/diagram-smoke.py http://127.0.0.1:8765 /tmp/handwrite-diagram
python tests/table-smoke.py http://127.0.0.1:8765 /tmp/handwrite-table
python tests/long-document-smoke.py http://127.0.0.1:8765 /tmp/handwrite-long-document
```

The smoke tests exercise profile import and selection, mixed-content pagination, offline PDF/PNG export, persistence, phone-width layout, assignment header insertion/editing and black marker heading migration. Set `CHROMIUM_PATH` to use an existing Chromium executable.

## Support and license

Use [GitHub Issues](https://github.com/H0NEYP0T-466/Handwrite/issues) for bug reports and feature suggestions. Include the browser, reproduction steps and synthetic example input; do not attach private handwriting samples or personal assignments. The repository does not currently declare a project-wide license. Third-party dependencies and the bundled Caveat font retain their respective licenses.

<p align="center">Made with 💚 by <a href="https://github.com/H0NEYP0T-466">H0NEYP0T-466</a></p>
