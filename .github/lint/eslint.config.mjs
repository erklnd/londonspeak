// Koodikontroll: ainult reeglid, mis leiavad päris vigu. Stiili ei kontrolli. Käib GitHub Actionsis enne teste.
// Käsitsi: npm i --prefix .github/lint --no-save --no-package-lock eslint@10 globals@17 && .github/lint/node_modules/.bin/eslint -c .github/lint/eslint.config.mjs .
// 'no-undef' on väljas: failid jagavad muutujaid <script> siltide kaudu ja reegel annaks ainult valehäireid.
import globals from 'globals';
const g = { ...globals.browser, ...globals.node, ...globals.serviceworker };
const on = ['no-dupe-keys', 'no-dupe-args', 'no-dupe-else-if', 'no-dupe-class-members', 'no-duplicate-case', 'no-unreachable', 'no-const-assign',
  'no-func-assign', 'no-import-assign', 'no-class-assign', 'no-self-assign', 'no-self-compare', 'no-unsafe-finally', 'no-unsafe-negation', 'use-isnan',
  'valid-typeof', 'no-invalid-regexp', 'no-loss-of-precision', 'no-this-before-super', 'constructor-super', 'getter-return', 'no-setter-return',
  'no-sparse-arrays', 'no-obj-calls', 'no-compare-neg-zero'];
const rules = Object.fromEntries(on.map((r) => [r, 'error']));
const set = (ext, sourceType) => ({ files: [`**/*.${ext}`], languageOptions: { sourceType, globals: g }, linterOptions: { reportUnusedDisableDirectives: 'off' }, rules });
export default [
  { ignores: ['**/node_modules/**', '**/vendor/**', '**/*.min.js', '**/dist-web/**', '**/_expo/**'] },
  set('js', 'script'), set('mjs', 'module'), set('cjs', 'commonjs'),
];
