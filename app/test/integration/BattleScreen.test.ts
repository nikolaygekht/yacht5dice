// The Battle on the match screen (step 012): the bot's turn in the tray a beat at a time with its
// move and aim (D-028, D-035), skipped by Enter or the button; the opponent's panel and column; the
// Battle end; and, at layer 3, that nothing but skip acts while the bot's turn is shown.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import { matchProps } from '../support/app';
import type { Pace } from '../../src/match/Pace';
import { ManualPace, instantPace, settle } from '../support/paces';
import { dice, scriptedBattle, type Script } from '../support/scripted';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const each = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces), dice(faces), dice(faces)]);

/** A Classic Battle against Margo: the person rolls `person` every time, the bot `bot`. */
function play({ person = '12346', bot = '66666', pace = instantPace as Pace, debug = false } = {}) {
  const s = session({ rules: 'classic', opponent: 'margo', pace, debug, mode: scriptedBattle(each(person), each(bot)) });
  const view = render(App, { props: matchProps(s) });
  const pane = () => view.container.querySelector('main')?.getAttribute('data-pane');
  return { s, pane };
}

const button = (name: RegExp | string) => screen.getByRole('button', { name });
/** The confirm: the tray's one button on full screen and the phone's under its card both write it (D-049); the first. */
const confirm = (name: RegExp) => screen.getAllByRole('button', { name })[0] as HTMLElement;
const card = () => screen.getByRole('group', { name: 'Scorecard' });
const row = (box: string) => within(card()).getByRole('button', { name: new RegExp(`^${box}`) });
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

/** The person rolls and writes `box` by pointer. */
async function personWrites(box: string): Promise<void> {
  await fireEvent.click(button(/^Roll/));
  await fireEvent.click(row(box));
  await fireEvent.click(confirm(/^Score \d+ in/));
}

describe('the Battle screen', () => {
  it('names the mode, both players, and gives the opponent a portrait and a column', () => {
    play();
    expect(screen.getByText('Battle · Classic')).toBeTruthy();
    expect(screen.getAllByRole('img', { name: 'Portrait: Margo' }).length).toBeGreaterThan(0);
    expect(within(card()).getAllByText('Margo').length).toBeGreaterThan(0);
    expect(screen.getByText('your turn')).toBeTruthy();
  });

  it('after the person writes, the bot’s turn plays in the tray a beat at a time, then hands back', async () => {
    const pace = new ManualPace();
    play({ pace });
    await personWrites('Small Straight');
    await settle();

    expect(screen.getByText('Margo picks up the dice…')).toBeTruthy();
    expect(screen.getByText('playing')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Roll/ })).toBeNull();

    pace.beat();
    await settle();
    expect(screen.getByText('Margo · roll 1 of 3')).toBeTruthy();
    expect(screen.getByText('Margo looks at the dice…')).toBeTruthy();

    pace.beat(); // the first roll held a second beat (D-049)
    await settle();
    expect(screen.getByText('Margo · roll 1 of 3')).toBeTruthy();
    expect(screen.queryAllByText('Scores 50 in Yacht')).toHaveLength(0);

    pace.beat();
    await settle();
    // 66666 with Yacht open: Yacht 50 (§4.1)
    expect(screen.getAllByText('Scores 50 in Yacht').length).toBeGreaterThan(0);
    expect(row('Yacht').textContent).toContain('50');

    pace.beat();
    await settle();
    expect(heading()).toBe('Turn 2 / 13');
    expect(screen.getByText('Margo · last turn: 50 in Yacht')).toBeTruthy();
    expect(button(/^Roll/)).toBeTruthy();
  });

  it('Enter skips to the end of the bot’s turn; so does the skip button', async () => {
    const pace = new ManualPace();
    const { s } = play({ pace });
    await personWrites('Small Straight');
    await settle();
    key('Enter');
    await s.idle();
    await settle();
    expect(heading()).toBe('Turn 2 / 13');

    await personWrites('Chance');
    await settle();
    await fireEvent.click(button(/^Skip to the end of Margo’s turn/));
    await s.idle();
    await settle();
    expect(heading()).toBe('Turn 3 / 13');
  });

  it('on a phone the bot’s turn plays on the dice pane, even when the person wrote from the card', async () => {
    const pace = new ManualPace();
    const { pane } = play({ pace });
    await fireEvent.click(button(/^Roll/));
    await fireEvent.click(button('Score…'));
    expect(pane()).toBe('card');
    await fireEvent.click(row('Small Straight'));
    await fireEvent.click(confirm(/^Score \d+ in/));
    await settle();
    expect(pane()).toBe('dice');
  });

  it.each([false, true])('debugging %s: the bot’s options shown only then (D-033, D-035)', async (debug) => {
    const pace = new ManualPace();
    play({ pace, debug });
    await personWrites('Small Straight');
    await settle();
    for (let beat = 0; beat < 3; beat += 1) {
      pace.beat(); // the first roll, its second beat (D-049), the write
      await settle();
    }
    expect(screen.getAllByText('Scores 50 in Yacht').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('Debug · weighed').length > 0).toBe(debug);
  });

  it('ends with who won, both totals and by how much (UI.md §2)', async () => {
    const { s } = play();
    for (let turn = 1; turn <= 13; turn += 1) {
      await fireEvent.click(button(/^Roll/));
      const open = within(card()).getAllByRole('button').find((b) => !(b as HTMLButtonElement).disabled && /^[A-Z]/.test(b.textContent?.trim() ?? ''));
      if (!open) throw new Error(`no open box on turn ${turn}`);
      await fireEvent.click(open);
      await fireEvent.click(confirm(/^Score \d+ in/));
      await s.idle();
      await settle();
    }
    expect(heading()).toBe('Match over');
    const [you, margo] = s.view.seats.map((x) => x.totals.grand);
    const verdict = (you ?? 0) > (margo ?? 0) ? 'You win' : (you ?? 0) < (margo ?? 0) ? 'Margo wins' : 'A draw';
    expect(screen.getAllByText(verdict).length).toBeGreaterThan(0);
    expect(screen.getByTestId('final-total').textContent).toBe(String(you));
    expect(screen.getByTestId('opponent-final-total').textContent).toBe(String(margo));
  });
});

describe('the Battle screen — while the bot’s turn is shown nothing else acts (layer 3)', () => {
  it('keys other than Enter and Esc change nothing and throw nothing — with the bot’s dice on the table', async () => {
    const pace = new ManualPace();
    play({ pace });
    await personWrites('Small Straight');
    await settle();
    pace.beat(); // the bot's first roll: its dice are the ones a leaked hold would land on
    await settle();
    expect(screen.getByText('Margo looks at the dice…')).toBeTruthy();
    const before = document.body.innerHTML;
    for (const k of [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) key(k);
    await settle();
    expect(document.body.innerHTML).toBe(before);
  });

  it('the person’s rows cannot be chosen', async () => {
    const pace = new ManualPace();
    play({ pace });
    await personWrites('Small Straight');
    await settle();
    expect((row('Chance') as HTMLButtonElement).disabled).toBe(true);
  });
});
