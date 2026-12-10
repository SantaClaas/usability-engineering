// Builds the GitHub Pages site for the compiled documents: an overview with a card per document,
// and a viewer page per document at viewer/<file>.pdf/ that renders the PDF with PDF.js.
//
// Usage: node site/build.mjs --title "Site title" --out dist build/a.pdf build/b.pdf
//
// Each PDF needs a PNG of its first page next to it, with the same name (build/a.png), as
// `typst compile --format png --pages 1` makes it. The card's thumbnail is the upper third of that
// page, in AVIF and WebP at several widths, with a PNG fallback.
// A document's title is the PDF's Title (Typst writes `#set document(title: ...)` into it), or
// the file name when it has none.

import { copyFile, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const pdfjs = join(here, "node_modules", "pdfjs-dist");

const { values, positionals } = parseArgs({
  options: {
    title: { type: "string", default: "Dokumente" },
    out: { type: "string", default: "dist" },
  },
  allowPositionals: true,
});
if (positionals.length === 0) {
  console.error("Usage: node build.mjs --title <title> --out <directory> <file.pdf>...");
  process.exit(1);
}

// Thumbnail widths in pixels. The cards are at most about 30rem wide, so 960 covers them on
// screens with twice the pixel density.
const widths = [320, 480, 640, 960];
const fallbackWidth = 640;
// The part of the page the thumbnail shows, from the top.
const visibleFraction = 1 / 3;
// The card is at least 17rem and at most about 30rem wide, depending on the columns that fit.
const sizes = "(width < 36rem) calc(100vw - 2rem), 30rem";
// Until PDF.js has drawn it, the viewer's first page shows the same thumbnail, up to 60rem wide.
const viewerSizes = "(width < 36rem) calc(100vw - 1rem), min(100vw - 2rem, 60rem)";

const out = values.out;
await rm(out, { recursive: true, force: true });
await mkdir(join(out, "thumbnails"), { recursive: true });
await mkdir(join(out, "assets"), { recursive: true });

const escape = (text) =>
  text.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character],
  );

async function readTitle(path) {
  const data = new Uint8Array(await readFile(path));
  const task = getDocument({ data, isEvalSupported: false, verbosity: 0 });
  try {
    const { info } = await (await task.promise).getMetadata();
    const title = typeof info?.Title === "string" ? info.Title.trim() : "";
    return title || null;
  } finally {
    await task.destroy();
  }
}

async function makeThumbnails(png, name) {
  const page = sharp(png);
  const { width, height } = await page.metadata();
  const cropped = await page
    .extract({ left: 0, top: 0, width, height: Math.round(height * visibleFraction) })
    .toBuffer();
  const ratio = visibleFraction * (height / width);
  const usable = widths.filter((size) => size <= width);
  const files = { avif: [], webp: [] };
  for (const size of usable) {
    const resized = sharp(cropped).resize({ width: size });
    const avif = `thumbnails/${name}-${size}.avif`;
    const webp = `thumbnails/${name}-${size}.webp`;
    await resized.clone().avif({ quality: 60, effort: 6 }).toFile(join(out, avif));
    await resized.clone().webp({ quality: 80, effort: 6 }).toFile(join(out, webp));
    files.avif.push(`${avif} ${size}w`);
    files.webp.push(`${webp} ${size}w`);
  }
  const fallbackSize = Math.min(fallbackWidth, width);
  const fallback = `thumbnails/${name}-${fallbackSize}.png`;
  await sharp(cropped)
    .resize({ width: fallbackSize })
    .png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 })
    .toFile(join(out, fallback));
  return {
    avif: files.avif.join(", "),
    webp: files.webp.join(", "),
    fallback,
    width: fallbackSize,
    height: Math.round(fallbackSize * ratio),
  };
}

const icons = {
  download:
    '<svg class="icon" viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-337q-8 0-15-2.5t-13-8.5L308-492q-12-12-11.5-28t11.5-28q12-12 28.5-12.5T365-549l75 75v-286q0-17 11.5-28.5T480-800t28.5 11.5T520-760v286l75-75q12-12 28.5-11.5T652-548q11 12 11.5 28T652-492L508-348q-6 6-13 8.5t-15 2.5M240-160q-33 0-56.5-23.5T160-240v-80q0-17 11.5-28.5T200-360t28.5 11.5T240-320v80h480v-80q0-17 11.5-28.5T760-360t28.5 11.5T800-320v80q0 33-23.5 56.5T720-160z"/></svg>',
  back: '<svg class="icon" viewBox="0 -960 960 960" aria-hidden="true"><path d="m313-440 196 196q12 12 11.5 28T508-188q-12 11-28 11.5T452-188L188-452q-6-6-8.5-13t-2.5-15 2.5-15 8.5-13l264-264q11-11 27.5-11t28.5 11q12 12 12 28.5T508-715L313-520h447q17 0 28.5 11.5T800-480t-11.5 28.5T760-440z"/></svg>',
};

