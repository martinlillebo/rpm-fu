/** Regular Enemy outfit palettes; each is a `pal-*` class with its colours in CSS. */
export type Palette = "indigo" | "charcoal" | "green" | "maroon" | "slate" | "plum";
export const PALETTES: readonly Palette[] = ["indigo", "charcoal", "green", "maroon", "slate", "plum"];

/** Accent colours for regular Enemies. */
export const NINJA_COLOURS = ["#ff3b5c", "#3be8ff", "#a6ff3b", "#c27bff", "#ff9f1c"] as const;
