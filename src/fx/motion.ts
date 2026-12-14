/** Live `prefers-reduced-motion` check. */
const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

export function reducedMotion(): boolean {
  return query?.matches ?? false;
}
