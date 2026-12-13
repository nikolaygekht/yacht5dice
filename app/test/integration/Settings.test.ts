// Settings (D-051): from the menu; a pace chosen and saved; the switches; each clearing asks first —
// Cancel keeps, Clear clears — and is disabled with nothing to clear; About. In the match: "+N" off
// leaves an open box without a number, a chosen one with it; "You can score" off; the key line off
// (layer 2).
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import type { Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import { noStore } from '../../src/save/MatchStore';
import type { MatchRecord } from '../../src/save/record';
import { NO_RESULTS } from '../../src/save/results';
import { NO_SCORES } from '../../src/save/highScores';
import { ResultBook, ScoreBook } from '../../src/save/scoreKeeper';
import { SettingsBook } from '../../src/settings/SettingsBook';
import { DEFAULT_SETTINGS, storedSettings, type Settings, type StoredSettings } from '../../src/settings/settings';
import { DEFAULT_SETUP } from '../../src/menu/setup';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

const thirteen: Script = Array.from({ length: 13 }, () => [dice('33355'), dice('33355'), dice('33355')]);

function open(options: { settings?: Settings; kept?: MatchRecord | null; scores?: boolean; results?: boolean } = {}) {
  const saved: StoredSettings[] = [];
  const settingsBook = new SettingsBook(options.settings ?? DEFAULT_SETTINGS, { load: () => Promise.resolve(null), save: (s) => (saved.push(s), Promise.resolve()), clear: () => Promise.resolve() });
  const book = new ScoreBook(options.scores ? { 'solo.classic': 200 } : NO_SCORES, noStore());
  const resultBook = new ResultBook(options.results ? { margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 200 } } } : NO_RESULTS, noStore());
  const play = (setup: Setup): MatchSession => session({ rules: setup.rules, mode: scriptedMode(thirteen) });
  render(App, { props: { start: MENU, play, settingsBook, book, resultBook, kept: options.kept ?? null, about: { version: '0.1.0', built: '2026-12-13' } } });
  return { saved, settingsBook, book, resultBook };
}

const button = (name: RegExp | string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const kept: MatchRecord = { format: 1, setup: { ...DEFAULT_SETUP, mode: 'freeGame' }, seed: 3, acts: [{ kind: 'roll', keep: 0 }] };

describe('the Settings screen (D-051)', () => {
  it('opens from the menu on the defaults; About shows the version and the build’s day; Menu returns', async () => {
    open();
    await fireEvent.click(button('Settings'));
    expect(heading()).toBe('Settings');
    expect(screen.getByRole('radio', { name: 'Normal' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('a step every 0.7 s')).toBeTruthy();
    for (const s of screen.getAllByRole('switch')) expect((s as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('Yacht Dice Game · version 0.1.0')).toBeTruthy();
    expect(screen.getByText('Built 2026-12-13')).toBeTruthy();
    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('a pace and a switch act at once and are saved', async () => {
    const { saved, settingsBook } = open();
    await fireEvent.click(button('Settings'));
    await fireEvent.click(screen.getByRole('radio', { name: 'Fast' }));
    expect(screen.getByRole('radio', { name: 'Fast' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('a step every 0.35 s')).toBeTruthy();
    await fireEvent.click(screen.getByRole('switch', { name: /What each box would score/ }));
    expect(settingsBook.settings).toEqual({ ...DEFAULT_SETTINGS, pace: 'fast', boxHints: false });
    expect(saved.at(-1)).toEqual(storedSettings(settingsBook.settings));
  });

  it('nothing to clear: each clearing disabled', async () => {
    open();
    await fireEvent.click(button('Settings'));
    for (const name of [/^Clear the high scores/, /^Clear your record against each/, /^Forget the saved match/]) expect(button(name).disabled).toBe(true);
  });

  it('each clearing asks first; Cancel keeps; Clear clears — the saved match gone from the menu too', async () => {
    const { book, resultBook } = open({ scores: true, results: true, kept });
    await fireEvent.click(button('Settings'));

    await fireEvent.click(button(/^Clear your record against each/));
    expect(within(dialog()).getByText('Clear your record?')).toBeTruthy();
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(resultBook.results).not.toEqual(NO_RESULTS);
    await fireEvent.click(button(/^Clear your record against each/));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Clear' }));
    expect(resultBook.results).toEqual(NO_RESULTS);
    expect(button(/^Clear your record against each/).disabled).toBe(true);

    await fireEvent.click(button(/^Clear the high scores/));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Clear' }));
    expect(book.scores).toEqual(NO_SCORES);

    await fireEvent.click(button(/^Forget the saved match/));
    expect(within(dialog()).getByText(/Your match in progress — Free game, turn 1 of 13 — will be lost/)).toBeTruthy();
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Forget' }));
    expect(button(/^Forget the saved match/).disabled).toBe(true);
    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    expect(button('Continue game').disabled).toBe(true);
  });
});

/** From the menu, a solo match, its first roll made. */
async function rolled(): Promise<void> {
  await fireEvent.click(button('New game'));
  await fireEvent.click(screen.getByRole('radio', { name: /Free game/ }));
  await fireEvent.click(button('Start →'));
  await fireEvent.keyDown(window, { key: 'Enter' });
}

const card = () => screen.getByRole('group', { name: 'Scorecard' });
const value = (box: string) => within(card()).getByRole('button', { name: new RegExp(`^${box}`) }).querySelector('[data-seat="0"]')?.textContent;

describe('the match as set (D-051)', () => {
  it('by default: "+N" on the card, "You can score", the key line', async () => {
    open();
    await rolled();
    expect(value('Full House')).toBe('+25');
    expect(screen.getByText('You can score')).toBeTruthy();
    expect(document.querySelector('.keys')).not.toBeNull();
  });

  it('the hints and the key line off: an open box shows no number until chosen; no "You can score"; no keys', async () => {
    open({ settings: { pace: 'normal', boxHints: false, bestHints: false, keys: false } });
    await rolled();
    expect(value('Full House')).toBe('');
    await fireEvent.click(within(card()).getByRole('button', { name: /^Full House/ }));
    expect(value('Full House')).toBe('25');
    expect(screen.queryByText('You can score')).toBeNull();
    expect(document.querySelector('.keys')).toBeNull();
  });
});
