import { describe, it, expect } from 'vitest';
import { splitLinks } from '../../lib/links';

const FORM = 'https://docs.google.com/forms/d/e/1FAI_b-x/viewform';

describe('splitLinks', () => {
  it('finds an address on its own', () => expect(splitLinks(FORM)).toEqual([{ text: FORM, link: true }]));
  it('leaves the text around it, and the full stop, alone', () =>
    expect(splitLinks(`Fill in ${FORM}.\nThanks`)).toEqual([
      { text: 'Fill in ', link: false },
      { text: FORM, link: true },
      { text: '.\nThanks', link: false },
    ]));
  it('never links other schemes', () =>
    expect(splitLinks('javascript:alert(1)')).toEqual([{ text: 'javascript:alert(1)', link: false }]));
  it('copes with nothing', () => expect(splitLinks(null)).toEqual([]));
});
