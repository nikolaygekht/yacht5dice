import { describe, expect, it } from 'vitest';
import { installOffer, isSafariOnAppleMobile } from '../../../src/pwa/offers';

// User agents as the browsers send them (2026); the iPad's says "Macintosh" (iPadOS 13 and later).
const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  ipadSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  windowsChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

describe('installOffer — what the main menu offers (D-045)', () => {
  it('the browser’s own prompt, where it holds one', () => {
    expect(installOffer({ canPrompt: true, installed: false, appleMobile: false })).toBe('prompt');
  });

  it('the steps, on an iPhone’s or iPad’s Safari, which has no prompt', () => {
    expect(installOffer({ canPrompt: false, installed: false, appleMobile: true })).toBe('steps');
  });

  it('nothing once installed — opened from the home screen, or just installed', () => {
    expect(installOffer({ canPrompt: true, installed: true, appleMobile: false })).toBeNull();
    expect(installOffer({ canPrompt: false, installed: true, appleMobile: true })).toBeNull();
  });

  it('nothing where neither works (Firefox, Safari on a Mac)', () => {
    expect(installOffer({ canPrompt: false, installed: false, appleMobile: false })).toBeNull();
  });
});

describe('isSafariOnAppleMobile — where the iPhone’s steps apply', () => {
  it('an iPhone’s Safari; an iPad’s, which says "Macintosh" but has touch points', () => {
    expect(isSafariOnAppleMobile(UA.iphoneSafari, 5)).toBe(true);
    expect(isSafariOnAppleMobile(UA.ipadSafari, 5)).toBe(true);
  });

  it('not a Mac (no touch points), not Chrome on an iPhone (the steps show Safari’s toolbar), not Windows', () => {
    expect(isSafariOnAppleMobile(UA.macSafari, 0)).toBe(false);
    expect(isSafariOnAppleMobile(UA.iphoneChrome, 5)).toBe(false);
    expect(isSafariOnAppleMobile(UA.windowsChrome, 10)).toBe(false);
  });
});
