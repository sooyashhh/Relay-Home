import tseslint from 'typescript-eslint';
export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/android/android/**',
      '**/.gradle/**',
      '**/node_modules/**',
      '.relay-cache/**',
      '.relay-data/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
);
