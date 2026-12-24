import { test, expect } from '@playwright/test';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';

const fixtures = path.resolve('test-results/thumbnail-scroll-fixtures');
test.use({ viewport: { width: 1366, height: 768 } });
test.beforeAll(async () => {
  await mkdir(fixtures, { recursive: true });
  for (const count of [7, 20]) {
    const document = await PDFDocument.create();
    for (let index = 0; index < count; index++) {
      document
        .addPage([320, 400])
        .drawText(`PAGE ${index + 1}`, { x: 50, y: 200, size: 24 });
    }
    await writeFile(
      path.join(fixtures, `pages-${count}.pdf`),
      await document.save(),
    );
  }
});

for (const count of [7, 20]) {
  test(`thumbnail click preserves the visual scroll anchor across ${count} pages`, async ({
    page,
  }) => {
    await page.goto('./');
    await page
      .getByLabel('문서 파일 선택')
      .setInputFiles(path.join(fixtures, `pages-${count}.pdf`));
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    const pane = page.getByRole('complementary', {
      name: '문서 패널',
      exact: true,
    });
    const sixth = page.getByRole('button', {
      name: '6페이지 선택',
      exact: true,
    });
    await expect(sixth.locator('canvas')).toBeVisible();
    await sixth.evaluate((button) => {
      const panel = button.closest('.documents')!;
      panel.scrollTop +=
        button.getBoundingClientRect().top -
        panel.getBoundingClientRect().top -
        260;
    });
    const before = {
      top: (await sixth.boundingBox())!.y,
      scroll: await pane.evaluate((el) => el.scrollTop),
    };
    expect(before.scroll).toBeGreaterThan(0);
    const node = await sixth.elementHandle();
    await sixth.click();
    await expect(sixth).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    await expect
      .poll(async () => Math.abs((await sixth.boundingBox())!.y - before.top))
      .toBeLessThan(1);
    expect(await node!.evaluate((el) => el.isConnected)).toBe(true);
    expect(await pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    if (count === 7)
      expect(await pane.evaluate((el) => el.scrollTop)).toBe(before.scroll);
    const seventh = page.getByRole('button', {
      name: '7페이지 선택',
      exact: true,
    });
    await expect(seventh).toBeInViewport();
    if (process.env.CAPTURE_THUMBNAIL_SCROLL === '1') {
      await mkdir('docs/screenshots/thumbnail-scroll', { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/thumbnail-scroll/${count}-pages.png`,
      });
    }
    const nextTop = (await seventh.boundingBox())!.y;
    await seventh.click();
    await expect(seventh).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    await expect
      .poll(async () => Math.abs((await seventh.boundingBox())!.y - nextTop))
      .toBeLessThan(1);
    expect(await pane.locator('.thumbnail').count()).toBeLessThanOrEqual(7);
    await page.getByLabel('페이지 번호', { exact: true }).fill(String(count));
    await page.getByLabel('페이지 번호', { exact: true }).press('Enter');
    await expect(
      page.getByRole('button', { name: `${count}페이지 선택`, exact: true }),
    ).toBeInViewport();
    await expect(page.locator('.document-stage')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    expect(await pane.locator('.thumbnail').count()).toBeLessThanOrEqual(7);
  });
}
