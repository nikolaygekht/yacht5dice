// Step 016 on the screen: Duplicate chosen in the menus, and two people face to face — the names
// typed, who moves first said, a panel and a card column each, turns handed over, the end naming
// the winner (GAME-DESIGN §7.1, §7.3, D-042).
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { firstSeat } from '@yacht/engine';
import App from '../../src/App.svelte';
import { LocalDecider } from '../../src/bot/LocalDecider';
import { MatchSession } from '../../src/match/MatchSession';
import { lineUpOf, type Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import { instantPace } from '../support/paces';
import { dice, scriptedSeats, type Script } from '../support/scripted';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

const each = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces), dice(faces), dice(faces)]);

/** App on the menu; face to face plays scripted dice — the first seat 33355, the second 12346. */
function open(seed: number) {
  const played: Setup[] = [];
  const play = (setup: Setup): MatchSession => {
    played.push(setup);
    const f2f = setup.mode === 'freeGame' && setup.players === 'faceToFace';
    return new MatchSession({
      rules: setup.rules,
      lineUp: lineUpOf(setup),
      debug: false,
      seed,
      seeds: () => seed,
      decider: new LocalDecider(),
      pace: instantPace,
      ...(f2f ? { mode: scriptedSeats(each('33355'), each('12346')) } : {}),
    });
  };
  render(App, { props: { start: MENU, play } });
  return played;
}

const button = (name: RegExp | string) => screen.getByRole('button', { name });
/** The confirm: the tray's one button on full screen and the phone's under its card both write it (D-049); the first. */
const confirm = (name: RegExp) => screen.getAllByRole('button', { name })[0] as HTMLElement;
const radio = (name: RegExp | string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const card = () => screen.getByRole('group', { name: 'Scorecard' });

async function faceToFace(seed: number, names: [string, string]) {
  const played = open(seed);
  await fireEvent.click(button('New game'));
  await fireEvent.click(radio('Free game'));
  await fireEvent.click(radio('Face to face'));
  const [first, second] = screen.getAllByRole('textbox') as HTMLInputElement[];
  await fireEvent.input(first as HTMLInputElement, { target: { value: names[0] } });
  await fireEvent.input(second as HTMLInputElement, { target: { value: names[1] } });
  await fireEvent.click(button('Start →'));
  return played;
}

describe('Duplicate in the menus (§7.3)', () => {
  it('Duplicate, Margo → Start plays a Duplicate', async () => {
    const played = open(5);
    await fireEvent.click(button('New game'));
    await fireEvent.click(radio('Duplicate'));
    await fireEvent.click(radio(/Margo/));
    expect(screen.getByText('Duplicate · Classic · vs Margo')).toBeTruthy();
    await fireEvent.click(screen.getAllByRole('button', { name: /^Start/ })[0] as HTMLElement);
    expect(played.map((s) => s.mode)).toEqual(['duplicate']);
    expect(screen.getAllByText('Duplicate · Classic').length).toBeGreaterThan(0);
  });
});

describe('face to face (§7.1, D-042)', () => {
  it('the names typed are on the panels and the card; who moves first is said; the tray names them', async () => {
    const seed = 3;
    await faceToFace(seed, ['Anna', 'Ben']);
    const [first, second] = firstSeat(seed, 2) === 0 ? ['Anna', 'Ben'] : ['Ben', 'Anna'];
    expect(screen.getByText(`${first} moves first — drawn at the start. Pass the device after each turn.`)).toBeTruthy();
    expect(within(card()).getByText(first)).toBeTruthy();
    expect(within(card()).getByText(second)).toBeTruthy();
    expect(screen.getByText(`${first} — roll the dice to start your turn`)).toBeTruthy();
    expect(screen.getAllByText('to play')).toHaveLength(1);
  });

  it('a write hands the turn over; the end names the winner', async () => {
    const seed = 3;
    await faceToFace(seed, ['Anna', 'Ben']);
    const [first, second] = firstSeat(seed, 2) === 0 ? ['Anna', 'Ben'] : ['Ben', 'Anna'];
    // The first writes Full House (33355: 25); the second's turn opens, named.
    await key('Enter');
    await fireEvent.click(within(card()).getByRole('button', { name: /^Full House/ }));
    await fireEvent.click(confirm(/^Score 25 in Full House/));
    expect(screen.getByText(`${second} — roll the dice to start your turn`)).toBeTruthy();
    expect(screen.queryByText(/moves first/)).toBeNull();

    // Both write the first open box every turn to the end. The first seat rolls 33355, the second
    // 12346: the first is ahead on Full House (25) and Yacht… the totals decide, read from the card.
    while (heading() !== 'Match over') {
      await key('Enter');
      await key('ArrowDown');
      await key('Enter');
    }
    const totals = [screen.getByTestId('final-total').textContent, screen.getByTestId('opponent-final-total').textContent].map(Number);
    const verdict = totals[0] === totals[1] ? 'A draw' : `${totals[0] > totals[1] ? first : second} wins`;
    expect(screen.getByText(verdict)).toBeTruthy();
  });

  it('a name typed with markup is shown as its characters, never as markup — on the panels, the tray, the card and the end (layer 3, CODEX-REVIEW input boundaries)', async () => {
    const names: [string, string] = ['<b>Anna</b>', '<img src=x>'];
    await faceToFace(3, names);
    const literal = () => {
      for (const name of names) expect(screen.getAllByText(name).length).toBeGreaterThan(0);
      expect(document.querySelector('main b, main img')).toBeNull();
    };
    literal();
    while (heading() !== 'Match over') {
      await key('Enter');
      await key('ArrowDown');
      await key('Enter');
    }
    literal();
    expect(screen.getByText(/^(<b>Anna<\/b>|<img src=x>) wins$|^A draw$/)).toBeTruthy();
  });

  it('empty names play as "Player 1" and "Player 2" (layer 3)', async () => {
    await faceToFace(4, ['   ', '']);
    expect(within(card()).getByText('Player 1')).toBeTruthy();
    expect(within(card()).getByText('Player 2')).toBeTruthy();
  });
});
