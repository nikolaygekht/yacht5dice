import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import { matchProps } from '../support/app';
import type { RulesName } from '../../src/launch';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session as newSession } from '../support/sessions';

// jsdom lays nothing out and has no scrollIntoView; the browsers do (e2e).
const scrolled = vi.fn<(this: Element) => void>(function (this: Element) {});
beforeEach(() => {
  scrolled.mockClear();
  Element.prototype.scrollIntoView = scrolled;
});

function play(script: Script, rules: RulesName = 'classic') {
  const session = newSession({ rules, mode: scriptedMode(script) });
  const view = render(App, { props: matchProps(session) });
  const pane = () => view.container.querySelector('main')?.getAttribute('data-pane');
  return { session, pane };
}

const button = (name: RegExp | string) => screen.getByRole('button', { name });
/** The confirm: the tray's one button on full screen and the phone's under its card both write it (D-049); the first. */
const confirm = (name: RegExp) => screen.getAllByRole('button', { name })[0] as HTMLElement;
const rollButton = () => button(/^(Roll|No rolls left)/);
const card = () => screen.getByRole('group', { name: 'Scorecard' });
const row = (box: string) => within(card()).getByRole('button', { name: new RegExp(`^${box}`) });
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

/** Thirteen turns of 33355. */
const repeat = (n: number, faces = '33355'): Script => Array.from({ length: n }, () => [dice(faces), dice(faces), dice(faces)]);

