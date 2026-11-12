import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import App from '../../src/App.svelte';

describe('App', () => {
  it('shows the game name as the page heading', () => {
    render(App);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Yacht Dice Game');
  });
});
