// Run from the repository root: node scripts/smoke_public_gateway.mjs
// Requires Playwright and Chromium (npx playwright install chromium).
// Set ARQAN_CHROMIUM_PATH to use a preinstalled Chromium binary.
import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(process.env.ARQAN_SMOKE_ROOT || dirname(fileURLToPath(import.meta.url)) + '/..');
const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.jpg', 'image/jpeg'],
  ['.woff2', 'font/woff2'],
]);

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405).end();
    return;
  }
  try {
    const { pathname } = new URL(request.url, 'http://127.0.0.1');
    const path = resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    const rel = relative(root, path);
    if (!rel || rel.split(sep).some(segment => segment.startsWith('.'))) {
      response.writeHead(404).end();
      return;
    }
    const info = await stat(path);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes.get(extname(path)) || 'application/octet-stream',
      'Content-Length': info.size,
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(path).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((ok, fail) => {
  server.once('error', fail);
  server.listen(0, '127.0.0.1', ok);
});
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ARQAN_CHROMIUM_PATH || undefined,
  });
  for (const device of [
    { name: 'desktop', viewport: { width: 1365, height: 768 }, isMobile: false, hasTouch: false },
    { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ]) {
    const { name, ...settings } = device;
    const context = await browser.newContext({ ...settings, serviceWorkers: 'block' });
    const attemptedWrites = [];
    const pageErrors = [];
    try {
      // The app may request remote fonts/SDKs. Do not let any request leave
      // localhost, even if an accidental real-order or login path is added.
      await context.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (!['GET', 'HEAD'].includes(request.method())) {
          attemptedWrites.push(request.method() + ' ' + url.origin + url.pathname);
          await route.abort();
        } else if (url.origin !== origin) await route.abort();
        else await route.continue();
      });
      // Playwright >=1.48: do not permit WebSocket connections either.
      if (typeof context.routeWebSocket === 'function') {
        await context.routeWebSocket('**/*', socket => {
          attemptedWrites.push('WebSocket connection');
          return socket.close();
        });
      } else {
        throw new Error('Use Playwright >=1.48 so the smoke test can block WebSockets.');
      }
      const page = await context.newPage();
      page.on('pageerror', error => pageErrors.push(error.message));
      page.setDefaultTimeout(15000);
      await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
      const cta = page.getByRole('button', { name: 'جرّب المنصة قبل التسجيل', exact: true });
      await cta.waitFor({ state: 'visible' });
      await page.locator('#arkan-launch-intro').waitFor({ state: 'hidden' });
      // Measure before clicking; Playwright clicks can auto-scroll.
      const layout = await cta.evaluate(button => {
        const box = button.getBoundingClientRect();
        const offer = document.querySelector('#arqan-first-offer');
        return {
          top: Math.round(box.top),
          bottom: Math.round(box.bottom),
          left: Math.round(box.left),
          right: Math.round(box.right),
          height: window.innerHeight,
          width: window.innerWidth,
          offerTop: offer && Math.round(offer.getBoundingClientRect().top),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });
      assert.equal(layout.width, device.viewport.width, name + ': expected the requested CSS viewport');
      assert.ok(layout.top >= 0 && layout.bottom <= layout.height && layout.left >= 0 && layout.right <= layout.width, name + ': demo CTA must fit in the first viewport ' + JSON.stringify(layout));
      assert.ok(layout.offerTop !== null && layout.bottom <= layout.offerTop, name + ': demo CTA must precede the first-order offer');
      assert.equal(layout.overflow, false, name + ': gateway must not scroll horizontally');

      const loginTab = page.getByRole('button', { name: 'تسجيل دخول صيدلية مسجلة', exact: true });
      await loginTab.click();
      const login = page.locator('#pharm-login-form');
      await login.getByLabel('رقم الموبايل المسجل *', { exact: true }).waitFor({ state: 'visible' });
      await login.getByLabel('كلمة المرور *', { exact: true }).waitFor({ state: 'visible' });
      await login.getByRole('button', { name: 'تسجيل الدخول لبوابة الصيدلي', exact: true }).waitFor({ state: 'visible' });
      await page.getByRole('button', { name: 'إنشاء حساب صيدلي جديد', exact: true }).click();
      await login.waitFor({ state: 'hidden' });

      await cta.click();
      const demo = page.getByRole('dialog', { name: 'بوابة الصيدلي | تجربة تفاعلية', exact: true });
      await demo.waitFor({ state: 'visible' });
      assert.match(await demo.innerText(), /لا تتصل بالمخزن ولا تنشئ أوردرًا أو رسالة حقيقية/u);
      const search = demo.getByRole('textbox', { name: 'بحث في الكتالوج التجريبي', exact: true });
      const cards = demo.locator('[data-host="products"]').getByRole('article');
      assert.equal(await cards.count(), 4, name + ': all sample products visible initially');
      await search.fill('بالبشرة');
      assert.equal(await cards.count(), 1, name + ': search narrows the catalog');
      assert.match(await cards.first().innerText(), /عينة عناية بالبشرة B/u);
      await search.clear();
      assert.equal(await cards.count(), 4, name + ': clearing search restores the catalog');
      await demo.getByRole('button', { name: 'تعبئة سلة كمثال', exact: true }).click();
      await demo.getByRole('button', { name: 'تحويل السلة إلى فاتورة', exact: true }).click();
      await demo.getByRole('heading', { name: 'مراجعة الفاتورة التجريبية', exact: true }).waitFor();
      assert.match(await demo.innerText(), /DEMO-0001/u);
      assert.match(await demo.innerText(), /5,000\.00/u);
      assert.equal(await demo.getByRole('row').count(), 5, name + ': four sample items plus invoice header');
      // Deliberately stop at review. No real sign-in, WhatsApp or order action.
      assert.deepEqual(pageErrors, [], name + ': browser JavaScript errors');
      assert.deepEqual(attemptedWrites, [], name + ': writing/network mutation attempted');
      console.log(JSON.stringify({ device: name, viewport: device.viewport, demoCta: { top: layout.top, bottom: layout.bottom }, sampleInvoice: 'DEMO-0001', attemptedWrites: 0 }));
    } finally {
      await context.close();
    }
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}
