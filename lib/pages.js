// Turns a File (photo or PDF) into an array of page images as data URLs.
// Photos are scaled down to at most 2400 px on the long side (a phone photo
// is 3-6 MB, over the 4.5 MB a Vercel request allows); PDF pages are drawn to
// canvas in the browser (READING.md: never send the PDF text layer).
export async function filesToPageImages(files) {
  const pages = [];
  for (const file of files) {
    if (file.type === "application/pdf") {
      pages.push(...(await pdfToImages(file)));
    } else if (file.type.startsWith("image/")) {
      pages.push(await photoToJpeg(file));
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

// Still sharper than the PDF pages (about 1200 x 1700) the AI reads well.
// The browser turns the photo upright (EXIF) when drawing it.
const MAX_SIDE = 2400;
async function photoToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    // Busy pages compress less: step the quality down until it fits
    for (const q of [0.9, 0.8, 0.7, 0.6]) {
      const out = canvas.toDataURL("image/jpeg", q);
      if (out.length < 3_000_000 || q === 0.6) return out;
    }
  } catch {
    throw new Error("A photo couldn't be opened. Take it again, or choose it as a JPEG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
