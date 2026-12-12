// Entity (rule): what the main menu offers to install (step 021, D-045, BUILD-PLAN §3.3) — the
// browser's own prompt where it holds one (Chrome, Edge, Android), the steps of Add to Home Screen on
// an iPhone's or iPad's Safari, which has no prompt; nothing once installed, or where neither works.
// From the facts the browser reports (sources.ts).

export interface InstallFacts {
  /** The browser offered its install prompt (`beforeinstallprompt`) and it is held for the menu. */
  readonly canPrompt: boolean;
  /** Opened as an installed app, or installed just now. */
  readonly installed: boolean;
  /** Safari on an iPhone or iPad (isSafariOnAppleMobile). */
  readonly appleMobile: boolean;
}

export type InstallOffer = 'prompt' | 'steps' | null;

export function installOffer(facts: InstallFacts): InstallOffer {
  if (facts.installed) return null;
  if (facts.canPrompt) return 'prompt';
  return facts.appleMobile ? 'steps' : null;
}

/**
 * Safari on an iPhone, iPod or iPad. iPadOS says "Macintosh", like a Mac, but has touch points.
 * Other browsers on iOS name themselves (CriOS, FxiOS, EdgiOS…): the steps show Safari's toolbar.
 */
export function isSafariOnAppleMobile(userAgent: string, maxTouchPoints: number): boolean {
  const apple = /iPhone|iPod|iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return apple && /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
}
