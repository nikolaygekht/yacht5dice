// The high scores on screen (GAME-DESIGN §7.4, D-048): High scores from the menu, six rows, an empty
// one shown so; Clear disabled while every row is empty, otherwise asking first — Cancel focused and
// keeping them, Esc too, Clear emptying them; a solo match's end marks its new best, its first in the
// row or over the previous one, and the screen then shows it; no mark when the best stands (layer 2).
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import type { Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import { NO_SCORES, type HighScores, type StoredScores } from '../../src/save/highScores';
import type { ScoreStore } from '../../src/save/MatchStore';
import { ScoreBook } from '../../src/save/scoreKeeper';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

class MemoryScores implements ScoreStore {
  kept: StoredScores | null = null;
  load = () => Promise.resolve(this.kept);
  save = (s: StoredScores) => ((this.kept = s), Promise.resolve());
  clear = () => ((this.kept = null), Promise.resolve());
}

const thirteen: Script = Array.from({ length: 13 }, () => [dice('33355'), dice('33355'), dice('33355')]);

/** App on the main menu with `scores` as the page read them. */
function open(scores: HighScores = NO_SCORES) {
  const store = new MemoryScores();
  const book = new ScoreBook(scores, store);
  const play = (setup: Setup): MatchSession => session({ rules: setup.rules, mode: scriptedMode(thirteen) });
  render(App, { props: { start: MENU, play, book } });
  return { store, book };
}

const button = (name: RegExp | string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const row = (id: string) => document.querySelector(`[data-row="${id}"]`) as HTMLElement;
const best = (id: string) => row(id).querySelector('.best')?.textContent;
const key = (k: string) => fireEvent.keyDown(window, { key: k });

describe('the high scores screen (D-048)', () => {
  it('opens from the menu: six rows, each its mode and rules, the empty ones shown so; Menu returns', async () => {
    open({ 'solo.classic': 271, 'battle.color': 354 });
    await fireEvent.click(button('High scores'));
    expect(heading()).toBe('High scores');
    const rows = [...document.querySelectorAll('[data-row]')].map((r) => r.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toEqual([
      '1 Solo Classic 271',
      '1 Solo Color · no game yet —',
      '1:1 Battle Classic · no game yet —',
      '1:1 Battle Color 354',
      '1=1 Duplicate Classic · no game yet —',
      '1=1 Duplicate Color · no game yet —',
    ]);
    expect(within(row('solo.color')).getByLabelText('none yet')).toBeTruthy();
    await fireEvent.click(button('Menu'));
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('nothing to clear: Clear high scores is disabled', async () => {
    open();
    await fireEvent.click(button('High scores'));
    expect(button('Clear high scores').disabled).toBe(true);
  });

  it('Clear asks first, Cancel focused; Cancel and Esc keep them; Clear empties every row, saved', async () => {
    const { store, book } = open({ 'solo.classic': 271, 'duplicate.color': 400 });
    await fireEvent.click(button('High scores'));
    await fireEvent.click(button('Clear high scores'));
    expect(dialog().open).toBe(true);
    expect(within(dialog()).getByText('Clear high scores?')).toBeTruthy();
    expect(within(dialog()).getByRole('button', { name: 'Cancel' }).hasAttribute('autofocus')).toBe(true);
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(dialog().open).toBe(false);
    expect(best('solo.classic')).toBe('271');

    await fireEvent.click(button('Clear high scores'));
    await fireEvent(dialog(), new Event('cancel')); // Esc
    expect(dialog().open).toBe(false);
    expect(best('duplicate.color')).toBe('400');

    await fireEvent.click(button('Clear high scores'));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Clear' }));
    expect(dialog().open).toBe(false);
    expect(heading()).toBe('High scores');
    expect(best('solo.classic')).toBe('—');
    expect(best('duplicate.color')).toBe('—');
    expect(button('Clear high scores').disabled).toBe(true);
    expect(book.scores).toEqual(NO_SCORES);
    expect(store.kept).toEqual({ format: 1, best: {} });
  });
});

/** From the menu, a solo Classic match played to its end by the keyboard. */
async function playSolo(): Promise<void> {
  await fireEvent.click(button('New game'));
  await fireEvent.click(screen.getByRole('radio', { name: /Free game/ }));
  await fireEvent.click(button('Start →'));
  for (let turn = 1; turn <= 13; turn += 1) {
    await key('Enter');
    await key('ArrowDown');
    await key('Enter');
  }
  expect(heading()).toBe('Match over');
}

const total = () => screen.getByTestId('final-total').textContent;

describe('a new best at the match’s end (D-048)', () => {
  it('the row’s first: marked so; then the screen shows it', async () => {
    open();
    await playSolo();
    expect(screen.getByRole('status').textContent).toContain('New high score');
    expect(screen.getByText('Solo · Classic — your first in this row')).toBeTruthy();
    const score = total();
    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    await fireEvent.click(button('High scores'));
    expect(best('solo.classic')).toBe(score);
  });

  it('over a lower best: marked with the previous', async () => {
    open({ 'solo.classic': 5 });
    await playSolo();
    expect(screen.getByText('Solo · Classic — your best was 5')).toBeTruthy();
  });

  it('a best that stands: no mark', async () => {
    open({ 'solo.classic': 1000 });
    await playSolo();
    expect(screen.queryByText('New high score')).toBeNull();
  });
});
