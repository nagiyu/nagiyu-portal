import { expect, test } from '@playwright/test';
import { RETIRED_ARTICLE_REDIRECTS } from '../../src/lib/redirects';

/**
 * source のパターンから、実際にアクセスする URL を作る。
 * `:name*` の引数には、1 段の値と 2 段の値の両方を当てて、入れ子のパスも転送されることを確かめる。
 */
function toConcretePaths(source: string): string[] {
  if (!/:[A-Za-z]+\*$/.test(source)) {
    return [source];
  }
  return [
    source.replace(/:[A-Za-z]+\*$/, 'sample'),
    source.replace(/:[A-Za-z]+\*$/, 'sample/nested'),
  ];
}

test.describe('旧 URL の恒久リダイレクト', () => {
  for (const { source, destination } of RETIRED_ARTICLE_REDIRECTS) {
    for (const path of toConcretePaths(source)) {
      test(`${path} を ${destination} へ 308 で転送する`, async ({ request }) => {
        const response = await request.get(path, { maxRedirects: 0 });

        expect(response.status()).toBe(308);
        expect(new URL(response.headers()['location'], 'http://localhost').pathname).toBe(
          destination
        );
      });
    }
  }

  test('転送先のページが表示される', async ({ page }) => {
    const response = await page.goto('/tech/ssm-secrets-manager');

    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/tech/cdk-cross-stack-ssm-parameter-store');
  });
});
