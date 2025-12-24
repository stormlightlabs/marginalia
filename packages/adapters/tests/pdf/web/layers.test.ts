import * as fs from "node:fs";
import * as path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { renderAnnotationLayer } from "../../../src/pdf/web/annotations";
import { destroyDocument, loadDocument, type PdfDocumentHandle } from "../../../src/pdf/web/load";
import { renderTextLayer } from "../../../src/pdf/web/text";

const FIXTURES_DIR = path.join(__dirname, "../../fixtures");
const MINIMAL_PDF_PATH = path.join(FIXTURES_DIR, "minimal.pdf");
const MINIMAL_PDF_BYTES = new Uint8Array(fs.readFileSync(MINIMAL_PDF_PATH));

describe("PDF.js layers", () => {
  let doc: PdfDocumentHandle;

  beforeAll(async () => {
    doc = await loadDocument({ type: "bytes", bytes: MINIMAL_PDF_BYTES });
  });

  afterAll(async () => {
    await destroyDocument(doc);
  });

  it("renders the text layer content and cleans up DOM nodes", async () => {
    const page = await doc.proxy.getPage(1);
    const viewport = page.getViewport({ scale: 1.0 });
    const container = document.createElement("div");
    const textContent = await page.getTextContent();

    expect(textContent.items.length).toBeGreaterThan(0);

    const cleanup = await renderTextLayer(container, page, viewport);

    expect(container.childNodes.length).toBeGreaterThan(0);
    expect(container.style.getPropertyValue("--scale-factor")).toBe("1");

    cleanup();
    expect(container.childNodes.length).toBe(0);
  });

  it("renders the annotation layer and clears the container on cleanup", async () => {
    const page = await doc.proxy.getPage(1);
    const viewport = page.getViewport({ scale: 1.0 });
    const container = document.createElement("div");
    const getAnnotationsSpy = vi.spyOn(page, "getAnnotations");

    const cleanup = await renderAnnotationLayer(container, page, viewport, {
      onLinkClick: vi.fn(),
      onDestinationClick: vi.fn(),
    });

    expect(getAnnotationsSpy).toHaveBeenCalledWith({ intent: "display" });

    cleanup();
    expect(container.childNodes.length).toBe(0);

    getAnnotationsSpy.mockRestore();
  });
});
