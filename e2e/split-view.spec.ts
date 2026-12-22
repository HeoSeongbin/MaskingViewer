import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { createFixtures } from '../scripts/fixtures.mjs';

const directory = path.resolve('test-results/split-view-fixtures');
test.use({ viewport: { width: 1366, height: 768 } });
test.beforeAll(async () => createFixtures(directory));

async function open(page: Page, name = 'quadrants.png') {
  await page.goto('./');
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(directory, name));
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await page.getByRole('button', { name: '100%', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-zoom',
    '1',
  );
}
async function draw(
  page: Page,
  width = 100,
  height = 60,
  x = 10,
  y = 10,
  w = 20,
  h = 15,
) {
  await page
    .getByRole('button', { name: '사각형 마스킹', exact: true })
    .click();
  const rect = (await page.locator('.document-stage').boundingBox())!;
  const left = rect.x + rect.width / 2 - width / 2 + x;
  const top = rect.y + rect.height / 2 - height / 2 + y;
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(left + w, top + h, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    String(w),
  );
}
async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_REDESIGN_PHASE5 !== '1') return;
  await mkdir('docs/screenshots/phase-5-comparison', { recursive: true });
  await page.screenshot({
    path: `docs/screenshots/phase-5-comparison/${name}.png`,
  });
}

test('Phase 5: switching modes discards an unfinished mask without adding history', async ({
  page,
}) => {
  await open(page);
  await draw(page);
  await page
    .getByRole('button', { name: '사각형 마스킹', exact: true })
    .click();
  const rect = (await page.locator('.document-stage').boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2 - 10, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width / 2 + 10,
    rect.y + rect.height / 2 + 15,
  );
  // Keyboard mode changes remain available while the stage owns pointer capture.
  await page.getByRole('button', { name: '분할 비교', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '편집', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.mouse.up();
  await expect(
    page.getByRole('button', { name: '마스킹 2 선택', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: '실행 취소', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '마스킹 1 선택', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '실행 취소', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: '다시 실행', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '마스킹 1 선택', exact: true }),
  ).toBeVisible();
});

test('Phase 5: secondary pointer buttons cannot move the divider or pan the page', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
  const rect = (await slider.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(rect.x + rect.width / 2 + 80, rect.y + rect.height / 2);
  await page.mouse.up({ button: 'right' });
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-pan-x',
    '0',
  );
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'data-pan-y',
    '0',
  );
  const stage = (await page.locator('.document-stage').boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.75, rect.y + rect.height / 2);
  await expect(slider).toHaveAttribute('aria-valuenow', '75');
  await page.keyboard.press('Escape');
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await page.mouse.move(stage.x + stage.width * 0.9, rect.y + rect.height / 2);
  await page.mouse.up();
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
});

