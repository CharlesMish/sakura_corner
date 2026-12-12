import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

// A single offline copy, including the original textures and both licenses.
const { output } = await build({
  logLevel: 'error',
  build: { write: false, assetsInlineLimit: Infinity, modulePreload: false },
});
const scripts = output.filter(item => item.type === 'chunk');
const styles = output.filter(item => item.fileName.endsWith('.css'));
const index = output.find(item => item.fileName === 'index.html');
if (scripts.length !== 1 || styles.length !== 1 || output.length !== 3 || !index) {
  throw new Error('Unexpected build output. Check for new chunks or external assets.');
}
const licenses = await Promise.all(['LICENSE', 'node_modules/three/LICENSE'].map(path => readFile(path, 'utf8')));
const html = index.source
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + styles[0].source + '</style>')
  .replace(/<script type="module"[^>]+><\/script>/, () => '<script type="module">' +
    scripts[0].code.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace('</head>', () => '<!--\n' + licenses.join('\n') + '\n-->\n</head>');
if (/<(?:link|script)[^>]+(?:src|href)="[^"]*\/assets\//.test(html)) throw new Error('External asset reference');
await mkdir('dist', { recursive: true });
await writeFile('dist/Sakura-Corner.html', html);
console.log('Wrote dist/Sakura-Corner.html');
