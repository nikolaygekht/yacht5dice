// The roll as the person sees it with motion on (D-059, UI.md §4): the rolled dice in the air until
// the last lands — 450 ms for the first, 60 ms apart — the result withheld and every input but Esc
// dropped meanwhile; held dice still; under reduced motion nothing waits. jsdom has no matchMedia:
// it is stubbed here, and the clock is Vitest's.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import { matchProps } from '../support/app';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session as newSession } from '../support/sessions';

let reduce = false;
beforeEach(() => {
  reduce = false;
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((query: string) => ({ matches: reduce && query === '(prefers-reduced-motion: reduce)' })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  vi.useRealTimers();
  delete (window as { matchMedia?: unknown }).matchMedia;
});

const repeat = (n: number): Script => Array.from({ length: n }, () => [dice('33355'), dice('33355'), dice('33355')]);
function play() {
  const view = render(App, { props: matchProps(newSession({ rules: 'classic', mode: scriptedMode(repeat(13)) })) });
  return { tray: () => view.container.querySelector('.tray'), main: () => view.container.querySelector('main.match') };
}
const rollButton = () => screen.getByRole('button', { name: /^(Roll|Rolling)/ });
const dieNames = () => screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-label'));
const row = (box: string) => within(screen.getByRole('group', { name: 'Scorecard' })).getByRole('button', { name: new RegExp(`^${box}`) });
const key = (k: string) => fireEvent.keyDown(window, { key: k });

describe('a roll in the air (D-059)', () => {
  it('the dice tumble, the result withheld, until the last lands at 690 ms', async () => {
    const { tray } = play();
    await fireEvent.click(rollButton());
    expect(tray()?.hasAttribute('data-landing')).toBe(true);
    expect(rollButton().textContent?.trim()).toBe('Rolling…');
    expect(dieNames()).toEqual(Array(5).fill('Die rolling'));
    expect(row('Full House').textContent).not.toContain('+25'); // no "+N" before the dice land

    await vi.advanceTimersByTimeAsync(689);
    expect(tray()?.hasAttribute('data-landing')).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(tray()?.hasAttribute('data-landing')).toBe(false);
    expect(dieNames()).toEqual(['Die 3', 'Die 3', 'Die 3', 'Die 5', 'Die 5']);
    expect(row('Full House').textContent).toContain('+25');
    expect(rollButton().textContent?.trim()).toBe('Roll · 2 left');
  });

  it('in the air, taps and keys do nothing: no hold, no roll, no card', async () => {
    const { tray, main } = play();
    await fireEvent.click(rollButton());
    const first = screen.getAllByRole('button', { name: /^Die/ })[0] as HTMLElement;
    await fireEvent.click(first);
    await key(' ');
    await key('Enter');
    await key('ArrowDown');
    await fireEvent.click(rollButton());
    expect(main()?.getAttribute('data-pane')).toBe('dice');
    await vi.advanceTimersByTimeAsync(690);
    expect(tray()?.hasAttribute('data-landing')).toBe(false);
    expect(first.getAttribute('aria-pressed')).toBe('false');
    expect(rollButton().textContent?.trim()).toBe('Roll · 2 left'); // the second roll was not made
  });

  it('a held die stays still; the four rolled land in turn — the last at 630 ms', async () => {
    const { tray } = play();
    await fireEvent.click(rollButton());
    await vi.advanceTimersByTimeAsync(690);
    await fireEvent.click(screen.getAllByRole('button', { name: /^Die/ })[0] as HTMLElement);
    await fireEvent.click(rollButton());
    expect(dieNames()).toEqual(['Die 3', 'Die rolling', 'Die rolling', 'Die rolling', 'Die rolling']);
    await vi.advanceTimersByTimeAsync(629);
    expect(tray()?.hasAttribute('data-landing')).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(tray()?.hasAttribute('data-landing')).toBe(false);
  });

  it('a second roll to the same faces tumbles again', async () => {
    play();
    await fireEvent.click(rollButton());
    await vi.advanceTimersByTimeAsync(690);
    await fireEvent.click(rollButton());
    expect(dieNames()).toEqual(Array(5).fill('Die rolling'));
    await vi.advanceTimersByTimeAsync(690);
    expect(dieNames()).toEqual(['Die 3', 'Die 3', 'Die 3', 'Die 5', 'Die 5']);
  });

  it('Esc in the air leaves for the menu at once; nothing is left running', async () => {
    const { main } = play();
    await fireEvent.click(rollButton());
    await key('Escape');
    expect(main()).toBeNull();
    expect(screen.getByRole('button', { name: /Continue game/ })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(1000); // the landing's timers cleared or harmless
    expect(main()).toBeNull();
  });

  it('under reduced motion nothing waits: the result at once', async () => {
    reduce = true;
    const { tray } = play();
    await fireEvent.click(rollButton());
    expect(tray()?.hasAttribute('data-landing')).toBe(false);
    expect(dieNames()).toEqual(['Die 3', 'Die 3', 'Die 3', 'Die 5', 'Die 5']);
    expect(row('Full House').textContent).toContain('+25');
  });
});
