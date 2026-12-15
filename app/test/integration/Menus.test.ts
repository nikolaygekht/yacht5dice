// Step 015: the menus wired to the session (layer 2) and what they must not do (layer 3) — from the
// main menu to a match and back (D-041, P-4). The sessions are the tests' own: the page deciding,
// beats at once, a scripted mode where a test plays a match to its end.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import type { MatchSession } from '../../src/match/MatchSession';
import { DEFAULT_SETUP, type Setup } from '../../src/menu/setup';
import { MENU } from '../../src/navigation';
import type { MatchStore } from '../../src/save/MatchStore';
import type { MatchRecord } from '../../src/save/record';
import { dice, scriptedMode, type Script } from '../support/scripted';
import { session } from '../support/sessions';

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});

/** A kept match's storage in memory (D-047). */
class MemoryStore implements MatchStore {
  kept: MatchRecord | null = null;
  load = () => Promise.resolve(this.kept);
  save = (r: MatchRecord) => ((this.kept = r), Promise.resolve());
  clear = () => ((this.kept = null), Promise.resolve());
}

/** App on the main menu; every match it starts is recorded with its session. */
function open(script?: Script, store: MatchStore = new MemoryStore(), kept: MatchRecord | null = null, dropped = false) {
  const played: { setup: Setup; session: MatchSession }[] = [];
  const play = (setup: Setup, from?: MatchRecord): MatchSession => {
    const opponent = setup.mode === 'battle' ? setup.opponent : null;
    const s = session({ rules: setup.rules, opponent, ...(script ? { mode: scriptedMode(script) } : {}), ...(from ? { seed: from.seed, acts: from.acts } : {}) });
    played.push({ setup, session: s });
    return s;
  };
  render(App, { props: { start: MENU, play, store, kept, dropped } });
  return played;
}

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const radio = (name: RegExp | string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const repeat = (n: number): Script => Array.from({ length: n }, () => [dice('33355'), dice('33355'), dice('33355')]);

describe('the main menu (D-041)', () => {
  it('opens with New game and every item enabled — nothing "soon" any more (D-048, D-050–D-052); no Quit', () => {
    open();
    expect(heading()).toBe('Yacht Dice Game');
    for (const item of ['New game', 'High scores', 'Opponents', 'Rules', 'Settings']) expect((button(item) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText('soon')).toBeNull();
    expect((button('Continue game') as HTMLButtonElement).disabled).toBe(true); // nothing kept (D-047)
    expect(screen.queryByRole('button', { name: /Quit/ })).toBeNull();
  });

  it('shows the seven with their tiers in both rule sets, a line each (GAME-DESIGN §9, D-049)', () => {
    open();
    const tiers = (name: string) => [...button(name).querySelectorAll('.tiers > span')].map((s) => s.textContent);
    expect(tiers('Iris')).toEqual(['Classic: basic', 'Color: strong']);
    expect(tiers('Old Frank')).toEqual(['Classic: strong', 'Color: basic']);
    expect(tiers('The Magister')).toEqual(['Classic: top', 'Color: top']);
  });


  it('an opponent opens the new game as a Battle against them', async () => {
    open();
    await fireEvent.click(button('Margo'));
    expect(heading()).toBe('New game');
    expect(radio('Battle').checked).toBe(true);
    expect(radio(/Margo/).checked).toBe(true);
  });

  it('says it is open source and who supports it, each a link to a new tab — the game never navigated away (D-061)', () => {
    open();
    const link = (name: string) => screen.getByRole('link', { name }) as HTMLAnchorElement;
    expect(link('Open source on GitHub').href).toBe('https://github.com/nikolaygekht/yacht5dice');
    expect(link('Supported by Robust Agile').href).toBe('https://robustagile.com/');
    for (const name of ['Open source on GitHub', 'Supported by Robust Agile']) {
      expect(link(name).target).toBe('_blank');
      expect(link(name).rel).toBe('noopener');
    }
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

describe('leaving a match, kept (D-047)', () => {
  const dieLabels = () => screen.getAllByRole('button', { name: /^Die/ }).map((d) => d.getAttribute('aria-label'));

  it('Menu goes straight to the menu; Continue opens the match as it was', async () => {
    await startSolo(repeat(13));
    await key('Enter'); // roll
    const before = dieLabels();
    await fireEvent.click(button('Menu'));
    expect(heading()).toBe('Yacht Dice Game');
    expect(document.querySelector('dialog[open]')).toBeNull(); // no question

    await fireEvent.click(button('Continue game'));
    expect(heading()).toBe('Turn 1 / 13');
    expect(dieLabels()).toEqual(before);
  });

  it('Menu closes the match’s session', async () => {
    const played = await startSolo();
    const close = vi.spyOn(played[0]?.session as MatchSession, 'close');
    await fireEvent.click(button('Menu'));
    expect(close).toHaveBeenCalledOnce();
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('Esc in the dice goes straight to the menu too', async () => {
    await startSolo(repeat(13));
    await key('Escape');
    expect(heading()).toBe('Yacht Dice Game');
  });

  it('a new game while one is kept: Start asks; Cancel keeps it, Start replaces it with a new session', async () => {
    const store = new MemoryStore();
    const played = open(repeat(13), store);
    await fireEvent.click(button('New game'));
    await fireEvent.click(radio('Free game'));
    await fireEvent.click(button('Start →'));
    await key('Enter'); // a roll: the match is kept
    await fireEvent.click(button('Menu'));
    expect(store.kept?.acts).toHaveLength(1);

    await fireEvent.click(button('New game'));
    await fireEvent.click(radio('Free game'));
    await fireEvent.click(button('Start →'));
    expect(dialog().open).toBe(true);
    expect(screen.getByText('Your match in progress — Free game, turn 1 of 13 — will be lost.')).toBeTruthy();
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(dialog().open).toBe(false);
    expect(heading()).toBe('New game');
    expect(store.kept?.acts).toHaveLength(1);

    await fireEvent.click(button('Start →'));
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Start' }));
    expect(heading()).toBe('Turn 1 / 13');
    expect(played).toHaveLength(2);
    expect(played[1]?.session).not.toBe(played[0]?.session);
    expect(store.kept).toBeNull(); // the new match has no action yet
  });

  it('a kept match from an earlier visit: Continue opens it; one that no longer plays is dropped and said', async () => {
    const kept: MatchRecord = { format: 1, setup: { ...DEFAULT_SETUP, mode: 'freeGame', players: 'solo' }, seed: 5, acts: [{ kind: 'roll', keep: 0 }, { kind: 'write', box: 'chance' }] };
    open(repeat(13), new MemoryStore(), kept);
    await fireEvent.click(button('Continue game'));
    expect(heading()).toBe('Turn 2 / 13');
  });

  it('a kept match that does not play: back on the menu, Continue disabled, the line said (layer 3)', async () => {
    const store = new MemoryStore();
    const broken: MatchRecord = { format: 1, setup: { ...DEFAULT_SETUP, mode: 'freeGame', players: 'solo' }, seed: 5, acts: [{ kind: 'write', box: 'chance' }] };
    store.kept = broken;
    open(repeat(13), store, broken);
    await fireEvent.click(button('Continue game'));
    expect(heading()).toBe('Yacht Dice Game');
    expect((button('Continue game') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/could not be restored/)).toBeTruthy();
    await Promise.resolve();
    expect(store.kept).toBeNull();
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
