import fs from "fs/promises";
import path from "path";

const PINS_FILE = path.join(process.cwd(), "private", "show-doctor-pins.json");

// Tests the person pinned with "Add to Show doctor", in their order.
export async function loadPins() {
  try {
    return JSON.parse(await fs.readFile(PINS_FILE, "utf8"));
  } catch {
    return [];
  }
}

export async function savePins(pins) {
  await fs.writeFile(PINS_FILE, JSON.stringify(pins, null, 2));
  return pins;
}
