import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { PDFDocument, rgb } from 'pdf-lib';
import AxeBuilder from '@axe-core/playwright';
import { createFixtures } from '../scripts/fixtures.mjs';

const directory = path.resolve('test-results/redesign-fixtures');
test.use({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
test.beforeAll(async () => {
  await createFixtures(directory);
  const pdf = await PDFDocument.create();
  for (let index = 0; index < 3; index++) {
    const page = pdf.addPage([440, 620]);
    page.drawText('DOCUMENT SAMPLE', { x: 36, y: 560, size: 22 });
    page.drawText(`REVIEW COPY  /  PAGE ${index + 1}`, {
      x: 36,
      y: 536,
      size: 9,
      color: rgb(0.35, 0.4, 0.48),
    });
    for (let row = 0; row < 15; row++) {
      page.drawRectangle({
        x: 36,
        y: 490 - row * 27,
        width: 58,
        height: 6,
        color: rgb(0.65, 0.68, 0.72),
      });
      page.drawRectangle({
        x: 110,
        y: 490 - row * 27,
        width: row % 3 === 0 ? 220 : 275,
        height: 6,
        color: rgb(0.82, 0.84, 0.87),
      });
    }
  }
  await writeFile(path.join(directory, 'studio.pdf'), await pdf.save());
});
async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_REDESIGN !== '1') return;
  const output =
    process.env.REDESIGN_SCREENSHOT_DIR || 'docs/screenshots/redesign';
  await mkdir(output, { recursive: true });
  await page.screenshot({
    path: path.join(output, `${name}.png`),
    scale: 'css',
    fullPage: true,
  });
}
async function open(page: Page, name: string) {
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(directory, name));
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-label',
    `${name} 1페이지 미리보기`,
  );
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
}
async function createMask(
  page: Page,
  region = { x: 40, y: 10, width: 20, height: 30 },
  size = { width: 100, height: 60 },
) {
  await page.getByRole('button', { name: '100%', exact: true }).click();
  await page
    .getByRole('button', { name: '사각형 마스킹', exact: true })
    .click();
  const rect = (await page.locator('.document-stage').boundingBox())!;
  const x = rect.x + (rect.width - size.width) / 2,
    y = rect.y + (rect.height - size.height) / 2;
  await page.mouse.move(x + region.x, y + region.y);
  await page.mouse.down();
  await page.mouse.move(
    x + region.x + region.width,
    y + region.y + region.height,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    String(region.width),
  );
}
async function pixel(
  page: Page,
  x: number,
  y: number,
  width = 100,
  height = 60,
) {
  return page.locator('.document-stage canvas').evaluate(
    (canvas: HTMLCanvasElement, point) => {
      const rect = canvas.getBoundingClientRect(),
        dpr = canvas.width / rect.width;
      return Array.from(
        canvas
          .getContext('2d')!
          .getImageData(
            Math.round((rect.width / 2 - point.width / 2 + point.x) * dpr),
            Math.round((rect.height / 2 - point.height / 2 + point.y) * dpr),
            1,
            1,
          ).data,
      );
    },
    { x, y, width, height },
  );
}
async function png(page: Page) {
  await page.getByRole('button', { name: '다운로드', exact: true }).click();
  await page.getByLabel('출력 형식').selectOption('png');
  const wait = page.waitForEvent('download');
  await page.getByRole('button', { name: '검증 후 다운로드' }).click();
  const download = await wait;
  const image = await loadImage(await readFile((await download.path())!));
  const canvas = createCanvas(image.width, image.height),
    context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  return Array.from(context.getImageData(0, 0, image.width, image.height).data);
}

