import imageCompression from "browser-image-compression";
import type { AllowedImageMimeType } from "@/lib/extract-schema";

export const MAX_PDF_PAGES = 4;
export const TARGET_LONG_EDGE_PX = 1568;
const MAX_COMPRESSED_MB = 1.6;

export interface PreparedDocumentPage {
  id: string;
  sourceName: string;
  pageNumber: number;
  totalPages: number;
  mimeType: AllowedImageMimeType;
  dataUrl: string;
  base64: string;
  width: number;
  height: number;
  byteSize: number;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read prepared image."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to encode image."));
    reader.readAsDataURL(blob);
  });
}

function splitDataUrl(dataUrl: string): { base64: string; byteSize: number } {
  const commaIndex = dataUrl.indexOf(",");
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  return {
    base64,
    byteSize: Math.floor((base64.length * 3) / 4),
  };
}

function measureImage(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not decode image dimensions."));
    img.src = dataUrl;
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Compresses an uploaded image file to ~1,568 px long edge JPEG/PNG.
 */
export async function prepareImageFile(file: File): Promise<PreparedDocumentPage> {
  const outputType: AllowedImageMimeType =
    file.type === "image/png" && file.size < 900_000 ? "image/png" : "image/jpeg";

  const compressed = await imageCompression(file, {
    maxSizeMB: MAX_COMPRESSED_MB,
    maxWidthOrHeight: TARGET_LONG_EDGE_PX,
    useWebWorker: true,
    fileType: outputType,
    initialQuality: 0.86,
  });

  const dataUrl = await blobToDataUrl(compressed);
  const { base64, byteSize } = splitDataUrl(dataUrl);
  const { width, height } = await measureImage(dataUrl);

  return {
    id: makeId("img"),
    sourceName: file.name,
    pageNumber: 1,
    totalPages: 1,
    mimeType: outputType,
    dataUrl,
    base64,
    width,
    height,
    byteSize,
  };
}

/**
 * Renders up to MAX_PDF_PAGES pages of a PDF in the browser using pdfjs-dist,
 * targeting ~1,568 px on the long edge and encoding each page as JPEG.
 */
export async function preparePdfFile(
  file: File,
  maxPages = MAX_PDF_PAGES,
): Promise<{ pages: PreparedDocumentPage[]; truncated: boolean; pageCount: number }> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const pagesToRender = Math.min(pageCount, maxPages);
  const pages: PreparedDocumentPage[] = [];

  for (let pageNumber = 1; pageNumber <= pagesToRender; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const unscaled = page.getViewport({ scale: 1 });
    const longEdge = Math.max(unscaled.width, unscaled.height);
    const scale = longEdge > 0 ? TARGET_LONG_EDGE_PX / longEdge : 1.5;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable for PDF rendering.");
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to export PDF page."))),
        "image/jpeg",
        0.86,
      );
    });

    const dataUrl = await blobToDataUrl(blob);
    const { base64, byteSize } = splitDataUrl(dataUrl);

    pages.push({
      id: makeId(`pdf-p${pageNumber}`),
      sourceName: file.name,
      pageNumber,
      totalPages: pageCount,
      mimeType: "image/jpeg",
      dataUrl,
      base64,
      width: canvas.width,
      height: canvas.height,
      byteSize,
    });
  }

  return {
    pages,
    truncated: pageCount > maxPages,
    pageCount,
  };
}

export async function prepareUploadedFile(file: File): Promise<{
  pages: PreparedDocumentPage[];
  truncated: boolean;
  pageCount: number;
}> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    return preparePdfFile(file, MAX_PDF_PAGES);
  }
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Please upload a PDF, JPG, PNG, or WebP file.");
  }
  const page = await prepareImageFile(file);
  return { pages: [page], truncated: false, pageCount: 1 };
}
