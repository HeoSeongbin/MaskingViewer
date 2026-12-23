import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { createFixtures } from '../scripts/fixtures.mjs';

const directory = path.resolve('test-results/workspace-ux-fixtures');
test.use({ viewport: { width: 1366, height: 768 } });
test.beforeAll(async () => createFixtures(directory));
async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_REDESIGN_PHASE6 !== '1') return;
  await mkdir('docs/screenshots/phase-6-ux', { recursive: true });
  await page.screenshot({ path: `docs/screenshots/phase-6-ux/${name}.png` });
}
async function open(page: Page, name = 'quadrants.png') {
  await page.goto('./');
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(directory, name));
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
}
async function mask(page: Page) {
  await page.getByRole('button', { name: '100%', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-zoom',
    '1',
  );
  await page
    .getByRole('button', { name: '사각형 마스킹', exact: true })
    .click();
  const rect = (await page.locator('.document-stage').boundingBox())!;
  const x = rect.x + rect.width / 2 - 40,
    y = rect.y + rect.height / 2 - 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y + 15, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
}
async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
}

test('Phase 6: page validation keeps focus, footer geometry and external page changes synchronized', async ({
  page,
}) => {
  await page.goto('./');
  await capture(page, 'empty-light');
  await page.getByLabel('문서 파일 선택').setInputFiles({
    name: 'unsupported.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('unsupported'),
  });
  await expect(page.locator('.error-banner')).toBeVisible();
  await page
    .getByRole('button', { name: '오류 안내 닫기', exact: true })
    .click();
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await audit(page);
  await capture(page, 'empty-dark');
  await open(page, 'pages.pdf');
  const input = page.getByLabel('페이지 번호', { exact: true });
  await expect(
    page.getByRole('button', { name: '이전 페이지', exact: true }),
  ).toBeDisabled();
  const footer = page.getByRole('contentinfo', {
    name: '작업 상태',
    exact: true,
  });
  const before = await footer.boundingBox();
  await input.fill('9');
  await input.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  const error = page.getByRole('alert');
  await expect(error).toHaveText('1부터 3까지 입력하세요.');
  expect(await input.getAttribute('aria-describedby')).toBe(
    await error.getAttribute('id'),
  );
  expect(await footer.boundingBox()).toEqual(before);
  await audit(page);
  await capture(page, 'page-error-light');
  await input.press('Escape');
  await expect(input).toHaveValue('1');
  await expect(error).toHaveCount(0);
  await input.fill('9');
  await input.press('Enter');
  await page.getByRole('button', { name: '3페이지 선택', exact: true }).click();
  await expect(input).toHaveValue('3');
  await expect(error).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '다음 페이지', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: '이전 페이지', exact: true }).click();
  await page.getByRole('button', { name: '이전 페이지', exact: true }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('1');
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await input.fill('0');
  await input.press('Enter');
  await audit(page);
  await capture(page, 'page-error-dark');
  await page.setViewportSize({ width: 390, height: 844 });
  await input.scrollIntoViewIfNeeded();
  const rect = (await error.boundingBox())!;
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.width).toBeLessThanOrEqual(390);
  await audit(page);
  await capture(page, 'page-error-mobile');
});

test('Phase 6: both bulk-delete controls confirm, preserve data on cancel and support Undo', async ({
  page,
}) => {
  await open(page);
  await mask(page);
  for (const name of [
    '현재 페이지 마스킹 전체 삭제',
    '현재 페이지 마스킹 초기화',
  ]) {
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
      '20',
    );
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name, exact: true }).click();
    await expect(
      page.getByRole('button', { name: '마스킹 1 선택', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: '실행 취소', exact: true }).click();
    await page
      .getByRole('button', { name: '마스킹 1 선택', exact: true })
      .click();
    await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
      '20',
    );
    await expect(page.getByLabel('마스킹 x', { exact: true })).toHaveValue(
      '10',
    );
  }
});

test('Phase 6: narrow-screen shortcuts and color recovery reveal the existing inspector without losing masks', async ({
  page,
}) => {
  await open(page);
  await mask(page);
  await page.setViewportSize({ width: 900, height: 768 });
  const panel = page.getByRole('complementary', {
    name: '속성 패널',
    exact: true,
  });
  await expect(panel).not.toBeVisible();
  await page
    .getByRole('button', { name: '문서 정보 열기', exact: true })
    .click();
  await expect(panel).toBeVisible();
  await expect(
    page.getByRole('tab', { name: '문서 정보', exact: true }),
  ).toHaveAttribute('aria-selected', 'true');
  await capture(page, 'compact-inspector');
  await page
    .getByRole('button', { name: '이미지 보정 열기', exact: true })
    .click();
  await page.route('**/color.worker-*.js', (route) => route.abort());
  await page.getByRole('button', { name: '색상 반전', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('색상 처리에 실패');
  await page.getByRole('button', { name: '속성 패널 표시 전환' }).click();
  await page
    .getByRole('button', { name: '이미지 보정에서 복구', exact: true })
    .click();
  await expect(panel).toBeVisible();
  await audit(page);
  await capture(page, 'color-error');
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await audit(page);
  await capture(page, 'color-error-dark');
  await page.getByRole('button', { name: '색상 복원', exact: true }).click();
  await expect(page.locator('.document-stage canvas')).toBeVisible();
  await page.getByRole('tab', { name: '마스킹', exact: true }).click();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
  await page.getByLabel('문서 파일 선택').setInputFiles({
    name: 'unsupported.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('unsupported'),
  });
  await expect(page.locator('.error-banner')).toBeVisible();
  await capture(page, 'upload-error');
  await page
    .getByRole('button', { name: '오류 안내 닫기', exact: true })
    .click();
  await expect(page.locator('.document-stage')).toBeFocused();
  await expect(page.locator('.error-banner')).toHaveCount(0);
  await audit(page);
});

test('Phase 6: color processing exposes a real busy state and recovers after the worker completes', async ({
  page,
}) => {
  await open(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let entered = () => {};
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  await page.route('**/color.worker-*.js', async (route) => {
    entered();
    await held;
    await route.continue();
  });
  await page
    .getByRole('button', { name: '이미지 보정 열기', exact: true })
    .click();
  await page.getByRole('button', { name: '색상 반전', exact: true }).click();
  await started;
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'true',
  );
  await expect(
    page.getByRole('status').filter({ hasText: '색상 처리 중' }),
  ).toBeVisible();
  await capture(page, 'processing-light');
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await capture(page, 'processing-dark');
  release();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.locator('.document-stage canvas')).toBeVisible();
  await audit(page);
});