test('Phase 5: mode changes end an in-flight comparison pan while retaining the committed view', async ({
  page,
}) => {
  await open(page, 'pages.pdf');
  await page.getByLabel('확대 비율', { exact: true }).fill('400');
  await page.getByLabel('확대 비율', { exact: true }).press('Enter');
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  const stage = page.locator('.document-stage');
  await expect(stage).toHaveAttribute('data-zoom', '4');
  const rect = (await stage.boundingBox())!;
  await page.mouse.move(rect.x + 120, rect.y + 120);
  await page.mouse.down();
  await page.mouse.move(rect.x + 150, rect.y + 140);
  await expect(stage).toHaveAttribute('data-pan-x', '30');
  await expect(stage).toHaveAttribute('data-pan-y', '20');
  await page.getByRole('button', { name: '편집', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '분할 비교', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.mouse.move(rect.x + 200, rect.y + 180);
  await page.mouse.up();
  await expect(stage).toHaveAttribute('data-pan-x', '30');
  await expect(stage).toHaveAttribute('data-pan-y', '20');
  await expect(stage).toHaveAttribute('data-zoom', '4');
});

test('Phase 5: repeated split updates reuse the page canvas and processing resources', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const counts = { canvases: 0, workers: 0, images: 0 };
    Object.assign(window, { comparisonResources: counts });
    Document.prototype.createElement = new Proxy(
      Document.prototype.createElement,
      {
        apply(target, receiver, args) {
          if (String(args[0]).toLowerCase() === 'canvas') counts.canvases++;
          return Reflect.apply(target, receiver, args);
        },
      },
    );
    window.Worker = new Proxy(window.Worker, {
      construct(target, args) {
        counts.workers++;
        return Reflect.construct(target, args);
      },
    });
    window.Image = new Proxy(window.Image, {
      construct(target, args) {
        counts.images++;
        return Reflect.construct(target, args);
      },
    });
  });
  await open(page);
  await page.getByRole('tab', { name: '이미지 보정', exact: true }).click();
  await page.getByRole('button', { name: '색상 반전', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await page.getByRole('tab', { name: '마스킹', exact: true }).click();
  await draw(page);
  await expect(page.locator('.thumbnail canvas')).toHaveCount(1);
  const read = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            comparisonResources: {
              canvases: number;
              workers: number;
              images: number;
            };
          }
        ).comparisonResources,
    );
  const canvas = await page.locator('.document-stage canvas').elementHandle();
  const before = await read();
  expect(before.workers).toBeGreaterThan(0);
  const stageBefore = await page.locator('.document-stage').boundingBox();
  for (let cycle = 0; cycle < 10; cycle++) {
    await page.getByRole('button', { name: '분할 비교', exact: true }).click();
    const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
    await slider.press('Home');
    for (let step = 0; step < 10; step++)
      await slider.press('Shift+ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '100');
    await page
      .getByRole('button', { name: '분할 50%로 복원', exact: true })
      .click();
    await expect(slider).toHaveAttribute('aria-valuenow', '50');
    await page.getByRole('button', { name: '결과 보기', exact: true }).click();
    await page.getByRole('button', { name: '편집', exact: true }).click();
  }
  expect(await read()).toEqual(before);
  expect(await page.locator('.document-stage').boundingBox()).toEqual(
    stageBefore,
  );
  expect(
    await canvas!.evaluate(
      (node) => node === document.querySelector('.document-stage canvas'),
    ),
  ).toBe(true);
  await page.getByRole('button', { name: '실행 취소', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '마스킹 1 선택', exact: true }),
  ).toHaveCount(0);
  if (process.env.CAPTURE_REDESIGN_PHASE5 === '1') {
    await mkdir('docs/screenshots/phase-5-comparison', { recursive: true });
    await writeFile(
      'docs/screenshots/phase-5-comparison/resources.json',
      JSON.stringify(
        { before, after: await read(), cycles: 10, sameStageCanvas: true },
        null,
        2,
      ) + '\n',
    );
  }
});

test('Phase 5: PDF comparison shows the masking-only policy and stays usable at both endpoints', async ({
  page,
}) => {
  await open(page, 'pages.pdf');
  await draw(page, 320, 400, 60, 120, 200, 60);
  await page
    .getByRole('button', { name: '마스킹 숨기기', exact: true })
    .click();
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  await expect(
    page.getByText('모든 저장된 마스킹을 표시합니다.', { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText('마스킹을 숨긴 미리보기입니다.', { exact: false }),
  ).toHaveCount(0);
  await expect(
    page.getByText('보정 유지 · 마스킹만 비교 · PDF 150 DPI', { exact: true }),
  ).toBeVisible();
  await capture(page, 'split-light');
  const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
  await slider.press('Home');
  await expect(slider).toBeInViewport();
  await slider.press('End');
  await expect(slider).toBeInViewport();
  await page
    .getByRole('button', { name: '분할 50%로 복원', exact: true })
    .click();
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await capture(page, 'split-dark');
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await expect(
    page.getByRole('slider', { name: '마스킹 비교 분할 위치' }),
  ).toHaveCount(0);
  await capture(page, 'result-dark');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '분할 50%로 복원', exact: true }),
  ).toBeInViewport();
  await capture(page, 'split-mobile');
});
