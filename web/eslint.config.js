import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // React Compiler diagnostics are useful signals, but these rules flag
      // established async data-loading and dynamic plugin patterns throughout
      // the dashboard. Keep lint focused on correctness rules that the codebase
      // currently satisfies.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/static-components': 'off',
    },
  },
  {
    files: ['src/i18n/context.tsx', 'src/themes/context.tsx'],
    rules: {
      // Context modules intentionally export their provider and hook together.
      'react-refresh/only-export-components': 'off',
    },
  },
])
