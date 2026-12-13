// Entity (rule): the player's settings (D-051) — the bot's pace, the two hints, the key line on full
// screen; their defaults, and a pace's beat. What is read back from storage is checked whole, and
// anything else is refused.

export const PACES = ['slow', 'normal', 'fast'] as const;
export type PaceName = (typeof PACES)[number];

export interface Settings {
  readonly pace: PaceName;
  /** What each empty box would score: "+N" on the card (D-023's P-3). */
  readonly boxHints: boolean;
  /** The best boxes to score, under the dice ("You can score"). */
  readonly bestHints: boolean;
  /** The line of keys on full screen (D-026). */
  readonly keys: boolean;
}

export const DEFAULT_SETTINGS: Settings = { pace: 'normal', boxHints: true, bestHints: true, keys: true };

/** A step of a bot's turn on screen: Normal is D-028's beat, tuned by hand. */
const BEAT_MS: Record<PaceName, number> = { slow: 1100, normal: 700, fast: 350 };

export function beatMs(pace: PaceName): number {
  return BEAT_MS[pace];
}

/** As kept in storage. */
export interface StoredSettings {
  readonly format: 1;
  readonly values: Settings;
}

export function storedSettings(settings: Settings): StoredSettings {
  return { format: 1, values: settings };
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** `data` as the settings, or null if any part of it is not. */
export function parseSettings(data: unknown): Settings | null {
  if (!isObject(data) || data.format !== 1 || !isObject(data.values)) return null;
  const { pace, boxHints, bestHints, keys } = data.values;
  if (typeof pace !== 'string' || !(PACES as readonly string[]).includes(pace)) return null;
  if (typeof boxHints !== 'boolean' || typeof bestHints !== 'boolean' || typeof keys !== 'boolean') return null;
  return { pace: pace as PaceName, boxHints, bestHints, keys };
}
