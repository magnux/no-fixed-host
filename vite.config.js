import { defineConfig } from 'vite';
import { offlineRelease } from './scripts/offline/build.mjs';

export default defineConfig({
  base: './',
  plugins: [offlineRelease()],
});
