# @opal-advisors/eslint-config

Opal Advisors' shared ESLint rules. They check the conventions that otherwise get caught in PR review: full variable names, no clever syntax, complete doc comments, and the team style.

## Layers

- `base`: rules for any JavaScript, whatever it runs on.
- `appsScript`: `base` plus Apps Script: server `.js` files share one global scope, `<script>` blocks in `.html` files are linted, and globals the [V8 runtime](https://developers.google.com/apps-script/guides/v8-runtime) lacks (`setTimeout`, `fetch`, `URL`, `atob` and others) are errors that name the Apps Script replacement.
- `bun`: `base` plus ES modules, and a doc comment on every exported function.

Doc comments are required only on exports. Any doc comment that exists must list its params and return value.

## Use

```sh
bun add -d eslint github:Opal-Advisors/eslint-config
```

`eslint.config.mjs`:

```js
import { appsScript } from '@opal-advisors/eslint-config'

export default appsScript
```

In an Apps Script repo, add `eslint.config.mjs` and `eslint-suppressions.json` to `.claspignore`.

## Existing code

Run `bunx eslint --suppress-all .` once to record today's errors in `eslint-suppressions.json`. After that, `bunx eslint .` fails only on new errors. Run `bunx eslint --prune-suppressions .` after fixing old ones so the baseline shrinks.
