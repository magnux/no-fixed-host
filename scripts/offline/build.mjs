import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const digest = data => createHash('sha256').update(data).digest('hex');

export function offlineRelease() {
  let directory;
  return {
    name: 'no-fixed-host-offline-release',
    apply: 'build',
    configResolved(config) {
      directory = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
      // Keep the installed shell byte-identical across hosts that inject markup into HTML responses.
      writeFileSync(join(directory, 'offline-start.txt'), readFileSync(join(directory, 'index.html')));
      const assets = [];
      function visit(dir) {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const path = join(dir, entry.name);
          if (entry.isDirectory()) { visit(path); continue; }
          const name = relative(directory, path).split(sep).join('/');
          if (['index.html', 'sw.js'].includes(name) || name.endsWith('.map')) continue;
          const bytes = readFileSync(path);
          assets.push({ path: name, bytes: bytes.length, hash: digest(bytes) });
        }
      }
      visit(directory);
      assets.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
      const release = digest(template + JSON.stringify(assets)).slice(0, 20);
      writeFileSync(join(directory, 'sw.js'), template.replace('/* RELEASE */ null', JSON.stringify({ release, assets })));
    },
  };
}
