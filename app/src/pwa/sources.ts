// Boundary: the browser's facts about installing and updating (step 021, D-045) — the only place
// `beforeinstallprompt`, `appinstalled`, the display mode and the service worker's update appear.
// The install prompt is held from the moment the page loads, so the menu can offer it later; the
// service worker's registration is handed in by the composition root (`virtual:pwa-register`), so
// nothing a test imports touches it.
import { isSafariOnAppleMobile, type InstallFacts } from './offers';

export interface InstallSource {
  facts(): InstallFacts;
  /** `listener` is called whenever the facts change; returns the unsubscribe. */
  subscribe(listener: () => void): () => void;
  /** Shows the browser's own install prompt; resolves once it is answered. */
  prompt(): Promise<void>;
}

export interface UpdateSource {
  /** A new version is downloaded and waiting. */
  ready(): boolean;
  subscribe(listener: () => void): () => void;
  /** Loads the new version: the page reloads. */
  apply(): void;
}

/** Chromium's `beforeinstallprompt` event: not in TypeScript's DOM library. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

/** Nothing to install, nothing to update: the tests' default and a browser without a worker. */
export const NO_INSTALL: InstallSource = { facts: () => ({ canPrompt: false, installed: false, appleMobile: false }), subscribe: () => () => {}, prompt: () => Promise.resolve() };
export const NO_UPDATES: UpdateSource = { ready: () => false, subscribe: () => () => {}, apply: () => {} };

function listeners() {
  const set = new Set<() => void>();
  return {
    add(listener: () => void): () => void {
      set.add(listener);
      return () => set.delete(listener);
    },
    tell(): void {
      for (const listener of set) listener();
    },
  };
}

export function browserInstall(win: Window): InstallSource {
  const told = listeners();
  let held: InstallPromptEvent | null = null;
  let installedNow = false;
  const standalone = () => win.matchMedia('(display-mode: standalone)').matches || (win.navigator as { standalone?: boolean }).standalone === true;

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // no mini-infobar: the menu offers it (D-045)
    held = event as InstallPromptEvent;
    told.tell();
  });
  win.addEventListener('appinstalled', () => {
    installedNow = true;
    held = null;
    told.tell();
  });

  return {
    facts: () => ({
      canPrompt: held !== null,
      installed: installedNow || standalone(),
      appleMobile: isSafariOnAppleMobile(win.navigator.userAgent, win.navigator.maxTouchPoints),
    }),
    subscribe: told.add,
    async prompt(): Promise<void> {
      const event = held;
      if (!event) return;
      held = null; // a prompt is shown once
      await event.prompt();
      await event.userChoice;
      told.tell();
    },
  };
}

/** `register` is `virtual:pwa-register`'s registerSW; it registers the worker at once. */
export function workerUpdates(register: (options: { immediate: boolean; onNeedRefresh: () => void }) => (reload?: boolean) => Promise<void>): UpdateSource {
  const told = listeners();
  let waiting = false;
  const update = register({
    immediate: true,
    onNeedRefresh: () => {
      waiting = true;
      told.tell();
    },
  });
  return {
    ready: () => waiting,
    subscribe: told.add,
    apply: () => void update(true),
  };
}
