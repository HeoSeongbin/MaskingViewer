import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createFixtures } from '../scripts/fixtures.mjs';

const fixtures = path.resolve('test-results/editor-controls-fixtures');
test.use({ viewport: { width: 1366, height: 768 } });
test.beforeAll(async () => createFixtures(fixtures));

async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_REDESIGN_PHASE4 !== '1') return;
  await mkdir('docs/screenshots/phase-4-controls', { recursive: true });
  await page.screenshot({
    path: `docs/screenshots/phase-4-controls/${name}.png`,
    fullPage: !name.startsWith('export'),
  });
}

async function openAndMask(page: Page) {
  await page.goto('./');
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(fixtures, 'pages.pdf'));
  const stage = page.locator('.document-stage');
  await expect(stage).toHaveAttribute('aria-busy', 'false');
  await page.getByRole('button', { name: '100%', exact: true }).click();
  await expect(stage).toHaveAttribute('data-zoom', '1');
  await page
    .getByRole('button', { name: '사각형 마스킹', exact: true })
    .click();
  const rect = (await stage.boundingBox())!;
  const x = rect.x + rect.width / 2 - 160 + 10;
  const y = rect.y + rect.height / 2 - 200 + 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y + 15, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
}

test('Phase 4: grouped adjustments, file/page navigation and shortcuts retain original mask data', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await capture(page, 'empty');
  await openAndMask(page);
  await expect(
    page.getByRole('button', { name: '1페이지 선택' }),
  ).toContainText('마스킹 1개');
  await capture(page, 'mask-properties');
  await page.getByRole('tab', { name: '이미지 보정', exact: true }).click();
  await expect(
    page.getByRole('group', { name: '페이지 회전', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('group', { name: '페이지 반전', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '오른쪽 90°', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-rotation',
    '90',
  );
  await page.keyboard.press('Control+z');
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-rotation',
    '0',
  );
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-rotation',
    '90',
  );
  await capture(page, 'adjustments-light');
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await capture(page, 'adjustments-dark');
  await page.getByRole('button', { name: '다음 페이지', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-rotation',
    '0',
  );
  await page.getByRole('button', { name: '이전 페이지', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-rotation',
    '90',
  );
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(fixtures, 'quadrants.png'));
  await expect(
    page.getByRole('list', { name: '열린 파일 목록' }).getByRole('listitem'),
  ).toHaveCount(2);
  await page.getByRole('button', { name: /pages.pdf.*PDF/ }).click();
  await page.getByRole('tab', { name: '마스킹', exact: true }).click();
  for (const [field, value] of [
    ['x', '10'],
    ['y', '10'],
    ['width', '20'],
    ['height', '15'],
  ]) {
    await expect(
      page.getByLabel(`마스킹 ${field}`, { exact: true }),
    ).toHaveValue(value!);
  }
  await page.getByRole('tab', { name: '문서 정보', exact: true }).click();
  await expect(
    page.getByRole('tabpanel', { name: '문서 정보', exact: true }),
  ).toContainText('pages.pdf');
  await capture(page, 'document-info');
  expect(errors).toEqual([]);
});

test('Phase 4: modal export traps focus, isolates document shortcuts and fits mobile', async ({
  page,
}) => {
  await openAndMask(page);
  const trigger = page.getByRole('button', { name: '다운로드', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', {
    name: '결과 다운로드',
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel('출력 형식')).toBeFocused();
  await page.getByRole('button', { name: '닫기', exact: true }).focus();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Tab');
  expect(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest('dialog')),
    ),
  ).toBe(true);
  await expect(page.getByLabel('출력 형식')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(
    page.getByRole('button', { name: '닫기', exact: true }),
  ).toBeFocused();
  await page.getByLabel('출력 형식').selectOption('png');
  await page.getByLabel('출력 페이지 범위').selectOption('all');
  await expect(dialog.locator('.export-summary')).toHaveText(
    '3페이지 · 페이지 이미지 ZIP 출력',
  );
  await capture(page, 'export-light');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await trigger.click();
  const rect = (await dialog.boundingBox())!;
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.width).toBeLessThanOrEqual(390);
  expect(rect.y).toBeGreaterThanOrEqual(0);
  expect(rect.y + rect.height).toBeLessThanOrEqual(844);
  await expect(
    page.getByRole('button', { name: '검증 후 다운로드', exact: true }),
  ).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 568 });
  await expect(
    page.getByRole('button', { name: '검증 후 다운로드', exact: true }),
  ).toBeInViewport();
  expect((await dialog.boundingBox())!.height).toBeLessThanOrEqual(536);
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'export-mobile-dark');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('Phase 4: Escape cancels an active export before closing the modal and preserves selection', async ({
  page,
}) => {
  await openAndMask(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let entered = () => {};
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  await page.route('**/assets/ExportPipeline-*.js', async (route) => {
    entered();
    await held;
    await route.continue();
  });
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.getByRole('button', { name: '다운로드', exact: true }).click();
  await page
    .getByRole('button', { name: '검증 후 다운로드', exact: true })
    .click();
  await started;
  const dialog = page.getByRole('dialog', {
    name: '결과 다운로드',
    exact: true,
  });
  await expect(page.getByLabel('출력 형식')).toBeDisabled();
  await page.getByRole('button', { name: '출력 취소', exact: true }).focus();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  release();
  await expect(dialog.getByRole('status')).toHaveText('출력을 취소했습니다.');
  expect(downloads).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
  await expect(
    page.getByRole('button', { name: '마스킹 1 선택', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});
