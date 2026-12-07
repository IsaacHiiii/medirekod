// The pages of an upload that aren't saved yet, kept in this phone's browser
// (IndexedDB) so a refresh, a closed tab or a failed reading can continue
// later from "Add a report". Forgotten as soon as the upload finishes.
// Every call is best-effort: private browsing or full storage just means
// there's nothing to continue.

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("medirekod", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("upload");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, action) {
  try {
    const db = await open();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("upload", mode);
      const req = action(tx.objectStore("upload"));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return undefined;
  }
}

// The whole pile, with nothing saved yet
export const rememberPages = (pages) =>
  run("readwrite", (s) => {
    s.put(pages, "pages");
    s.put(0, "from");
  });

// Everything before page index `from` is saved (or set aside)
export const rememberFrom = (from) => run("readwrite", (s) => s.put(from, "from"));

export const forgetUpload = () => run("readwrite", (s) => s.clear());

// The pages still to do, or null
export async function unfinishedPages() {
  const pages = await run("readonly", (s) => s.get("pages"));
  const from = await run("readonly", (s) => s.get("from"));
  if (!Array.isArray(pages)) return null;
  const rest = pages.slice(from || 0);
  return rest.length > 0 ? rest : null;
}