test('split clips one aligned page, preserves hidden masks and history, and leaves exported pixels independent', async ({
  page,
}) => {
  const errors: string[] = [],
    writes: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (
      request.url().startsWith('http') &&
      !['GET', 'HEAD'].includes(request.method())
    )
      writes.push(request.url());
  });
  await page.addInitScript(() => {
    const tracked = window as unknown as { redesignWorkers: number };
    tracked.redesignWorkers = 0;
    const Original = window.Worker;
    window.Worker = new Proxy(Original, {
      construct(target, args) {
        tracked.redesignWorkers++;
        return Reflect.construct(target, args);
      },
    });
  });
  await page.goto('./');
  await open(page, 'quadrants.png');
  await createMask(page);
  await page
    .getByRole('button', { name: '마스킹 숨기기', exact: true })
    .click();
  await expect.poll(() => pixel(page, 45, 20)).toEqual([255, 0, 0, 255]);
  const originalWorkers = await page.evaluate(
    () => (window as unknown as { redesignWorkers: number }).redesignWorkers,
  );
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
  await expect.poll(() => pixel(page, 45, 20)).toEqual([255, 0, 0, 255]);
  await expect.poll(() => pixel(page, 55, 20)).toEqual([0, 0, 0, 255]);
  for (const position of [0, 25, 50, 75, 100]) {
    await slider.press('Home');
    for (let step = 0; step < position / 5; step++) {
      for (let i = 0; i < 5; i++) await slider.press('ArrowRight');
    }
    await expect(slider).toHaveAttribute('aria-valuenow', String(position));
    await expect
      .poll(() => pixel(page, 55, 20))
      .toEqual(
        position < 50
          ? [0, 0, 0, 255]
          : position === 50
            ? [0, 0, 0, 255]
            : [0, 255, 0, 255],
      );
  }
  await slider.press('Home');
  await expect(page.getByLabel('마스킹 width', { exact: true })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: '마스킹 1 삭제', exact: true }),
  ).toBeDisabled();
  await page.locator('.document-stage').focus();
  await page.keyboard.press('Delete');
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await expect.poll(() => pixel(page, 45, 20)).toEqual([0, 0, 0, 255]);
  expect(
    await page.evaluate(
      () => (window as unknown as { redesignWorkers: number }).redesignWorkers,
    ),
  ).toBe(originalWorkers);
  const resultPixels = await png(page);
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  await slider.press('End');
  expect(await png(page)).toEqual(resultPixels);
  await page.getByRole('button', { name: '편집', exact: true }).click();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
  expect(await png(page)).toEqual(resultPixels);
  await page.getByRole('button', { name: '마스킹 표시', exact: true }).click();
  await page.getByRole('button', { name: '실행 취소', exact: true }).click();
  await expect(page.getByRole('button', { name: '마스킹 1 선택' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: '다시 실행', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '마스킹 1 선택' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  expect(writes).toEqual([]);
});

test('professional workspace stays usable across themes, panels, inspector tabs and desktop viewport sizes', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await capture(page, 'empty-light');
  await open(page, 'studio.pdf');
  await createMask(
    page,
    { x: 70, y: 140, width: 220, height: 22 },
    { width: 440, height: 620 },
  );
  await createMask(
    page,
    { x: 70, y: 248, width: 220, height: 22 },
    { width: 440, height: 620 },
  );
  await createMask(
    page,
    { x: 70, y: 356, width: 220, height: 22 },
    { width: 440, height: 620 },
  );
  await page.getByRole('button', { name: '선택', exact: true }).click();
  const selectedYBeforeRemoval = await page
    .getByLabel('마스킹 y', { exact: true })
    .inputValue();
  await page
    .getByRole('button', { name: '마스킹 1 삭제', exact: true })
    .click();
  await expect(page.getByLabel('마스킹 y', { exact: true })).toHaveValue(
    selectedYBeforeRemoval,
  );
  await expect(
    page.getByRole('button', { name: '마스킹 3 선택', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: '실행 취소', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '마스킹 3 선택', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page
    .getByRole('button', { name: '현재 페이지 마스킹 초기화', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: '마스킹 3 선택' }),
  ).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .getByRole('button', { name: '현재 페이지 마스킹 초기화', exact: true })
    .click();
  await expect(page.getByRole('button', { name: '마스킹 1 선택' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: '실행 취소', exact: true }).click();
  await page.getByRole('button', { name: '마스킹 3 선택' }).click();
  await page.getByRole('button', { name: '화면 맞춤' }).click();
  await capture(page, 'edit-light');
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
  const rect = (await page.locator('.document-stage').boundingBox())!;
  const handle = (await slider.boundingBox())!;
  await page.mouse.move(
    handle.x + handle.width / 2,
    handle.y + handle.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width * 0.75,
    handle.y + handle.height / 2,
    { steps: 10 },
  );
  await page.mouse.up();
  await expect(slider).toHaveAttribute('aria-valuenow', '75');
  await slider.press('Home');
  for (let i = 0; i < 5; i++) await slider.press('Shift+ArrowRight');
  await capture(page, 'split-light');
  const audit = async () =>
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([]);
  await audit();
  await page.getByRole('button', { name: '다크 모드로 변경' }).click();
  await capture(page, 'split-dark');
  await audit();
  await page.getByRole('button', { name: '결과 보기', exact: true }).click();
  await capture(page, 'result-dark');
  await page.getByRole('button', { name: '편집', exact: true }).click();
  await page.getByRole('tab', { name: '이미지 보정', exact: true }).click();
  await capture(page, 'adjustments-dark');
  await audit();
  await page.getByRole('tab', { name: '문서 정보', exact: true }).click();
  await capture(page, 'info-dark');
  await page.getByRole('button', { name: '라이트 모드로 변경' }).click();
  for (const [width, height] of [
    [2560, 1440],
    [1920, 1080],
    [1600, 900],
    [1366, 768],
    [1280, 720],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await capture(page, `layout-${width}`);
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  const initialWidth = (await page.locator('.document-stage').boundingBox())!
    .width;
  await page.getByRole('button', { name: '문서 패널 표시 전환' }).click();
  await page.getByRole('button', { name: '속성 패널 표시 전환' }).click();
  expect(
    (await page.locator('.document-stage').boundingBox())!.width,
  ).toBeGreaterThan(initialWidth);
  await capture(page, 'panels-collapsed');
  await page.getByRole('button', { name: '문서 패널 표시 전환' }).click();
  await page.getByRole('button', { name: '속성 패널 표시 전환' }).click();
  await page.getByRole('tab', { name: '마스킹', exact: true }).click();
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '220',
  );
  await page.getByRole('button', { name: '다운로드', exact: true }).click();
  await capture(page, 'export-light');
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  await open(page, 'pages-8.tif');
  await expect(page.locator('.thumbnail canvas')).toHaveCount(3);
  await capture(page, 'tiff-light');
  await page.getByRole('button', { name: '다음 페이지' }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-label',
    'pages-8.tif 2페이지 미리보기',
  );
  await expect(page.getByRole('button', { name: '마스킹 1 선택' })).toHaveCount(
    0,
  );
  const longName = `${'긴문서이름_'.repeat(18)}.pdf`;
  await page.getByLabel('문서 파일 선택').setInputFiles({
    name: longName,
    mimeType: 'application/pdf',
    buffer: await readFile(path.join(directory, 'studio.pdf')),
  });
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-label',
    `${longName} 1페이지 미리보기`,
  );
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await capture(page, 'long-filename');
  expect(
    (await page.getByRole('contentinfo').boundingBox())!.height,
  ).toBeLessThanOrEqual(42);
  expect(errors).toEqual([]);
});

test('comparison shares rotation, flips, color, zoom and pan, and isolates file/page transitions', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('./');
  await open(page, 'quadrants.png');
  await createMask(page, { x: 10, y: 10, width: 20, height: 15 });
  await page.getByRole('tab', { name: '이미지 보정', exact: true }).click();
  await page.getByRole('button', { name: '오른쪽 90°', exact: true }).click();
  await page.getByRole('button', { name: '좌우 반전', exact: true }).click();
  await page.getByRole('button', { name: '색상 반전', exact: true }).click();
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await page.getByRole('button', { name: '분할 비교', exact: true }).click();
  const slider = page.getByRole('slider', { name: '마스킹 비교 분할 위치' });
  await slider.press('End');
  await expect
    .poll(() => pixel(page, 15, 20, 60, 100))
    .toEqual([0, 255, 255, 255]);
  await slider.press('Home');
  await expect.poll(() => pixel(page, 15, 20, 60, 100)).toEqual([0, 0, 0, 255]);
  await page.getByLabel('확대 비율', { exact: true }).fill('200');
  await page.getByLabel('확대 비율', { exact: true }).press('Enter');
  await slider.press('End');
  await expect
    .poll(() => pixel(page, 30, 40, 120, 200))
    .toEqual([0, 255, 255, 255]);
  await slider.press('Home');
  await expect
    .poll(() => pixel(page, 30, 40, 120, 200))
    .toEqual([0, 0, 0, 255]);
  // The existing engine locks panning while the whole image fits in the stage.
  // Enlarge it past the stage bounds before checking a real drag displacement.
  await page.getByLabel('확대 비율', { exact: true }).fill('800');
  await page.getByLabel('확대 비율', { exact: true }).press('Enter');
  await page.setViewportSize({ width: 900, height: 768 });
  // Keep the image larger than the viewport for the pan regression.
  for (const name of ['문서 패널 표시 전환', '속성 패널 표시 전환']) {
    const toggle = page.getByRole('button', { name });
    // matchMedia updates React asynchronously after the viewport changes.
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  }
  const stage = page.locator('.document-stage');
  await expect(stage).toHaveAttribute('data-zoom', '8');
  await expect
    .poll(async () => (await stage.boundingBox())!.width)
    .toBeLessThan(500);
  const rect = (await stage.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2 - 70);
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width / 2 + 30,
    rect.y + rect.height / 2 - 50,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(stage).toHaveAttribute('data-pan-x', '30');
  await expect(stage).toHaveAttribute('data-pan-y', '20');
  await page.getByRole('button', { name: '문서 패널 표시 전환' }).click();
  await page.getByRole('button', { name: '속성 패널 표시 전환' }).click();
  await page.getByRole('button', { name: '문서 패널 표시 전환' }).click();
  await page.getByRole('button', { name: '속성 패널 표시 전환' }).click();
  await page.getByRole('tab', { name: '마스킹', exact: true }).click();
  for (const [name, value] of [
    ['x', '10'],
    ['y', '10'],
    ['width', '20'],
    ['height', '15'],
  ])
    await expect(
      page.getByLabel(`마스킹 ${name}`, { exact: true }),
    ).toHaveValue(value!);
  await open(page, 'pages.pdf');
  await page.getByRole('button', { name: '다음 페이지' }).click();
  await expect(stage).toHaveAttribute(
    'aria-label',
    'pages.pdf 2페이지 미리보기',
  );
  await expect(stage).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByRole('button', { name: '마스킹 1 선택' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: /quadrants.png.*PNG/ }).click();
  await expect(stage).toHaveAttribute(
    'aria-label',
    'quadrants.png 1페이지 미리보기',
  );
  await expect(stage).toHaveAttribute('data-rotation', '90');
  await expect(page.getByLabel('마스킹 width', { exact: true })).toHaveValue(
    '20',
  );
  await page.getByRole('button', { name: '편집', exact: true }).click();
  await page
    .getByLabel('문서 파일 선택')
    .setInputFiles(path.join(directory, 'broken.pdf'));
  await expect(page.getByRole('alert')).toBeVisible();
  await capture(page, 'error-light');
  expect(errors).toEqual([]);
});

test('loading state remains visible while the local PDF worker starts', async ({
  page,
}) => {
  await page.goto('./');
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/*pdf.worker*', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page
      .getByLabel('문서 파일 선택')
      .setInputFiles(path.join(directory, 'studio.pdf'));
    await expect(page.locator('.loading-bar')).toBeVisible();
    await capture(page, 'loading-light');
  } finally {
    release();
  }
  await expect(page.locator('.document-stage')).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.locator('.loading-bar')).toHaveCount(0);
});
