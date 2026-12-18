# Playwright tests

Tests for the [Practice Software Testing](https://practicesoftwaretesting.com) shop. They run in Chromium.

## Suites

| Suite | Run it |
| --- | --- |
| smoke | `npm run test:smoke` |
| regression | `npm run test:regression` |
| both | `npm test` |

`npm test` runs every test once. `@ui` means the test only touches the website. `@api` means it only touches the API. `@api-ui` means it touches both.

## Setup

Node comes from `.nvmrc` (26).

```bash
npm ci
npx playwright install chromium
cp .env.example .env
```

`WEBSITE_URL` and `API_URL` are already set in `.env.example`. A missing value fails before the browser opens.

## GitHub Actions

Smoke, Regression, and Full are started by hand from the Actions tab. A push does not start them. A Dependabot pull request starts Full.

- **Smoke** runs the smoke suite.
- **Regression** runs the regression suite.
- **Full** runs smoke, then regression. Regression starts only after smoke passes.

## Reports

`npm run show-html-report` opens the last local HTML report. Actions uploads an HTML report as an artifact.
