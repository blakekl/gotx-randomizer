import { describe, expect, it } from 'vitest';
import html from '../../../index.html?raw';

describe('site branding metadata', () => {
  it('uses locally hosted RH favicons and an Apple touch icon', () => {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const icons = Array.from(document.querySelectorAll('link[rel="icon"]'));

    expect(
      icons.map((icon) => ({
        href: icon.getAttribute('href'),
        sizes: icon.getAttribute('sizes'),
        type: icon.getAttribute('type'),
      })),
    ).toEqual([
      { href: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { href: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ]);
    expect(
      document
        .querySelector('link[rel="apple-touch-icon"]')
        ?.getAttribute('href'),
    ).toBe('/apple-touch-icon.png');
    expect(html).not.toContain('cropped-retro_handhelds_icon-');
  });
});
