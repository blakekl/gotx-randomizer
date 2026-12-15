/// <reference types="vitest" />
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    exclude: [...configDefaults.exclude, '.local/**'],
    globals: true,
    environment: 'jsdom',
    setupFiles: [
      // Use different setup files based on test type
      './src/test-utils/setup.ts', // For integration tests
    ],
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test-utils/',
        'src/__tests__/test-utils/',
        'src/__tests__/**/*.test.*',
        '**/*.test.*',
        '**/*.spec.*',
        '**/test-utils/**',
        '**/fixtures/**',
        '**/mocks/**',
        '**/__tests__/**',
        '**/*.d.ts',
        '**/*.config.*',
        '**/.eslintrc.*',
        '**/deploy.js',
        'src/main.tsx',
        'dist/',
        'scripts/',
        'src/gotx-randomizer.sqlite',
      ],
      thresholds: {
        global: {
          branches: 80,
          functions: 90,
          lines: 85,
          statements: 85,
        },
      },
    },
  },
});
