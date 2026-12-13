// The Opponents screen (D-050): from the menu — and full screen's "Your record against each" — the
// first of the roster shown: name, role, tiers, how they play, your record (won–lost[–drawn] and your
// best, or none yet); another chosen; Battle → and Duplicate → to the new game against them; a Battle
// played to its end counted in the record (layer 2).
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import type { Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import { NO_RESULTS, type Results } from '../../src/save/results';
import { noStore } from '../../src/save/MatchStore';
import { ResultBook } from '../../src/save/scoreKeeper';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

function open(results: Results = NO_RESULTS) {
  const played: Setup[] = [];
  const play = (setup: Setup): MatchSession => {
    played.push(setup);
    return session({ rules: setup.rules, opponent: setup.mode === 'freeGame' ? null : setup.opponent });
  };
  render(App, { props: { start: MENU, play, resultBook: new ResultBook(results, noStore()) } });
  return played;
}

const button = (name: RegExp | string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const card = () => document.querySelector('section.card') as HTMLElement;
/** A record cell's parts, read as a person would: the score, then what it counts. */
const cell = (row: string) => [...(card().querySelector(`[data-row="${row}"]`)?.children ?? [])].map((c) => c.textContent?.trim()).join(' ');

describe('the Opponents screen (D-050)', () => {
  it('opens from the menu on Timmy: role, tiers, how he plays, no game yet; Menu returns', async () => {
    open();
    await fireEvent.click(button('Opponents'));
    expect(heading()).toBe('Opponents');
    expect(card().dataset.shown).toBe('tema');
    expect(within(card()).getByRole('heading', { level: 2 }).textContent).toBe('Timmy');
    expect(card().textContent).toContain('Schoolkid rookie');
    expect(card().textContent).toContain('Classic · basic');
    expect(card().textContent).toContain('Holds what looks nice');
    for (const row of ['battle.classic', 'battle.color', 'duplicate.classic', 'duplicate.color']) expect(cell(row)).toBe('— no game yet');
    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('full screen’s “Your record against each” opens it too', async () => {
    open();
    await fireEvent.click(button(/^Your record against each/));
    expect(heading()).toBe('Opponents');
  });

  it('another chosen shows their card and your record: won–lost, with draws when there are some, and your best', async () => {
    open({ margo: { 'battle.classic': { won: 3, lost: 1, drawn: 0, best: 254 }, 'duplicate.color': { won: 0, lost: 1, drawn: 1, best: 288 } } });
    await fireEvent.click(button('Opponents'));
    await fireEvent.click(screen.getAllByRole('button', { name: 'Margo' })[0] as HTMLElement);
    expect(card().dataset.shown).toBe('margo');
    expect(button('Margo').getAttribute('aria-pressed')).toBe('true');
    expect(cell('battle.classic')).toBe('3–1 won–lost · best 254');
    expect(cell('duplicate.color')).toBe('0–1–1 won–lost–drawn · best 288');
    expect(cell('battle.color')).toBe('— no game yet');
  });

  it('Duplicate → opens the new game on Duplicate against the one shown', async () => {
    const played = open();
    await fireEvent.click(button('Opponents'));
    await fireEvent.click(button('The Magister'));
    await fireEvent.click(button('Duplicate →'));
    expect(heading()).toBe('New game');
    expect((screen.getByRole('radio', { name: /Duplicate/ }) as HTMLInputElement).checked).toBe(true);
    await fireEvent.click(button('Start →')); // full screen's Start, on the new game's one screen
    expect(played).toEqual([expect.objectContaining({ mode: 'duplicate', opponent: 'magistr' })]);
  });
});