const head = (title, root) => `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escape(title)}</title>
<link rel="preload" href="${root}assets/google-sans-flex.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/style.css">`;

const documents = [];
for (const path of positionals) {
  const file = basename(path);
  const name = file.replace(/\.pdf$/i, "");
  const title = (await readTitle(path)) ?? name;
  const thumbnail = await makeThumbnails(join(dirname(path), `${name}.png`), name);
  await copyFile(path, join(out, file));
  documents.push({ file, name, title, thumbnail });
  console.log(`${file}: ${title}`);
}

// The thumbnail's <picture>, from a page `root` away from the site's top. `loading` is lazy on the
// overview and eager in the viewer, where it's the first thing to show.
const picture = (thumbnail, root, sizes, loading) => {
  const prefix = (list) =>
    list
      .split(", ")
      .map((entry) => root + entry)
      .join(", ");
  return `<source type="image/avif" srcset="${prefix(thumbnail.avif)}" sizes="${sizes}">
    <source type="image/webp" srcset="${prefix(thumbnail.webp)}" sizes="${sizes}">
    <img src="${root}${thumbnail.fallback}" width="${thumbnail.width}" height="${thumbnail.height}" alt="" loading="${loading}" decoding="async">`;
};

// Opening a document morphs its card's page into the viewer's first page, and back (see the view
// transition in style.css). Both carry the same view-transition-name, unique to the document.
const transitionName = (name) => `page-${name.replace(/[^A-Za-z0-9_-]/g, "-")}`;

const cards = documents
  .map(
    ({ file, name, title, thumbnail }) => `<li class="document-card">
  <picture class="thumbnail" style="view-transition-name: ${transitionName(name)}">
    ${picture(thumbnail, "", sizes, "lazy")}
  </picture>
  <div class="bar">
    <h2 class="title-medium"><a class="open" href="viewer/${encodeURIComponent(file)}/">${escape(title)}</a></h2>
    <a class="icon-button" href="${encodeURIComponent(file)}" download="${escape(file)}" title="Herunterladen">${icons.download}<span class="visually-hidden">${escape(title)} herunterladen</span></a>
  </div>
</li>`,
  )
  .join("\n");

await writeFile(
  join(out, "index.html"),
  `${head(values.title, "")}
</head>
<body class="overview">
<header class="top-app-bar"><h1 class="headline">${escape(values.title)}</h1></header>
<main>
<ul class="documents">
${cards}
</ul>
</main>
</body>
</html>
`,
);

for (const { file, name, title, thumbnail } of documents) {
  const directory = join(out, "viewer", file);
  await mkdir(directory, { recursive: true });
  const root = "../../";
  const pdf = `${root}${encodeURIComponent(file)}`;
  await writeFile(
    join(directory, "index.html"),
    `${head(title, root)}
<script type="module" src="${root}assets/viewer.js"></script>
</head>
<body class="viewer">
<header class="top-app-bar">
  <a class="icon-button" href="${root}" title="Zurück">${icons.back}<span class="visually-hidden">Zurück zur Übersicht</span></a>
  <h1 class="headline">${escape(title)}</h1>
  <a class="icon-button" href="${pdf}" download="${escape(file)}" title="Herunterladen">${icons.download}<span class="visually-hidden">Herunterladen</span></a>
</header>
<main id="pages" data-pdf="${pdf}" data-assets="${root}assets/" aria-busy="true">
  <noscript><p class="message">Die Vorschau braucht JavaScript. <a href="${pdf}">PDF öffnen</a></p></noscript>
  <div class="page" style="view-transition-name: ${transitionName(name)}">
    <picture class="preview">
    ${picture(thumbnail, root, viewerSizes, "eager")}
    </picture>
    <div class="progress" role="progressbar" aria-label="Dokument wird geladen"></div>
  </div>
</main>
</body>
</html>
`,
  );
}

for (const asset of ["style.css", "viewer.js", "google-sans-flex.woff2", "OFL.txt"]) {
  await copyFile(join(here, "assets", asset), join(out, "assets", asset));
}
await copyFile(join(pdfjs, "build", "pdf.min.mjs"), join(out, "assets", "pdf.min.mjs"));
await copyFile(
  join(pdfjs, "build", "pdf.worker.min.mjs"),
  join(out, "assets", "pdf.worker.min.mjs"),
);
await copyFile(join(pdfjs, "LICENSE"), join(out, "assets", "pdfjs-LICENSE.txt"));
// Loaded only when a document needs them: fonts it doesn't embed, CMaps, ICC profiles and the
// image decoders.
for (const folder of ["standard_fonts", "cmaps", "iccs", "wasm"]) {
  await cp(join(pdfjs, folder), join(out, "assets", "pdfjs", folder), { recursive: true });
}
// Pages publishes the folder as it is, without Jekyll.
await writeFile(join(out, ".nojekyll"), "");
