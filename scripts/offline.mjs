// Optional one-file handout. The published site still runs directly out of dist/.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { join, resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname,'..','dist');
const output = resolve(process.argv[2] || 'offline/留数实验室.html');
const load = file => readFile(join(root,file),'utf8');

let page = await load('index.html');
const styles = [];
for (const [tag,file] of page.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)">/g)) {
  let css = await load(file);
  if (file.endsWith('katex.min.css')) {
    // WOFF2 is supported by every browser with the other required features (BigInt, modules).
    css = css.replace(/src:url\(([^)]+\.woff2)\)[^}]+/g, 'src:url($1) format("woff2")');
    for (const [,url] of css.matchAll(/url\(([^)]+\.woff2)\)/g)) {
      const font = await readFile(join(root,dirname(file),url));
      css = css.replace(url,'data:font/woff2;base64,'+font.toString('base64'));
    }
  }
  styles.push(css);
  page = page.replace(tag,'');
}
const classic = [], modules = [];
for (const [tag, file, mode] of page.matchAll(/<script src="\.\/([^"]+)" (defer|type="module")><\/script>/g)) {
  if (mode === 'defer') classic.push(await load(file));
  else modules.push(`import './${file}';`);
  page = page.replace(tag,'');
}
const bundle = await build({
  stdin:{contents:modules.join('\n'),resolveDir:root},
  bundle:true, format:'iife', write:false, charset:'utf8', target:'es2022'
});
const license = await load('vendor/katex/LICENSE');
const scripts = [...classic,bundle.outputFiles[0].text].map(text =>
  '<script>'+text.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
page = page.replace('</head>',() => `<!-- KaTeX\n${license} -->\n<style>${styles.join('\n')}</style>\n</head>`)
  .replace('</body>',() => scripts+'\n</body>');
if (/<script src=|<link rel="stylesheet"|url\(fonts\//.test(page)) throw new Error('仍有未打包的资源');
await mkdir(dirname(output),{recursive:true});
await writeFile(output,page);
console.log(output);
