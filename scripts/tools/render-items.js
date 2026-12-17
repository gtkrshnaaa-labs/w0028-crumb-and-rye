const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '../..');
const PORT = Number(process.env.RENDER_PORT || 4330);
const SIZE = 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function loadData() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/data/site.data.js'), 'utf8'), sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/data/items.data.js'), 'utf8'), sandbox);
  const namespace = Object.keys(sandbox.window)[0];
  return sandbox.window[namespace];
}

function createServer() {
  return http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const filePath = path.resolve(ROOT, `.${pathname}`);
    if (!filePath.startsWith(ROOT)) {
      response.writeHead(403);
      response.end('Forbidden');
      return;
    }
    fs.readFile(filePath, (error, contents) => {
      if (error) {
        response.writeHead(404);
        response.end('Not found');
        return;
      }
      response.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      response.end(contents);
    });
  });
}

(async () => {
  const app = loadData();
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', resolve);
  });

  const launchOptions = {
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  };
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    launchOptions.executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  }
  const browser = await chromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(`http://127.0.0.1:${PORT}/scripts/tools/item-renderer.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__itemRendererReady === true, null, { timeout: 30000 });

  const images = await page.evaluate(async ([items, size]) => {
    const output = {};
    for (const item of items) {
      output[item.id] = await window.renderItem(item, size);
    }
    return output;
  }, [app.ITEMS, SIZE]);

  const outputDir = path.join(ROOT, 'assets/images/items');
  await fsp.mkdir(outputDir, { recursive: true });
  for (const [id, dataUrl] of Object.entries(images)) {
    const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
    await fsp.writeFile(path.join(outputDir, `${id}.png`), buffer);
    console.log(`${id}.png ${(buffer.length / 1024).toFixed(0)}KB ${SIZE}x${SIZE}`);
  }
  if (errors.length) throw new Error(`Renderer errors:\n${errors.join('\n')}`);
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
