// Turns a File (photo or PDF) into an array of page images as data URLs.
// Photos pass through untouched; PDF pages are drawn to canvas in the browser
// (READING.md: never send the PDF text layer).
export async function filesToPageImages(files) {
  const pages = [];
  for (const file of files) {
    if (file.type === "application/pdf") {
      pages.push(...(await pdfToImages(file)));
    } else if (file.type.startsWith("image/")) {
      pages.push(await fileToDataUrl(file));
    }
  }
  return pages;
}

async function pdfToImages(file) {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() })
    .promise;
  const images = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const scale = 2; // sharp enough for small print on a 72 dpi page
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
    }).promise;
    images.push(canvas.toDataURL("image/jpeg", 0.92));
  }
  return images;
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
