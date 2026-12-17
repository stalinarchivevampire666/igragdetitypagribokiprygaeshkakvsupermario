import { cp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const src = new URL('../Game/', import.meta.url);
const out = new URL('./dist/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of ['i18n.js', 'art.js', 'forest.js', 'game.js', 'icon.png', 'bold.ttf', 'OFL.txt']) {
  await cp(new URL(name, src), new URL(name, out));
}
await build({
  stdin: {
    contents: `import bridge from '@vkontakte/vk-bridge';
window.gribobasVK = {
  ready: false,
  share: () => bridge.send('VKWebAppShare', { link: 'https://vk.ru/app54973949' })
};
if (new URLSearchParams(location.search).has('vk_app_id')) {
  bridge.send('VKWebAppInit').then(() => { window.gribobasVK.ready = true; })
    .catch(error => console.warn('VK Bridge init failed', error));
}`,
    resolveDir: fileURLToPath(new URL('./', import.meta.url)),
    sourcefile: 'vk-adapter.js',
  },
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: fileURLToPath(new URL('vk-adapter.js', out)),
  minify: true,
});
let html = await readFile(new URL('index.html', src), 'utf8');
const serviceWorker = /<script>\s*if \("serviceWorker" in navigator[\s\S]*?<\/script>/;
if (!serviceWorker.test(html) || !html.includes('<script src="game.js"></script>')) {
  throw new Error('Game entry point changed; review VK adapter before deployment.');
}
html = html.replace(serviceWorker, '').replace('<link rel="manifest" href="./manifest.webmanifest">', '')
  .replace('<script src="game.js"></script>', '<script src="vk-adapter.js"></script><script src="game.js"></script>');
await writeFile(new URL('index.html', out), html);
let game = await readFile(new URL('game.js', out), 'utf8');
const shareHook = "  if(navigator.share)return await navigator.share({text})";
if (!game.includes(shareHook)) throw new Error('Game share hook changed; review VK adapter.');
game = game.replace(shareHook, "  if(window.gribobasVK?.ready)return await window.gribobasVK.share()\n" + shareHook);
await writeFile(new URL('game.js', out), game);
console.log('GRIBOBAS VK build: dist/');
