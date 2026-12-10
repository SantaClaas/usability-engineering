// Renders the document with PDF.js, so it shows the same in every browser, phones included. Each
// page is a canvas with PDF.js's text layer over it (so text can be selected and found with the
// browser's search) and its links. Pages are drawn when they come near the screen, and drawn again
// at the new size when the window's width changes.

const main = document.getElementById("pages");
const assets = new URL(main.dataset.assets, location.href);
const pdfUrl = new URL(main.dataset.pdf, location.href);
const header = document.querySelector(".top-app-bar");

// Material's on-scroll color for the app bar comes from a scroll-state container query in
// style.css. Where that isn't supported, a scroll listener sets data-scrolled instead.
if (!CSS.supports("container-type", "scroll-state")) {
  const onScroll = () => header.toggleAttribute("data-scrolled", scrollY > 0);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function showError() {
  const message = document.createElement("p");
  message.className = "message";
  message.append("Das Dokument konnte nicht angezeigt werden. ");
  const link = document.createElement("a");
  link.href = pdfUrl.href;
  link.textContent = "PDF öffnen";
  message.append(link);
  main.replaceChildren(message);
}

try {
  const pdfjs = await import(new URL("pdf.min.mjs", assets).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", assets).href;
  const resources = new URL("pdfjs/", assets);

  const pdf = await pdfjs.getDocument({
    url: pdfUrl.href,
    cMapUrl: new URL("cmaps/", resources).href,
    standardFontDataUrl: new URL("standard_fonts/", resources).href,
    iccUrl: new URL("iccs/", resources).href,
    wasmUrl: new URL("wasm/", resources).href,
    isEvalSupported: false,
  }).promise;

  const first = await pdf.getPage(1);
  const firstSize = first.getViewport({ scale: 1 });

  /** @type {{ element: HTMLElement, number: number, width: number, task: Promise<void> | null }[]} */
  const pages = [];
  // The first page is already in the HTML, showing the thumbnail, so the view transition from the
  // overview has it to morph into. It stays in place; the others follow it.
  const placeholder = main.querySelector(".page");
  for (let number = 1; number <= pdf.numPages; number++) {
    const element =
      number === 1 && placeholder ? placeholder : document.createElement("div");
    element.className = "page";
    // A group, not a region: a landmark per page would bury the page's real landmarks.
    element.setAttribute("role", "group");
    element.setAttribute("aria-label", `Seite ${number} von ${pdf.numPages}`);
    element.style.setProperty("--page-ratio", `${firstSize.width} / ${firstSize.height}`);
    pages.push({ element, number, width: 0, task: null });
  }
  for (const { element } of pages) {
    if (!element.isConnected) main.append(element);
  }

  async function scrollToDestination(destination) {
    const explicit =
      typeof destination === "string" ? await pdf.getDestination(destination) : destination;
    if (!Array.isArray(explicit)) return;
    const [reference, kind, ...arguments_] = explicit;
    const index =
      typeof reference === "number" ? reference : await pdf.getPageIndex(reference);
    const page = pages[index];
    if (!page) return;
    let offset = 0;
    // XYZ and FitH name the point at the top of the screen. y counts from the page's bottom.
    const top = kind?.name === "XYZ" ? arguments_[1] : kind?.name === "FitH" ? arguments_[0] : null;
    if (typeof top === "number") {
      const pdfPage = await pdf.getPage(index + 1);
      const viewport = pdfPage.getViewport({ scale: page.element.clientWidth / pdfPage.view[2] });
      offset = viewport.convertToViewportPoint(0, top)[1];
    }
    const y =
      page.element.getBoundingClientRect().top + scrollY + offset - header.offsetHeight - 8;
    scrollTo({ top: Math.max(0, y) });
  }

  async function addLinks(page, element, viewport) {
    const annotations = await page.getAnnotations({ intent: "display" });
    const layer = document.createElement("div");
    layer.className = "links";
    for (const annotation of annotations) {
      if (annotation.subtype !== "Link" || (!annotation.url && !annotation.dest)) continue;
      const [left, bottom, right, top] = annotation.rect;
      const [x1, y1] = viewport.convertToViewportPoint(left, bottom);
      const [x2, y2] = viewport.convertToViewportPoint(right, top);
      const link = document.createElement("a");
      link.style.left = `${(Math.min(x1, x2) / viewport.width) * 100}%`;
      link.style.top = `${(Math.min(y1, y2) / viewport.height) * 100}%`;
      link.style.width = `${(Math.abs(x2 - x1) / viewport.width) * 100}%`;
      link.style.height = `${(Math.abs(y2 - y1) / viewport.height) * 100}%`;
      if (annotation.url) {
        link.href = annotation.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.title = annotation.url;
      } else {
        link.href = "#";
        link.addEventListener("click", (event) => {
          event.preventDefault();
          scrollToDestination(annotation.dest);
        });
      }
      layer.append(link);
    }
    if (layer.childElementCount > 0) element.append(layer);
  }

  async function render(entry) {
    const { element, number } = entry;
    const width = element.clientWidth;
    if (width === 0 || width === entry.width) return;
    entry.width = width;
    const page = await pdf.getPage(number);
    const unscaled = page.getViewport({ scale: 1 });
    const scale = width / unscaled.width;
    const viewport = page.getViewport({ scale });
    const pixelRatio = Math.min(devicePixelRatio || 1, 3);

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width * pixelRatio);
    canvas.height = Math.floor(viewport.height * pixelRatio);
    canvas.setAttribute("aria-hidden", "true");
    await page.render({
      canvas,
      viewport,
      transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
    }).promise;

    const textLayer = document.createElement("div");
    textLayer.className = "textLayer";
    element.style.setProperty("--page-ratio", `${unscaled.width} / ${unscaled.height}`);
    element.style.setProperty("--scale-factor", String(scale));
    element.style.setProperty("--user-unit", String(viewport.userUnit ?? 1));
    element.style.setProperty("--total-scale-factor", "calc(var(--scale-factor) * var(--user-unit))");
    element.style.setProperty("--scale-round-x", "1px");
    element.style.setProperty("--scale-round-y", "1px");
    await new pdfjs.TextLayer({
      textContentSource: page.streamTextContent(),
      container: textLayer,
      viewport,
    }).render();

    // Swap in the new drawing only when it's done, so a page never goes blank while it redraws.
    element.replaceChildren(canvas, textLayer);
    await addLinks(page, element, viewport);
  }

  function schedule(entry) {
    entry.task = (entry.task ?? Promise.resolve()).then(() => render(entry)).catch(console.error);
  }

  const visible = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const entry = pages.find(({ element }) => element === target);
        if (isIntersecting) {
          visible.add(entry);
          schedule(entry);
        } else {
          visible.delete(entry);
        }
      }
    },
    { rootMargin: "100% 0px" },
  );
  for (const { element } of pages) observer.observe(element);

  // A new width draws the pages near the screen again; the others when they come near.
  let resizeTimer;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      for (const entry of visible) schedule(entry);
    }, 150);
  }).observe(main);
} catch (error) {
  console.error(error);
  showError();
}
