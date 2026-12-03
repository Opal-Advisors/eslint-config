import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import html from 'eslint-plugin-html'
import jsdoc from 'eslint-plugin-jsdoc'
import globals from 'globals'

/** Single-letter names allowed anywhere: sort comparators and loop indices. */
const ALLOWED_SHORT_NAMES = ['a', 'b', 'i', 'j', '_']

/** Syntax that makes a reader stop and look it up. */
const CLEVER_SYNTAX = [
  { selector: "AssignmentExpression[operator=/^(\\?\\?|\\|\\||&&)=$/]", message: 'Write the check out: `if (x == null) x = ...`, not `??=`, `||=` or `&&=`.' },
  { selector: 'ObjectExpression > Property[computed=true]', message: 'Use plain keys. To set a dynamic key, assign it on its own line: `counts[key] = 0`.' },
  { selector: 'SequenceExpression', message: 'One expression per statement: no comma operator.' },
]

/**
 * Globals the Apps Script V8 server runtime does not have, with what to use instead.
 * From https://developers.google.com/apps-script/guides/v8-runtime
 */
const V8_MISSING_GLOBALS = [
  ...['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'].map(name => ({ name, message: 'Apps Script has no timers. Use `Utilities.sleep(ms)`.' })),
  { name: 'fetch', message: 'Use `UrlFetchApp.fetch(url, params)`, or `UrlFetchApp.fetchAll` for parallel requests.' },
  { name: 'atob', message: 'Use `Utilities.base64Decode`.' },
  { name: 'btoa', message: 'Use `Utilities.base64Encode`.' },
  { name: 'crypto', message: 'Use `Utilities.computeDigest`, `computeHmacSha256Signature` or `computeRsaSha256Signature`.' },
  ...['URL', 'URLSearchParams', 'FormData', 'File', 'Blob', 'DOMException', 'TextEncoder', 'TextDecoder', 'ReadableStream', 'WritableStream', 'SubtleCrypto', 'window', 'navigator', 'performance', 'process']
    .map(name => ({ name, message: `\`${name}\` does not exist on the Apps Script server.` })),
]

/** Class syntax the Apps Script V8 parser rejects. */
const V8_MISSING_SYNTAX = [
  { selector: 'PropertyDefinition > PrivateIdentifier.key', message: 'Apps Script cannot parse private class fields. Use a closure or a WeakMap.' },
  { selector: 'PropertyDefinition[static=true]', message: 'Apps Script cannot parse static class fields. Assign after the class body: `MyClass.count = 0`.' },
]

/**
 * Rules for any JavaScript Opal writes, whatever it runs on: naming, readability, comments and style.
 * @type {import('eslint').Linter.Config}
 */
export const base = {
  name: 'opal-advisors/base',
  plugins: { '@stylistic': stylistic, jsdoc },
  rules: {
    ...js.configs.recommended.rules,

    // ─── Names a human can read ────────────────────────────────────────────
    'id-length': ['error', { min: 2, exceptions: ALLOWED_SHORT_NAMES, properties: 'never' }],

    // ─── No clever syntax ──────────────────────────────────────────────────
    'no-nested-ternary': 'error',
    'no-restricted-syntax': ['error', ...CLEVER_SYNTAX],

    // ─── Doc comments: required on exports (see `bun`); any doc comment that exists is complete ───
    'jsdoc/require-param': 'error',
    'jsdoc/require-param-type': 'error',
    'jsdoc/require-returns': 'error',
    'jsdoc/require-returns-type': 'error',
    'jsdoc/check-param-names': 'error',
    'jsdoc/match-description': ['error', {
      matchDescription: '^(?![\\s\\S]*\\bPure\\b)[\\s\\S]*$',
      message: 'Do not say a function is pure. Describe what it does.',
    }],

    // ─── Style ─────────────────────────────────────────────────────────────
    '@stylistic/indent': ['error', 2],
    '@stylistic/semi': ['error', 'never', { beforeStatementContinuationChars: 'never' }],
    '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
    'no-unexpected-multiline': 'error',
  },
}

/**
 * Apps Script projects: server `.js` files and the `<script>` blocks in `.html` files.
 * Every server file shares one global scope, so a function defined in one file and called from another
 * (or by a trigger, or by `google.script.run`) is neither undefined nor unused.
 * @type {import('eslint').Linter.Config[]}
 */
export const appsScript = [
  { name: 'opal-advisors/ignores', ignores: ['node_modules/**', 'test/**', 'playwright/**', 'playwright-report/**', 'test-results/**', '*.config.*', '*.test.js'] },
  {
    ...base,
    name: 'opal-advisors/apps-script-server',
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.es2021 } },
    rules: {
      ...base.rules,
      'no-undef': 'off',
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used' }],
      'no-restricted-globals': ['error', ...V8_MISSING_GLOBALS],
      'no-restricted-syntax': ['error', ...CLEVER_SYNTAX, ...V8_MISSING_SYNTAX],
    },
  },
  {
    ...base,
    name: 'opal-advisors/apps-script-html',
    files: ['**/*.html'],
    plugins: { ...base.plugins, html },
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, google: 'readonly' } },
    rules: { ...base.rules, 'no-undef': 'off', 'no-unused-vars': ['error', { vars: 'local', args: 'after-used' }] },
  },
]

/**
 * Bun services: ES modules.
 * @type {import('eslint').Linter.Config[]}
 */
export const bun = [
  { name: 'opal-advisors/ignores', ignores: ['node_modules/**'] },
  {
    ...base,
    name: 'opal-advisors/bun',
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, Bun: 'readonly' } },
    rules: {
      ...base.rules,
      'jsdoc/require-jsdoc': ['error', { publicOnly: true, require: { FunctionDeclaration: true, ArrowFunctionExpression: true, FunctionExpression: true } }],
    },
  },
]
