/* global process, console, URL */
// The film's browser: a static server over the repository root (the page, the fonts from
// node_modules/@fontsource, the icon from app/public) and the installed Chrome, headless.
// The approach — a page that draws any time t, captured frame by frame — follows mg-styles-15
// (https://github.com/Vincentwei1021/mg-styles-15, MIT); this code is our own.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

export const VIDEO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = path.resolve(VIDEO, '..');
export const OUT = path.join(VIDEO, 'out');
/** ffmpeg: VIDEO_FFMPEG if set, else the one on the PATH. */
export const FFMPEG = process.env.VIDEO_FFMPEG || 'ffmpeg';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const CHROMES = {
  win32: [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ],
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};

function chromePath() {
  if (process.env.VIDEO_CHROME) return process.env.VIDEO_CHROME;
  const found = (CHROMES[process.platform] ?? []).find((p) => fs.existsSync(p));
  if (!found) throw new Error('Chrome not found: set VIDEO_CHROME to its executable');
  return found;
}

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.normalize(path.join(ROOT, url));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** Opens `page` (a path under the repository root) at width × height; resolves once it is ready. */
export async function open(pagePath, { width, height } = { width: 1080, height: 1920 }) {
  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: ['--hide-scrollbars', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) console.error(`page: ${r.status()} ${r.url()}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warn') console.error(`page ${m.type()}:`, m.text());
  });
  const { port } = server.address();
  await page.goto(`http://127.0.0.1:${port}/${pagePath}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  const close = async () => {
    await browser.close();
    server.close();
  };
  return { page, close, base: `http://127.0.0.1:${port}/` };
}
