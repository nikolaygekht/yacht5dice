// The Rules screen (D-052, D-053): from the menu on Classic — a turn, every box of the card with the
// card's own hint and an example on dice scored by the engine, the bonuses, the free Joker, the ways
// to play; Color adds its dice's colors, its boxes, the Color Yacht bonus; every number the config's
// (layer 2).
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { classicRules, colorRules } from '@yacht/engine';
import App from '../../src/App.svelte';
import { MENU } from '../../src/navigation';
import { session } from '../support/sessions';

const open = () => render(App, { props: { start: MENU, play: () => session({ rules: 'classic' }) } });
const button = (name: RegExp | string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent?.trim();
const boxes = () => [...document.querySelectorAll('[data-box]')].map((b) => b.getAttribute('data-box'));
const row = (box: string) => document.querySelector(`[data-box="${box}"]`) as HTMLElement;

describe('the Rules screen (D-052)', () => {
  it('opens from the menu on Classic: 13 boxes, each with its hint, five dice and the engine’s score', async () => {
    open();
    await fireEvent.click(button('Rules'));
    expect(heading()).toBe('Rules');
    expect(screen.getByRole('radio', { name: 'Classic' }).getAttribute('aria-checked')).toBe('true');
    expect(boxes()).toEqual(classicRules.boxes);
    expect(row('fullHouse').textContent).toContain('3 + 2 · 25');
    expect(row('fullHouse').textContent).toContain('= 25');
    expect(within(row('fullHouse')).getByRole('img').getAttribute('aria-label')).toBe('Example: 3, 3, 3, 6, 6');
    expect(row('aces').textContent).toContain('= 3');
    expect(screen.getByText(/Each box is filled once: 13 turns/)).toBeTruthy();
    expect(screen.queryByText('Color Yacht bonus')).toBeNull();
  });

  it('the bonuses and the free Joker, their numbers the config’s', async () => {
    open();
    await fireEvent.click(button('Rules'));
    expect(screen.getByText('+35 when the upper boxes reach 63.')).toBeTruthy();
    expect(screen.getByText('+100 for every further Yacht while Yacht holds 50.')).toBeTruthy();
    const joker = [...document.querySelectorAll('.chips li')].map((li) => li.textContent?.replace(/\s+/g, ' ').trim());
    expect(joker).toEqual(['Sixes 30', 'Aces 5', 'Full House 25', 'Large Straight 40', 'Chance 20']);
    expect(screen.getByText(/not written in a box: it goes on the card’s own Yacht bonus row/)).toBeTruthy();
  });

  it('Color: 17 boxes, the dice colored, the Color Yacht bonus, the Joker in a Flush', async () => {
    open();
    await fireEvent.click(button('Rules'));
    await fireEvent.click(screen.getByRole('radio', { name: 'Color' }));
    expect(boxes()).toEqual(colorRules.boxes);
    expect(within(row('redFlush')).getByRole('img').getAttribute('aria-label')).toBe('Example: 2 red, 5 red, 1 red, 6 red, 3 red');
    expect(row('redFlush').textContent).toContain('= 35');
    expect(screen.getByText(/Each box is filled once: 17 turns/)).toBeTruthy();
    expect(screen.getByText('Color Yacht bonus')).toBeTruthy();
    expect([...document.querySelectorAll('.chips li')].map((li) => li.textContent?.replace(/\s+/g, ' ').trim())).toContain('a Flush 35');
    await fireEvent.click(screen.getAllByRole('button', { name: 'Menu' })[0] as HTMLElement);
    expect(heading()).toBe('Yacht Dice Game');
  });
});