describe('the match screen — by pointer', () => {
  it('opens on turn 1 with no dice and the page titled with the game', async () => {
    play(repeat(13));
    expect(heading()).toBe('Turn 1 / 13');
    expect(document.title).toBe('Yacht Dice Game');
    expect(screen.queryByRole('button', { name: /^Die/ })).toBeNull();
    expect(rollButton().textContent?.trim()).toBe('Roll');
  });

  it('a roll shows the five dice and what each box would score (P-3)', async () => {
    play(repeat(13));
    await fireEvent.click(rollButton());

    expect(screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-label'))).toEqual([
      'Die 3', 'Die 3', 'Die 3', 'Die 5', 'Die 5',
    ]);
    // 33355: Full House 25, Three of a Kind 19, Threes 9, Fives 10, Aces 0 (GAME-DESIGN §3–4).
    expect(row('Full House').textContent).toContain('+25');
    expect(row('Three of a Kind').textContent).toContain('+19');
    expect(row('Threes').textContent).toContain('+9');
    expect(row('Fives').textContent).toContain('+10');
    expect(row('Aces').textContent).toMatch(/0$/);
    expect(rollButton().textContent?.trim()).toBe('Roll · 2 left');
  });

  it('a tap holds a die and a second tap releases it', async () => {
    play(repeat(13));
    await fireEvent.click(rollButton());
    const first = screen.getAllByRole('button', { name: /^Die/ })[0];
    if (!first) throw new Error('no die');

    await fireEvent.click(first);
    expect(first.getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(first);
    expect(first.getAttribute('aria-pressed')).toBe('false');
  });

  it('choosing a box and confirming writes it, moves the total and passes the turn', async () => {
    play(repeat(13));
    await fireEvent.click(rollButton());
    await fireEvent.click(row('Full House'));

    expect(row('Full House').getAttribute('aria-pressed')).toBe('true');
    const write = confirm(/^Score 25 in Full House/);
    expect(write.textContent).toContain('grand total becomes 25');
    await fireEvent.click(write);

    expect(heading()).toBe('Turn 2 / 13');
    expect(row('Full House').textContent).toMatch(/25$/);
    expect((row('Full House') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('grand-total').textContent).toBe('25');
    expect(screen.getByTestId('player-total').textContent).toBe('25');
  });

  it('full screen: the tray’s button is Score while a box is chosen, Roll again once it is not (D-049)', async () => {
    play(repeat(13));
    const trayButton = () => document.querySelector('.tray .roll') as HTMLButtonElement;
    await fireEvent.click(rollButton());
    await fireEvent.click(row('Full House'));
    expect(trayButton().textContent).toContain('Score 25 in Full House');
    await fireEvent.click(row('Full House')); // tapped again: unchosen
    expect(trayButton().textContent?.trim()).toBe('Roll · 2 left');
    await fireEvent.click(row('Chance'));
    await fireEvent.click(screen.getAllByRole('button', { name: /^Die/ })[0] as HTMLElement); // a die held: unchosen
    expect(trayButton().textContent?.trim()).toBe('Roll · 2 left');
    await fireEvent.click(row('Full House'));
    await fireEvent.click(trayButton());
    expect(heading()).toBe('Turn 2 / 13');
    expect(row('Full House').textContent).toMatch(/25$/);
  });

  it('a Joker Yacht shows its bonus as a row and counts it in the grand total (§4.3–4.4, D-025)', async () => {
    // Yacht 50, then five sixes again with Sixes empty: Sixes 30, Yacht bonus +100 → 180.
    play([[dice('66666')], [dice('66666')], ...repeat(11)]);
    await fireEvent.click(rollButton());
    await fireEvent.click(row('Yacht'));
    await fireEvent.click(confirm(/^Score 50 in Yacht/));
    await fireEvent.click(rollButton());
    await fireEvent.click(row('Sixes'));
    expect(confirm(/^Score 30 in Sixes/).textContent).toContain('grand total becomes 180');
    await fireEvent.click(confirm(/^Score 30 in Sixes/));

    expect(within(card()).getByText('Yacht bonus').parentElement?.textContent).toContain('+100');
    expect(screen.getByTestId('grand-total').textContent).toBe('180');
    expect(screen.getByTestId('player-total').textContent).toBe('180');
  });

  it('in Color the dice say their colour and the card has the color boxes (P-2, §5)', async () => {
    play([[dice('12345', 'rrrgg')]], 'color');
    expect(heading()).toBe('Turn 1 / 17');
    await fireEvent.click(rollButton());
    expect(screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-label'))).toEqual([
      'Die 1, red', 'Die 2, red', 'Die 3, red', 'Die 4, green', 'Die 5, green',
    ]);
    expect(row('Color Full House').textContent).toContain('+15');
    expect(row('Red Flush').textContent).toMatch(/0$/);
  });

  it('on a phone the panes switch: "Score…" to the card, back to the dice (P-1)', async () => {
    const { pane } = play(repeat(13));
    expect(pane()).toBe('dice');
    await fireEvent.click(rollButton());
    await fireEvent.click(button('Score…'));
    expect(pane()).toBe('card');
    await fireEvent.click(button('Back to dice'));
    expect(pane()).toBe('dice');
  });

  it('a best option from "You can score" chooses its box on the card', async () => {
    const { pane } = play(repeat(13));
    await fireEvent.click(rollButton());
    const hints = screen.getByText('You can score').parentElement;
    if (!hints) throw new Error('no hints');
    await fireEvent.click(within(hints).getByRole('button', { name: /Full House/ }));

    expect(pane()).toBe('card');
    expect(row('Full House').getAttribute('aria-pressed')).toBe('true');
  });

  it('plays to the end: the final total, the whole card, then again from turn 1 (D-025)', async () => {
    const { pane } = play(repeat(13));
    for (let turn = 1; turn <= 13; turn += 1) {
      await fireEvent.click(rollButton());
      const open = screen.getAllByRole('button').find((b) => /^(Aces|Twos|Threes|Fours|Fives|Sixes|Three|Four|Full|Small|Large|Yacht|Chance)/.test(b.textContent?.trim() ?? '') && !(b as HTMLButtonElement).disabled);
      if (!open) throw new Error(`no open box on turn ${turn}`);
      await fireEvent.click(open);
      await fireEvent.click(confirm(/^Score \d+ in/));
    }

    expect(heading()).toBe('Match over');
    expect(pane()).toBe('end');
    // In card order with 33355: Threes 9, Fives 10, Three of a Kind 19, Full House 25, Chance 19.
    expect(screen.getByTestId('final-total').textContent).toBe('82');
    expect(screen.getByTestId('grand-total').textContent).toBe('82');
    expect(screen.queryByRole('button', { name: /^Roll/ })).toBeNull();

    await fireEvent.click(button(/^Play again/));
    expect(heading()).toBe('Turn 1 / 13');
    expect(screen.getByTestId('grand-total').textContent).toBe('0');
  });
});

