/* global console */
// Renders the thumbnail, film/thumbnail.html → out/thumbnail.png (1080×1920) and out/thumbnail.jpg.
import path from 'node:path';
import { open, OUT } from './browser.mjs';

const { page, close } = await open('video/film/thumbnail.html');
await page.screenshot({ path: path.join(OUT, 'thumbnail.png'), type: 'png' });
await page.screenshot({ path: path.join(OUT, 'thumbnail.jpg'), type: 'jpeg', quality: 92 });
await close();
console.log('out/thumbnail.png, out/thumbnail.jpg');
