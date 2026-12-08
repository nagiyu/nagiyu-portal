import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import AboutPage from '@/app/about/page';
import ContactPage from '@/app/contact/page';

const cases: [string, () => ReactElement][] = [
  ['AboutPage', () => <AboutPage />],
  ['ContactPage', () => <ContactPage />],
];

/**
 * MUI の Typography は、variant ごとの既定の要素を出す (subtitle2 は h6)。
 * component を指定し忘れると、見た目の大きさで選んだ variant が見出しの階層を飛ばす。
 */
describe('見出しの階層が飛ばない', () => {
  it.each(cases)('%s は h1 から始まり、1 段より深く下がらない', (_name, create) => {
    const { container } = render(create());
    const levels = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((el) =>
      Number(el.tagName.slice(1))
    );

    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => {
      expect(level - levels[i]).toBeLessThanOrEqual(1);
    });
  });
});
