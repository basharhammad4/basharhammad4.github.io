// Renders the social images from the built hero section.
//   npm run build && npm run images
// Writes public/og.png (1200x630) and social/linkedin-featured.png (1200x627).
import { createServer } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('Run "npm run build" first.');
  process.exit(1);
}

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));
if (!chrome) {
  console.error('Chrome was not found. Set CHROME_PATH to its location.');
  process.exit(1);
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  try {
    const body = await readFile(join(dist, pathname === '/' ? 'index.html' : pathname));
    res.writeHead(200, { 'content-type': types[extname(pathname)] ?? 'text/html' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));

const css = `
  [data-header], main > :not(.hero), #contact, .hero .btn, .skip { display: none !important; }
  html, body { overflow: hidden; }
  .hero { min-height: 100vh !important; padding: 0 !important; display: grid !important; align-items: center; }
  .hero .shell { max-width: none; padding-inline: 64px; }
  .hero-grid { grid-template-columns: 1fr 590px !important; gap: 48px !important; }
  .hero-title { font-size: 72px !important; }
  .hero .lede { display: none; }
  .hero-title::after {
    content: 'basharhammad4.github.io'; display: block; margin-top: 40px;
    font-size: 22px; font-weight: 400; letter-spacing: 0; line-height: 1.3; color: var(--muted);
  }
`;

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  for (const [file, width, height] of [['public/og.png', 1200, 630], ['social/linkedin-featured.png', 1200, 627]]) {
    const page = await browser.newPage();
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
    await page.addStyleTag({ content: css });
    await page.evaluate(() => document.fonts.ready);
    const path = join(root, file);
    mkdirSync(join(path, '..'), { recursive: true });
    await page.screenshot({ path });
    await page.close();
    console.log(`${file} ${width}x${height}`);
  }
} finally {
  await browser.close();
  server.close();
}
