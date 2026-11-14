import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1) throw new Error(`Expected one inline application script, found ${scripts.length}`);
new Function(scripts[0][1]);
console.log('Inline dashboard JavaScript parses successfully.');
