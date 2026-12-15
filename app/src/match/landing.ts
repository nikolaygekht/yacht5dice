// Entity (rule): the match as shown while the dice are in the air (D-059) — the result is the
// engine's already, but not shown before the dice land: nothing rolls, no die is held, every open
// box shows closed (no "+N"), no best boxes. Written boxes, totals and the dice themselves stay.
import type { BoxView, MatchView } from './matchView';

export function withheld(view: MatchView): MatchView {
  const closed = (b: BoxView): BoxView => (b.state.kind === 'open' ? { ...b, state: { kind: 'closed' } } : b);
  return {
    ...view,
    canRoll: false,
    dice: view.dice?.map((d) => ({ ...d, canHold: false })) ?? null,
    sections: view.sections.map((s) => ({ ...s, boxes: s.boxes.map(closed) })),
    best: [],
  };
}
