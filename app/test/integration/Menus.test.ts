// Step 015: the menus wired to the session (layer 2) and what they must not do (layer 3) — from the
// main menu to a match and back (D-041, P-4). The sessions are the tests' own: the page deciding,
// beats at once, a scripted mode where a test plays a match to its end.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import type { Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

/** App on the main menu; every match it starts is recorded with its session. */
function open(script?: Script) {
  const played: { setup: Setup; session: MatchSession }[] = [];
  const play = (setup: Setup): MatchSession => {
    const opponent = setup.mode === 'battle' ? setup.opponent : null;
    const s = session({ rules: setup.rules, opponent, ...(script ? { mode: scriptedMode(script) } : {}) });
    played.push({ setup, session: s });
    return s;
  };
  render(App, { props: { start: MENU, play } });
  return played;
}

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const radio = (name: RegExp | string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const repeat = (n: number): Script => Array.from({ length: n }, () => [dice('33355'), dice('33355'), dice('33355')]);

describe('the main menu (D-041)', () => {
  it('opens with New game; every other item shown, disabled, "soon"; no Quit', () => {
    open();
    expect(heading()).toBe('Yacht Dice Game');
    expect((button('New game') as HTMLButtonElement).disabled).toBe(false);
    for (const item of ['Continue game', 'High scores', 'Opponents', 'Rules', 'Settings']) {
      expect((button(`${item} — soon`) as HTMLButtonElement).disabled).toBe(true);
    }
    expect(screen.queryByRole('button', { name: /Quit/ })).toBeNull();
  });

  it('shows the seven with their tiers in both rule sets (GAME-DESIGN §9)', () => {
    open();
    expect(screen.getByText('Classic: basic · Color: strong')).toBeTruthy(); // Iris
    expect(screen.getByText('Classic: strong · Color: basic')).toBeTruthy(); // Old Frank
    expect(screen.getByText('Classic: top · Color: top')).toBeTruthy(); // the Magister
  });

  it('a disabled item does nothing', async () => {
    open();
    await fireEvent.click(button('Settings — soon'));
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('an opponent opens the new game as a Battle against them', async () => {
    open();
    await fireEvent.click(button('Margo'));
    expect(heading()).toBe('New game');
    expect(radio('Battle').checked).toBe(true);
    expect(radio(/Margo/).checked).toBe(true);
  });
});

describe('the new game (P-4)', () => {
  it('opens on a Battle in Classic against Timmy; Duplicate can be chosen (016)', async () => {
    open();
    await fireEvent.click(button('New game'));
    expect(radio('Battle').checked).toBe(true);
    expect(radio('Classic').checked).toBe(true);
    expect(radio(/Timmy/).checked).toBe(true);
    expect(radio('Duplicate').disabled).toBe(false);
  });

  it('Battle, Color, Iris → Start plays that Battle, the person first', async () => {
    const played = open();
    await fireEvent.click(button('New game'));
    await fireEvent.click(radio('Color'));
    await fireEvent.click(radio(/Iris/));
    expect(screen.getByText('Battle · Color · vs Iris')).toBeTruthy();
    await fireEvent.click(screen.getAllByRole('button', { name: /^Start/ })[0] as HTMLElement);

    expect(played.map((p) => p.setup)).toEqual([{ mode: 'battle', rules: 'color', opponent: 'iris', players: 'solo', names: ['', ''] }]);
    expect(heading()).toBe('Turn 1 / 17');
    expect(screen.getByText('Battle · Color')).toBeTruthy();
  });

  it('Free game → Start plays a solo match, solo chosen by default', async () => {
    const played = open();
    await fireEvent.click(button('New game'));
    await fireEvent.click(radio('Free game'));
    expect(radio('Solo').checked).toBe(true);
    await fireEvent.click(button('Start →'));

    expect(played.map((p) => p.setup.mode)).toEqual(['freeGame']);
    expect(heading()).toBe('Turn 1 / 13');
    expect(screen.getByText('Free game · Classic')).toBeTruthy();
  });

  it('a phone’s Next goes to the opponent; Back returns, and Back again goes to the menu', async () => {
    open();
    await fireEvent.click(button('New game'));
    const shows = () => document.querySelector('main')?.getAttribute('data-shows');
    expect(shows()).toBe('choose');
    await fireEvent.click(button('Choose opponent →'));
    expect(shows()).toBe('who');
    expect(heading()).toBe('Opponent');
    await fireEvent.click(button('Back'));
    expect(shows()).toBe('choose');
    await fireEvent.click(button('Back'));
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('a phone shows Duplicate in two steps, as Battle, its Start its own; Free game in one (review #3)', async () => {
    open();
    await fireEvent.click(button('New game'));
    const shows = () => document.querySelector('main')?.getAttribute('data-shows');
    await fireEvent.click(radio('Duplicate'));
    expect(shows()).toBe('choose');
    await fireEvent.click(button('Choose opponent →'));
    expect(shows()).toBe('who');
    expect(button('Start duplicate →')).toBeTruthy();
    await fireEvent.click(button('Back'));
    await fireEvent.click(radio('Free game'));
    expect(shows()).toBe('both');
  });

  it('the window keys are the browser’s on the menus: not prevented, nothing happens (layer 3)', async () => {
    open();
    for (const k of [' ', 'Enter', 'Escape', 'ArrowDown']) expect(await key(k)).toBe(true);
    expect(heading()).toBe('Yacht Dice Game');
    await fireEvent.click(button('New game'));
    for (const k of [' ', 'Enter', 'Escape', 'ArrowDown']) expect(await key(k)).toBe(true);
    expect(heading()).toBe('New game');
  });
});

async function startSolo(script?: Script) {
  const played = open(script);
  await fireEvent.click(button('New game'));
  await fireEvent.click(radio('Free game'));
  await fireEvent.click(button('Start →'));
  return played;
}

describe('leaving a match (D-041)', () => {
  it('Menu asks first; Stay keeps the match as it was', async () => {
    await startSolo(repeat(13));
    await key('Enter'); // roll
    const dieLabels = () => screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-label'));
    const before = dieLabels();

    await fireEvent.click(button('Menu'));
    expect(dialog().open).toBe(true);
    expect(within(dialog()).getByRole('heading').textContent).toBe('Leave the match?');

    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Stay' }));
    expect(dialog().open).toBe(false);
    expect(heading()).toBe('Turn 1 / 13');
    expect(dieLabels()).toEqual(before);
  });

  it('Leave closes the match’s session and shows the menu', async () => {
    const played = await startSolo();
    const close = vi.spyOn(played[0]?.session as MatchSession, 'close');
    await fireEvent.click(button('Menu'));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Leave' }));

    expect(close).toHaveBeenCalledOnce();
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('Esc in the dice asks too; with the question open the match’s keys do nothing (layer 3)', async () => {
    await startSolo(repeat(13));
    await key('Escape');
    expect(dialog().open).toBe(true);
    expect(await key('Enter')).toBe(true); // not taken: the dialog's own
    expect(screen.queryByRole('button', { name: /^Die/ })).toBeNull(); // no roll happened
  });

  it('a new match after leaving gets a new session', async () => {
    const played = await startSolo();
    await fireEvent.click(button('Menu'));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Leave' }));
    await fireEvent.click(button('New game'));
    await fireEvent.click(screen.getAllByRole('button', { name: /^Start/ })[0] as HTMLElement);

    expect(played).toHaveLength(2);
    expect(played[1]?.session).not.toBe(played[0]?.session);
    expect(heading()).toBe('Turn 1 / 13');
  });

  it('at the end Esc goes straight back too, without asking', async () => {
    await startSolo(repeat(13));
    for (let turn = 1; turn <= 13; turn += 1) {
      await key('Enter');
      await key('ArrowDown');
      await key('Enter');
    }
    expect(heading()).toBe('Match over');
    await key('Escape');
    expect(dialog()?.open ?? false).toBe(false);
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('at the end Menu goes straight back, without asking', async () => {
    await startSolo(repeat(13));
    for (let turn = 1; turn <= 13; turn += 1) {
      await key('Enter');
      await key('ArrowDown');
      await key('Enter');
    }
    expect(heading()).toBe('Match over');
    const menus = screen.getAllByRole('button', { name: 'Menu' });
    expect(menus).toHaveLength(2); // the header's and the end's
    await fireEvent.click(menus[1] as HTMLElement);
    expect(heading()).toBe('Yacht Dice Game');
  });
});
