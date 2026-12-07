import { loadProfileRow, saveProfileField } from "./id";

// Tests the person pinned with "Add to Show doctor", in their order.
export async function loadPins() {
  return (await loadProfileRow())?.pins || [];
}

export async function savePins(pins) {
  return saveProfileField("pins", pins);
}
