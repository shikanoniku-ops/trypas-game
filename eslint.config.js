import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

// Vite の React テンプレートの標準の設定。
// .claude の中（作業用の別の作業ツリー）と dist は見ない。
export default defineConfig([
  globalIgnores(['dist', '.claude']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // <motion.div> の形で使う framer-motion の motion は「未使用」と数えない
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]|^motion$' }],
    },
  },
  {
    // ルールの本体（useGameLogic）は 2026-12 のデザイン刷新では1バイトも変えない決まり。
    // もとからある指摘は、消さずに「警告」として見えるままにしておく。
    files: ['src/hooks/useGameLogic.js'],
    rules: {
      'no-unused-vars': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
  {
    // 設定ファイルは Node で動く
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
])
