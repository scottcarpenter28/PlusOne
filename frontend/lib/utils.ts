/** Unit conversion helpers for fitness tracker records. */

const CARDIO_TAGS = new Set([
  "cardio",
  "running",
  "cycling",
  "walking",
  "swimming",
  "row",
  "rowing",
  "hiking",
]);

/** Convert weight between LB and KG, rounded to 1 decimal place. */
export function convertWeight(
  value: number,
  from: "LB" | "KG",
  to: "LB" | "KG",
): number {
  if (from === to) return value;
  if (from === "KG" && to === "LB") return Math.round(value * 2.20462 * 10) / 10;
  if (from === "LB" && to === "KG") return Math.round(value / 2.20462 * 10) / 10;
  return value;
}

/** Convert distance between MI and KM, rounded to 1 decimal place. */
export function convertDistance(
  value: number,
  from: "MI" | "KM",
  to: "MI" | "KM",
): number {
  if (from === to) return value;
  if (from === "KM" && to === "MI") return Math.round(value * 0.621371 * 10) / 10;
  if (from === "MI" && to === "KM") return Math.round(value / 0.621371 * 10) / 10;
  return value;
}

/** Return the display symbol for a weight unit. */
export function weightSymbol(unit: "LB" | "KG"): string {
  return unit === "LB" ? "lbs" : "kg";
}

/** Check if an exercise has any cardio-related tags. */
export function isCardioExercise(tags?: string[]): boolean {
  if (!tags?.length) return false;
  return tags.some((tag) => CARDIO_TAGS.has(tag.toLowerCase()));
}
