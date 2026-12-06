import fs from "fs/promises";
import path from "path";

const ID_FILE = path.join(process.cwd(), "private", "my-id.json");

export async function loadId() {
  try {
    return JSON.parse(await fs.readFile(ID_FILE, "utf8"));
  } catch {
    return null;
  }
}

export async function saveId(profile) {
  await fs.writeFile(ID_FILE, JSON.stringify(profile, null, 2));
  return profile;
}
