import { test, expect } from '@playwright/test';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createFixtures } from '../scripts/fixtures.mjs';

const fixtures = path.resolve('test-results/layout-fixtures');
test.beforeAll(async () => createFixtures(fixtures));
test('Phase 3: responsive panels, independent scrolling and manual preferences', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('./');
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(fixtures, 'pages.pdf'));
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  const left = page.getByRole('button', { name: '문서 패널 표시 전환' });
  const right = page.getByRole('button', { name: '속성 패널 표시 전환' });
  for (const [width, height] of [
    [2560, 1440],
    [1920, 1080],
    [1600, 900],
    [1366, 768],
    [1280, 720],
    [1100, 720],
    [900, 720],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: width!, height: height! });
    await expect(left).toHaveAttribute(
      'aria-expanded',
      String(width! <= 700 || width! > 900),
    );
    await expect(right).toHaveAttribute(
      'aria-expanded',
      String(width! <= 700 || width! > 1100),
    );
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    if (width! > 700) {
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollHeight <= innerHeight,
          ),
        )
        .toBe(true);
      expect(
        (await page.locator('.header').boundingBox())!.height,
      ).toBeLessThanOrEqual(53);
      expect(
        await page
          .locator('.panel.documents')
          .evaluate((el) => getComputedStyle(el).overflowY),
      ).toBe('auto');
    }
    if (process.env.CAPTURE_PHASE3) {
      await mkdir('docs/screenshots/phase-3-layout', { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/phase-3-layout/${width}.png`,
        fullPage: true,
      });
    }
  }
  await page.setViewportSize({ width: 900, height: 720 });
  await left.click();
  await right.click();
  await expect(
    page.getByRole('complementary', { name: '문서 패널', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('complementary', { name: '속성 패널', exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  await right.click();
  const before = (await page.locator('.viewer').boundingBox())!.width;
  await page.setViewportSize({ width: 900, height: 720 });
  await expect(left).toHaveAttribute('aria-expanded', 'true');
  await expect(right).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 1280, height: 720 });
  await right.click();
  expect((await page.locator('.viewer').boundingBox())!.width).toBeLessThan(
    before,
  );
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  if (process.env.CAPTURE_PHASE3)
    await page.screenshot({ path: 'docs/screenshots/phase-3-layout/dark.png' });
});
