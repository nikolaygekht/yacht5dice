// Entity (rule): what the player has selected — the dice or the card in focus, which die, which box
// — and the command a key or a tap asks for (D-026, P-3, D-025). The keyboard and the pointer go
// through this one rule; a key or tap that is not allowed now does nothing. On a phone the focus
// is also the pane on screen (P-1). While a bot's turn is shown, only skip acts (D-028) — and Esc,
// which asks for the menu from anywhere but the card, where it goes back to the dice (D-041). The
// chosen box tapped again is unchosen; a die held or released unchooses it — the player rolls on
// (D-049).
import { DIE_INDEXES, type BoxId, type DieIndex } from '@yacht/engine';
import type { BoxState, MatchView } from './matchView';

type OpenState = Extract<BoxState, { kind: 'open' }>;

export type Focus = 'dice' | 'card';

export interface Selection {
  readonly focus: Focus;
  readonly die: DieIndex;
  /** The box chosen to write; none until one is. */
  readonly box: BoxId | null;
}

export const START: Selection = { focus: 'dice', die: 0, box: null };

export type Key = 'Space' | 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter' | 'Escape';

export type Input =
  | { readonly kind: 'key'; readonly key: Key }
  | { readonly kind: 'tapDie'; readonly die: DieIndex }
  | { readonly kind: 'tapBox'; readonly box: BoxId }
  | { readonly kind: 'roll' }
  | { readonly kind: 'confirm' }
  | { readonly kind: 'showCard' }
  | { readonly kind: 'showDice' }
  | { readonly kind: 'again' }
  | { readonly kind: 'skip' };

export type Command =
  | { readonly kind: 'roll' }
  | { readonly kind: 'hold'; readonly die: DieIndex }
  | { readonly kind: 'release'; readonly die: DieIndex }
  | { readonly kind: 'write'; readonly box: BoxId }
  | { readonly kind: 'again' }
  /** To the end of the bot's turn being shown. */
  | { readonly kind: 'skip' };

export interface Step {
  readonly selection: Selection;
  readonly command: Command | null;
  /** Esc asked for the menu (D-041); the screen decides whether to ask first. */
  readonly menu?: true;
}

export function next(selection: Selection, view: MatchView, input: Input): Step {
  const stay: Step = { selection, command: null };
  const to = (changes: Partial<Selection>): Step => ({ selection: { ...selection, ...changes }, command: null });
  const run = (command: Command, after: Selection = selection): Step => ({ selection: after, command });

  const escape = input.kind === 'key' && input.key === 'Escape';
  if (escape && (view.bot || view.isOver || selection.focus === 'dice')) return { selection, command: null, menu: true };

  if (view.bot) {
    const skip = input.kind === 'skip' || (input.kind === 'key' && input.key === 'Enter');
    return skip ? run({ kind: 'skip' }) : stay;
  }

  if (view.isOver) {
    const again = input.kind === 'again' || (input.kind === 'key' && input.key === 'Enter');
    return again ? run({ kind: 'again' }, START) : stay;
  }

  const open = openBoxes(view);
  const die = view.dice?.[selection.die];
  const roll = (): Step => (view.canRoll ? run({ kind: 'roll' }, { ...selection, focus: 'dice', box: null }) : stay);
  const write = (): Step => (selection.box !== null && open.includes(selection.box) ? run({ kind: 'write', box: selection.box }, START) : stay);
  const moveBox = (by: 1 | -1): Step => {
    if (open.length === 0) return stay;
    const at = selection.box === null ? -1 : open.indexOf(selection.box);
    const index = at < 0 ? 0 : Math.min(open.length - 1, Math.max(0, at + by));
    return to({ box: open[index] ?? null });
  };

  switch (input.kind) {
    case 'roll':
      return roll();
    case 'confirm':
      return write();
    case 'showCard':
      return to({ focus: 'card' });
    case 'showDice':
      return to({ focus: 'dice', box: null });
    case 'again':
    case 'skip':
      return stay;
    case 'tapDie': {
      const tapped = view.dice?.[input.die];
      if (!tapped?.canHold) return stay;
      const after = { ...selection, focus: 'dice' as const, die: input.die, box: null };
      return run(tapped.held ? { kind: 'release', die: input.die } : { kind: 'hold', die: input.die }, after);
    }
    case 'tapBox':
      if (!open.includes(input.box)) return stay;
      return to({ focus: 'card', box: selection.box === input.box ? null : input.box });
    case 'key':
      break;
  }

  if (selection.focus === 'card') {
    switch (input.key) {
      case 'ArrowUp':
        // ↑ from the first box that can be written climbs back to the dice.
        return selection.box === null || open.indexOf(selection.box) <= 0 ? to({ focus: 'dice', box: null }) : moveBox(-1);
      case 'ArrowDown':
        return moveBox(1);
      case 'Enter':
        return write();
      case 'Escape':
        return to({ focus: 'dice', box: null });
      default:
        return stay;
    }
  }

  switch (input.key) {
    case 'Space':
      if (!die?.canHold) return stay;
      return run(die.held ? { kind: 'release', die: selection.die } : { kind: 'hold', die: selection.die });
    case 'Enter':
      return roll();
    case 'ArrowLeft':
      return view.dice ? to({ die: DIE_INDEXES[Math.max(0, selection.die - 1)] ?? selection.die }) : stay;
    case 'ArrowRight':
      return view.dice ? to({ die: DIE_INDEXES[Math.min(4, selection.die + 1)] ?? selection.die }) : stay;
    case 'ArrowDown':
      return view.dice && open.length > 0 ? to({ focus: 'card', box: open[0] ?? null }) : stay;
    default:
      return stay;
  }
}

/** The box chosen and still writable, with what writing it gives; none otherwise. */
export function chosenBox(view: MatchView, selection: Selection): ({ box: BoxId } & OpenState) | null {
  if (selection.box === null || view.isOver) return null;
  const found = view.sections.flatMap((s) => s.boxes).find((b) => b.box === selection.box);
  return found?.state.kind === 'open' ? { box: found.box, ...found.state } : null;
}

/** The boxes that can be written now, in card order. */
function openBoxes(view: MatchView): BoxId[] {
  return view.sections.flatMap((s) => s.boxes).filter((b) => b.state.kind === 'open').map((b) => b.box);
}
