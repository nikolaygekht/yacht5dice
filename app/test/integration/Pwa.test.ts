// Step 021 on the screen (D-045): the main menu offers to install the game — the browser's own prompt,
// or the iPhone's steps — only where it can, and a new version only on the main menu, never in a
// match. The browser's facts come from fake sources (a browser test cannot raise
// `beforeinstallprompt` nor publish a new version).
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import type { Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import type { InstallFacts } from '../../src/pwa/offers';
import type { InstallSource, UpdateSource } from '../../src/pwa/sources';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

class FakeInstall implements InstallSource {
  prompted = 0;
  #facts: InstallFacts;
  readonly #listeners = new Set<() => void>();
  constructor(facts: Partial<InstallFacts>) {
    this.#facts = { canPrompt: false, installed: false, appleMobile: false, ...facts };
  }
  facts = () => this.#facts;
  subscribe = (l: () => void) => (this.#listeners.add(l), () => this.#listeners.delete(l));
  prompt = () => {
    this.prompted += 1;
    return Promise.resolve();
  };
  /** The browser says something new. */
  set(facts: Partial<InstallFacts>): void {
    this.#facts = { ...this.#facts, ...facts };
    for (const l of this.#listeners) l();
  }
}

class FakeUpdates implements UpdateSource {
  applied = 0;
  #ready = false;
  readonly #listeners = new Set<() => void>();
  ready = () => this.#ready;
  subscribe = (l: () => void) => (this.#listeners.add(l), () => this.#listeners.delete(l));
  apply = () => {
    this.applied += 1;
  };
  arrive(): void {
    this.#ready = true;
    for (const l of this.#listeners) l();
  }
}

function open(install: InstallSource, updates: UpdateSource = new FakeUpdates()) {
  const play = (setup: Setup): MatchSession => session({ rules: setup.rules });
  render(App, { props: { start: MENU, play, pwa: { install, updates } } });
}

const installItem = () => screen.queryByRole('button', { name: /^Install the game/ });
const steps = () => screen.queryByRole('dialog', { name: 'Install on iPhone or iPad' });

describe('Install in the main menu (D-045)', () => {
  it('where the browser holds its prompt: the item shows it', async () => {
    const install = new FakeInstall({ canPrompt: true });
    open(install);
    await fireEvent.click(installItem() as HTMLElement);
    expect(install.prompted).toBe(1);
  });

  it('the prompt arriving after the menu is shown brings the item; installing takes it away', async () => {
    const install = new FakeInstall({});
    open(install);
    expect(installItem()).toBeNull();
    install.set({ canPrompt: true });
    await Promise.resolve();
    expect(installItem()).not.toBeNull();
    install.set({ canPrompt: false, installed: true });
    await Promise.resolve();
    expect(installItem()).toBeNull();
  });

  it('on an iPhone’s Safari: the steps, in a dialog that Got it closes', async () => {
    const install = new FakeInstall({ appleMobile: true });
    open(install);
    await fireEvent.click(installItem() as HTMLElement);
    expect(install.prompted).toBe(0);
    expect(steps()?.hasAttribute('open')).toBe(true);
    expect(screen.getByText('Choose Add to Home Screen')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(steps()?.hasAttribute('open') ?? false).toBe(false);
  });

  it('installed, or nowhere to install: no item', () => {
    open(new FakeInstall({ installed: true, canPrompt: true, appleMobile: true }));
    expect(installItem()).toBeNull();
  });
});

describe('a new version (D-045)', () => {
  it('is offered on the main menu; Restart applies it', async () => {
    const updates = new FakeUpdates();
    open(new FakeInstall({}), updates);
    expect(screen.queryByText('A new version is ready')).toBeNull();
    updates.arrive();
    await Promise.resolve();
    expect(screen.getByText('A new version is ready')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(updates.applied).toBe(1);
  });

  it('arriving during a match: nothing in the match; back on the menu, the notice', async () => {
    const updates = new FakeUpdates();
    open(new FakeInstall({}), updates);
    await fireEvent.click(screen.getByRole('button', { name: 'New game' }));
    await fireEvent.click(screen.getByRole('radio', { name: 'Free game' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start →' }));
    updates.arrive();
    await Promise.resolve();
    expect(screen.queryByText('A new version is ready')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restart' })).toBeNull();

    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    await fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByText('A new version is ready')).toBeTruthy();
  });
});
