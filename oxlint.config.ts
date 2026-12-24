import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: {
    ...cloudflare.env,
    browser: true,
  },
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), 'dist/**'],
  overrides: [
    {
      files: ['**/*.tsx'],
      rules: {
        'typescript/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
      },
    },
  ],
});
