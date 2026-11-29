// Every tunable of the session in one place: how many rings the lock has, how slowly a ring
// turns, how long the dusk takes to fall and how the closing breaths are paced.

/** Rings of the lock, inner first. */
export const RING_COUNT = 5;
/** Resting places around a ring; the moon-gate settles at place 0, under the star. */
export const RING_STEPS = 12;
/** Seconds one gentle quarter-hour turn takes (eased in and out, never snapped). */
export const TURN_SECONDS = 1.5;
/** Seconds a ring takes to glow fully once it settles. */
export const SETTLE_GLOW_SECONDS = 3.2;

/**
 * The dusk: 0 is the lamp-lit start, 1 the dark end. Settled rings carry most of it; the passing
 * minutes add a little more on their own, so a long pause still dims the room.
 */
export const DUSK_PER_SETTLED_RING = 0.15;
export const DUSK_FROM_MINUTES = 0.04;
export const DUSK_MINUTES_CAP = 0.2;
/** Seconds the shown dusk takes to catch most of the way up to its target (a slow, smooth glide). */
export const DUSK_GLIDE_SECONDS = 9;
/** The fastest the dusk may ever move, per second, however much it has to catch up. */
export const DUSK_MOST_PER_SECOND = 0.03;

/** The lock opening: the gates fill with moonlight, then the rings drift outward and fade. */
export const OPENING_SECONDS = 7;

/** The closing breaths: in, a short rest, out, a short rest. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_HOLD_SECONDS = 1;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_REST_SECONDS = 1;
export const BREATH_COUNT = 3;

/** Seconds after the last breath before the goodnight card is fully shown. */
export const GOODNIGHT_FADE_SECONDS = 6;

/** Loudest the lullaby gets (at the start), as a gain. */
export const LULLABY_START_GAIN = 0.32;
/** How much of that is left at the deepest dusk. */
export const LULLABY_END_SHARE = 0.18;
