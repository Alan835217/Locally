# Locally

<div align = "center">
   <img src = "./assets/logo-256.png" alt = "Locally Logo" width="120" />
</div>

**Private browser tools. Your files never leave the tab.**

Locally is a static, client-side toolbox: compress a photo for an exam form, merge PDFs, unzip an archive, format JSON, run an EMI, generate a QR code. Every tool runs as JavaScript in *your* browser. There is no upload API, no account, and no server-side copy of what you drop in.

Built by **[Parmeshwar Kumar Mahto](https://github.com/Alan835217)**.

[Features](#what-you-can-do) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Repo layout](#repo-layout) · [For contributors](#for-nerds--contributors)

---

## Why this exists

Most “free online tools” quietly POST your marksheet, Aadhaar scan, or source dump to someone else’s origin. Locally does the opposite:

| Promise | What that actually means |
|---|---|
| No uploads | `File` / `ArrayBuffer` stay in memory in this tab |
| No account | Favourites and theme live in `localStorage` on this device |
| No queue | Canvas, Web Crypto, Web Audio, and `pdf-lib` run locally |
| No watermark | What you download is yours |

Some tools pull a **helper library from a CDN on first use** (PDF, ZIP, barcodes). After that, work still happens on-device. The **app shell is React** (Vite); each tool still runs in the browser with Canvas, Web Crypto, and `pdf-lib`.

---
## Screenshots
---
![](./Screenshots/one.png)
---
---
![](./Screenshots/two.png)
---
---
![](./Screenshots/three.png)
---
## What you can do

150+ tools, grouped the way people actually look for them:

| Category | Typical jobs |
|---|---|
| **Images** | Compress to a KB target, resize for exam forms, crop, watermark, batch-process to ZIP, collage |
| **PDF** | Merge, split, rotate, page numbers, watermark, images ↔ PDF, compress, extract text |
| **Files** | Create / extract / inspect ZIP, file inspector (magic bytes + hashes) |
| **Media** | Trim audio, grab video frames, voice memo, screen / camera record |
| **Data** | JSON format / flatten, CSV viewer, CSV ⇄ JSON / SQL / TSV, YAML ⇄ JSON |
| **Developer** | Base64, JWT decode, hashes, regex, UUID, cron, HTTP codes, Caesar, URL tools |
| **Text** | Word count, case, diff, find & replace, Markdown, TTS, slugs, extract emails/URLs |
| **Design** | Colour / contrast, palettes, gradients, shadows, favicons, screenshot mockups |
| **Utilities** | QR generate & scan, barcodes (Code 128 / EAN-13 / UPC / Code 39), passwords, units |
| **Students** | Exam photo resizer, signature pad, CGPA / SGPA, attendance, typing test, flashcards |
| **Money** | EMI, SIP, GST, FD / RD, CAGR, inflation, salary, tip — rupee-first |
| **Calculators** | Scientific pad, HCF/LCM, fractions, primes, BMI, fuel, electricity |
| **Social** | Platform image sizes, hashtags, character limits, thread splitter |
| **Time** | World clock, time zones, countdown, working days, week number |
| **Health** | Water, body-fat estimate, running pace, and related everyday maths |

Search everything with **Ctrl+K** (or **⌘K**). Pin tools with the star; pins stay in this browser only.

---

## Quick start

React + Vite. You need Node 18+.

```bash
git clone https://github.com/Alan835217/locally.git
cd locally
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

**Production build** (static files in `dist/`, good for GitHub Pages):

```bash
npm run build
npm run preview
```

Do not double-click `index.html` — the React app is a module and needs the Vite dev server or a `dist/` deploy. Keep `assets/` and `js/` next to the app.

---

## Keyboard

| Shortcut | Action |
|---|---|
| `Ctrl/⌘ K` | Command palette |
| `/` | Open search (when not in an input) |
| `↑` `↓` `Enter` | Move in the palette |
| `Esc` | Close palette |
| `Ctrl/⌘ V` | On the home drop card, paste a file or text |

---

## How it works

```
index.html
   │  Vite + React  (#/  #/c/:category  #/tool/:id  #/terms  #/privacy)
   ▼
src/App.jsx    shell: header (incl. language), pages, drawer, dock, search
js/core.js     CATS, TOOLS registry, T(), dropzone, download helpers
js/tools-*.js  each file registers tools with T({ id, cat, render })
```

A tool is a plain object:

```js
T({
  id: 'merge-pdf',
  cat: 'pdf',
  name: 'Merge PDF',
  desc: 'Join several PDFs into one, in the order you choose.',
  kw: 'merge combine join pdf',
  accepts: 'application/pdf,.pdf',
  render(root) { /* mount UI into #toolRoot */ }
});
```

Routing is hash-based on purpose: GitHub Pages, `file://`, and any static host all work without a rewrite rule.

**On-device APIs in play**

- **Canvas** — image compress / crop / filters / social sizes  
- **Web Crypto** — SHA-1 / 256 / 384 / 512  
- **Web Audio / MediaRecorder** — trim, voice, screen  
- **pdf-lib** — merge, split, stamp  
- **pdf.js** — rasterise pages, extract text  
- **JSZip** — create / extract archives  
- **JsBarcode / jsQR** — barcodes and QR scan  

Libraries are loaded **lazily** via `loadScript()` in `js/core.js` the first time a tool needs them.

```
pdf-lib @ 1.17.1
JSZip @ 3.10.1
pdf.js @ 3.11.174
qrcode-generator, jsQR, JsBarcode
Lucide icons (UMD)
```

---

## Repo layout

```
.
├── index.html          # shell: header, footer, palette
├── styles.css          # one stylesheet, light + dark
├── assets/
│   ├── logo.png        # nav mark (Pillow-generated PNG)
│   ├── logo-256.png
│   └── favicon.png
├── js/
│   ├── core.js         # registry + primitives
│   ├── main.js         # router, home, search
│   ├── tools-image.js
│   ├── tools-pdf.js
│   ├── tools-files.js
│   ├── tools-media.js
│   ├── tools-dev.js
│   ├── tools-text.js
│   ├── tools-misc.js   # design, QR, money, students (first wave)
│   ├── tools-more.js
│   ├── tools-plus.js
│   ├── tools-extra.js
│   └── tools-extra2.js
└── README.md
```

There is no bundler, no framework, no backend.

---

## Privacy, in one paragraph

Favourites (`locally.pins`), recents, and theme (`locally.theme`) are written to **localStorage**. File bytes are read with `FileReader` / `arrayBuffer()` and discarded when you leave the tool. Locally does not set an analytics cookie and does not phone home with your inputs. CDN requests (fonts, Lucide, pdf-lib, …) are the only network I/O; they do not receive your documents.

---

## Limits (read this before you file a bug)

- **Screen recording** needs a [secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts) (`https://` or `localhost`). Embedded previews often send `Permissions-Policy: display-capture=()` and `getDisplayMedia` will throw — that is the host page, not a Locally bug. Open the folder in a normal tab.
- **HEIC / some codecs** depend on what the browser can decode. Chrome/Edge are the practical target.
- **Huge PDFs / 50 MB zips** are bounded by tab RAM, not a server quota.
- **JWT “decoder”** reads header and payload; it does not prove a signature unless you use a verify tool with a key you paste yourself.
- Health and money tools are **estimators**, not medical, tax, or investment advice.

---

## For nerds / contributors

**Add a tool**

1. Pick a category in `CATS` (`js/core.js`).
2. Register with `T({...})` in the matching `js/tools-*.js` (or a new file — then add a `<script>` in `index.html` **before** `main.js`).
3. Reuse `dropzone`, `singleFile`, `ioTool`, `offerDownload`, `toast`. Don’t invent a second design language.
4. If you need a library, load it once through `loadScript` and cache it. Don’t add a build.

**Conventions**

- IDs are kebab-case and stable (they’re URLs and pin keys).
- `kw` is the search haystack; put exam-form slang and Indian English in there (`kb`, `ssc`, `upi`).
- Rupee tools use `inr()` / `en-IN`.
- Dark mode is a class on `<html>` plus CSS variables. Don’t hard-code `#fff` on overlays.

PRs that add a 20th colour-filter clone will be closed. PRs that fix a real workflow (download after merge, barcode checksums, timer `NaN`) will not.

---

## Author

**Parmeshwar Kumar Mahto**  
GitHub: [Alan835217](https://github.com/Alan835217) — other projects live there.

---

## License

MIT

