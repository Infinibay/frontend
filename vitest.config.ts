// Root vitest configuration for the infinibay frontend.
//
// This config mirrors the tsconfig path aliases so that `@/...`,
// `@components/...`, and the Harbor package aliases resolve identically in tests
// and in the running app. It uses jsdom (already a dependency) so component
// tests have a DOM, and enables `globals: true` because the existing test
// suite (and Jest migrations in general) rely on `describe`/`it`/`expect` as
// globals rather than explicit imports.
//
// The `harbor/` workspace package has its OWN vitest.config.ts and is excluded
// here to avoid double-running its tests.

import { defineConfig } from 'vitest/config';
import { transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Next.js App Router pages in `src/app/**\/page.js` contain JSX inside `.js` files.
 * Vite 8's OXC transformer defaults `.js` files to plain JS, which rejects JSX.
 * Pre-transforming `src/**\/*.js` as JSX enables testing every page directly.
 */
const jsxInSrcJsPlugin = {
  name: 'treat-src-js-as-jsx',
  enforce: 'pre' as const,
  async transform(code: string, id: string) {
    const cleanId = id.split('?', 1)[0];
    if (!cleanId.endsWith('.js') || !cleanId.includes('/src/') || cleanId.includes('/node_modules/')) {
      return null;
    }
    return transformWithOxc(code, cleanId, {
      lang: 'jsx',
      jsx: { runtime: 'automatic' },
    });
  },
};

export default defineConfig({
  plugins: [jsxInSrcJsPlugin, react()],
  resolve: {
    alias: {
      // Must match tsconfig.compilerOptions.paths (plus Harbor subpath exports).
      // Subpath aliases must precede the bare `@infinibay/harbor` prefix alias.
      '@': r('./src'),
      '@components': r('./src/components'),
      '@infinibay/harbor/a11y': r('./harbor/src/lib/a11y/index.ts'),
      '@infinibay/harbor/theme': r('./harbor/src/lib/theme/index.ts'),
      '@infinibay/harbor/lib/cursor': r('./harbor/src/lib/cursor.tsx'),
      '@infinibay/harbor': r('./harbor/src/components/index.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.js'],
    css: false,
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['node_modules', 'dist', '.next', 'harbor'],
  },
});
