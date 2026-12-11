/**
 * The car's own clock (0 → 1), shared by the scene and the page that drives it.
 *
 *   0 → LAUNCH          rolls in, camera orbits once round it (inside the hero)
 *   LAUNCH → COVER_IN   pulls off toward the viewer; the camera rises above it
 *   COVER_IN → COVER_OUT  drives under the camera: hood, roof and boot fill the
 *                       whole screen while the page changes section behind it
 *   COVER_OUT → 1       the tail passes and the next section is revealed
 */
export const LAUNCH = 0.8;
export const COVER_IN = 0.905;
export const COVER_OUT = 0.964;
/**
 * From LAUNCH on, the clock runs evenly with the scroll (see HeroCar), so the
 * car's speed on screen follows the scroll without lurches. COVER_IN and
 * COVER_OUT are where the hero's end and the next section's arrival fall on
 * that even clock.
 */

/**
 * Scroll, in screen heights after the next section has pinned, over which
 * the car's tail passes and reveals it. That section holds still until then.
 */
export const REVEAL_AFTER = 0.8;
