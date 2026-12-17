/**
 * Where the colour palette sits. Portrait phones and portrait tablets keep it
 * under the picture. A landscape phone, and a desktop window, put it beside
 * the picture so the sheet can grow.
 *
 * The media query and `paletteBesidePicture` are the same rule: landscape is
 * width greater than height, and a wide window counts as a desktop even when
 * it is taller than it is wide.
 */
export const SIDE_PALETTE_MIN_WIDTH = 1200;

export const SIDE_PALETTE_QUERY = `(orientation: landscape), (min-width: ${SIDE_PALETTE_MIN_WIDTH}px)`;

export function paletteBesidePicture(viewport: { width: number; height: number }): boolean {
  return viewport.width > viewport.height || viewport.width >= SIDE_PALETTE_MIN_WIDTH;
}
