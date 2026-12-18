import { test, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createFixtures } from '../scripts/fixtures.mjs';

const fixtures = path.resolve('test-results/design-system-fixtures');
test.use({ viewport: { width: 1366, height: 768 } });
test.beforeAll(async () => createFixtures(fixtures));

async function contrast(control: Locator, foreground = 'color') {
  return control.evaluate((element, property) => {
    const styles = getComputedStyle(element);
    const luminance = (color: string) => {
      const channels = color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number)
        .map((value) => {
          const normalized = value / 255;
          return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        });
      return (
        channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722
      );
    };
    const a = luminance(styles.getPropertyValue(property)),
      b = luminance(styles.backgroundColor);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, foreground);
}

for (const theme of ['light', 'dark'] as const) {
  test(`Phase 2 ${theme}: control contrast, keyboard focus and disabled states remain usable`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('./');
    if (theme === 'dark')
      await page.getByRole('button', { name: '다크 모드로 변경' }).click();
    await expect(
      page.getByRole('button', { name: '다운로드', exact: true }),
    ).toBeDisabled();
    const upload = page.getByRole('button', { name: '파일 선택', exact: true });
    await upload.hover();
    expect(await contrast(upload)).toBeGreaterThanOrEqual(4.5);
    await page
      .getByLabel('문서 파일 선택')
      .setInputFiles(path.join(fixtures, 'pages.pdf'));
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-label',
      'pages.pdf 1페이지 미리보기',
    );
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    const primary = page.getByRole('button', { name: '다운로드', exact: true });
    expect((await primary.boundingBox())!.height).toBeGreaterThanOrEqual(34);
    expect(await contrast(primary)).toBeGreaterThanOrEqual(4.5);
    await primary.hover();
    expect(await contrast(primary)).toBeGreaterThanOrEqual(4.5);
    const tab = page.getByRole('tab', { name: '마스킹', exact: true });
    await tab.focus();
    await page.keyboard.press('Tab');
    const hex = page.getByLabel('마스킹 HEX', { exact: true });
    await expect(hex).toBeFocused();
    const focus = await hex.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    });
    expect(focus.width).toBeGreaterThanOrEqual(2);
    expect(focus.style).toBe('solid');
    expect(await contrast(hex, 'border-top-color')).toBeGreaterThanOrEqual(3);
    const audit = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(audit.violations).toEqual([]);
    if (process.env.CAPTURE_PHASE2 === '1') {
      await mkdir('docs/screenshots/phase-2-design-system', {
        recursive: true,
      });
      await page.screenshot({
        path: `docs/screenshots/phase-2-design-system/${theme}.png`,
        scale: 'css',
      });
    }
    await page.getByRole('button', { name: '결과 보기', exact: true }).click();
    await expect(hex).toBeDisabled();
    expect(
      Number(
        await hex.evaluate((element) => getComputedStyle(element).opacity),
      ),
    ).toBeLessThan(1);
    expect(errors).toEqual([]);
  });
}