describe('the match screen — by keyboard (D-026)', () => {
  it('plays a turn without the mouse: roll, hold, roll, down to the card, write', async () => {
    const { pane } = play([[dice('33312'), dice('33355')], ...repeat(12)]);

    await key('Enter'); //         roll: 33312
    await key(' '); //             hold die 1 (a 3)
    await key('ArrowRight');
    await key(' '); //             hold die 2
    await key('ArrowRight');
    await key(' '); //             hold die 3
    const held = screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-pressed'));
    expect(held).toEqual(['true', 'true', 'true', 'false', 'false']);
    await key(' '); //             release die 3 again — Space is a switch
    expect(screen.getAllByRole('button', { name: /^Die/ })[2]?.getAttribute('aria-pressed')).toBe('false');
    await key(' '); //             and hold it
    await key('Enter'); //         roll again: 33355

    await key('ArrowDown');
    expect(pane()).toBe('card');
    expect(row('Aces').getAttribute('aria-pressed')).toBe('true');
    for (let i = 0; i < 8; i += 1) await key('ArrowDown'); // Aces → … → Full House, ninth box
    expect(row('Full House').getAttribute('aria-pressed')).toBe('true');
    await key('Enter');

    expect(heading()).toBe('Turn 2 / 13');
    expect(row('Full House').textContent).toMatch(/25$/);
    expect(pane()).toBe('dice');
  });

  it('the chosen box is scrolled into sight as ↓ moves through the card', async () => {
    play(repeat(13));
    await key('Enter');
    await key('ArrowDown');
    for (let i = 0; i < 8; i += 1) await key('ArrowDown');
    expect(scrolled.mock.contexts.at(-1)).toBe(row('Full House'));
  });

  it('↑ from the first box, or Esc, goes back to the dice without writing', async () => {
    const { pane } = play(repeat(13));
    await key('Enter');
    await key('ArrowDown');
    await key('ArrowUp');
    expect(pane()).toBe('dice');
    await key('ArrowDown');
    await key('Escape');
    expect(pane()).toBe('dice');
    expect(heading()).toBe('Turn 1 / 13');
  });

  it('takes the keys for itself: Space and Enter never also click the focused button', async () => {
    play(repeat(13));
    expect(await fireEvent.keyDown(window, { key: ' ' })).toBe(false); // default prevented
    expect(await fireEvent.keyDown(window, { key: 'Enter' })).toBe(false);
    expect(await fireEvent.keyDown(window, { key: 'a' })).toBe(true);
    expect(await fireEvent.keyDown(window, { key: 'Tab' })).toBe(true); // Tab stays the browser's
    expect(await fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true })).toBe(true);
  });
});

describe('the match screen — what is not allowed does nothing (layer 3)', () => {
  it('before the first roll: hold and the card change nothing and throw nothing', async () => {
    const { pane } = play(repeat(13));
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']) await key(k);
    expect(pane()).toBe('dice');
    expect(screen.queryByRole('button', { name: /^Die/ })).toBeNull();
    expect((row('Chance') as HTMLButtonElement).disabled).toBe(true);
    expect((button(/^Pick a box/) as HTMLButtonElement).disabled).toBe(true);
  });

  it('after the third roll the dice are locked, Enter neither rolls nor enters the card', async () => {
    const { pane } = play(repeat(13));
    for (let i = 0; i < 3; i += 1) await key('Enter');
    await key('Enter');
    expect(pane()).toBe('dice');
    expect(rollButton().querySelector('.phone-only')?.textContent).toBe('No rolls left');
    expect(rollButton().querySelector('.desk-only')?.textContent).toBe('Pick a box to score'); // full screen (D-049)
    expect((rollButton() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByRole('button', { name: /^Die/ }).every((d) => (d as HTMLButtonElement).disabled)).toBe(true);
    await key(' ');
    expect(screen.getAllByRole('button', { name: /^Die/ }).every((d) => d.getAttribute('aria-pressed') === 'false')).toBe(true);
  });

  it('a second Yacht may go in any empty box, at full value — the free Joker (§4.4, D-053)', async () => {
    // Turn 1 writes a Yacht; turn 2 rolls five fours again: every box open, Sixes worth 30.
    play([[dice('44444')], [dice('44444')], ...repeat(11)]);
    await fireEvent.click(rollButton());
    await fireEvent.click(row('Yacht'));
    await fireEvent.click(confirm(/^Score 50 in Yacht/));
    await fireEvent.click(rollButton());

    for (const name of ['Chance', 'Fours', 'Sixes', 'Large Straight']) expect((row(name) as HTMLButtonElement).disabled).toBe(false);
    expect(row('Sixes').textContent).toContain('+30');
    expect(row('Large Straight').textContent).toContain('+40');
    await fireEvent.click(row('Sixes'));
    await fireEvent.click(confirm(/^Score 30 in Sixes/));
    expect(row('Sixes').textContent).toMatch(/30$/);
  });

  it('after the end only Enter, "Play again" and Esc act', async () => {
    play(repeat(1).concat(repeat(12)));
    for (let turn = 1; turn <= 13; turn += 1) {
      await key('Enter');
      await key('ArrowDown');
      await key('Enter');
    }
    expect(heading()).toBe('Match over');
    for (const k of [' ', 'ArrowUp', 'ArrowDown']) await key(k);
    expect(heading()).toBe('Match over');
    await key('Enter');
    expect(heading()).toBe('Turn 1 / 13');
  });
});
