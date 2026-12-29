# QA Portfolio – Marcel Procajło

[![Playwright tests](https://github.com/marcelprocajlo-cmd/Portfolio/actions/workflows/playwright.yml/badge.svg)](https://github.com/marcelprocajlo-cmd/Portfolio/actions/workflows/playwright.yml)

Software tester focused on web and mobile applications. Day to day I write Playwright tests, test APIs, check
applications on different platforms with emulators and Chrome DevTools, and work with AI tools (Claude) while
building my own test framework.

This repository has two parts:

| Part | What it shows |
|---|---|
| [`tests/`](tests), [`src/`](src) | **Demo automation**: a Playwright + TypeScript suite (UI + API) against public practice apps, run in GitHub Actions |
| [`manual-testing/`](manual-testing) | **Manual testing artifacts**: test plan, test cases, bug reports, API and SQL test cases (written in Polish) |

> **Demo notice.** All automated tests here run against public practice applications
> ([Sauce Demo](https://www.saucedemo.com) and [Restful Booker](https://restful-booker.herokuapp.com)).
> No code, data or addresses from any employer are included.

---

## Demo automation (Playwright + TypeScript)

### What is covered

**UI – Sauce Demo** (`tests/ui`, 16 tests)

- Login: valid user, locked-out user, wrong password, empty username, opening a protected page without a session, logout
- Product list: sorting by price (both directions) and by name, cart badge after add/remove, cart contents after navigation
- Checkout: order summary consistency (item total = sum of line prices, total = item total + tax), completed order,
  required-field validation for each customer field (data-driven)

**API – Restful Booker** (`tests/api`, 12 tests)

- Booking CRUD: create, read, search by guest name, full update (PUT), partial update (PATCH), delete
- Authorization: write operations without a token return 403 and leave the data unchanged
- Negative cases: unknown and non-numeric ids, invalid credentials, malformed JSON body
- One known defect of the demo API (missing required fields returns 500 instead of 400) is kept as a test marked
  with `test.fail()`: the assertion still expects 400, and the test will start failing as soon as the API is fixed

### Project structure

```
.github/workflows/playwright.yml   CI: type check, tests, HTML report as artifact
playwright.config.ts               two projects: "ui" (Chromium) and "api" (no browser)
src/
  pages/        page objects: LoginPage, InventoryPage, CartPage, CheckoutPage (+ price helpers)
  fixtures/     test.extend fixtures: page objects, logged-in session, API client, auth token, self-cleaning booking
  api/          BookingClient – thin wrapper over the Restful Booker endpoints
  data/         test data builder (unique booking per test)
  config/       requireEnv() – credentials only from environment variables
tests/
  ui/           login, inventory, checkout specs
  api/          booking API spec
scripts/
  ci-summary.mjs  GitHub job summary from the Playwright JSON report
manual-testing/ manual QA artifacts (see below)
```

### Running the tests

Requirements: Node.js 20+.

```bash
npm ci
npx playwright install chromium
```

Credentials are not stored in the repository. Both apps publish their demo credentials on their own pages
(the Sauce Demo login page and the Restful Booker API docs). Export them before running:

```bash
export SAUCE_DEMO_PASSWORD=...        # shown on https://www.saucedemo.com
export RESTFUL_BOOKER_USERNAME=...    # listed in https://restful-booker.herokuapp.com/apidoc
export RESTFUL_BOOKER_PASSWORD=...
```

```bash
npm test                          # everything
npm run test:ui                   # UI only
npm run test:api                  # API only
npx playwright test --grep @api   # by tag (@demo, @ui, @api)
npm run report                    # open the last HTML report
npm run typecheck
```

A missing variable stops the run with a clear message instead of failing later on a login screen.

### CI

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) runs on pushes to `main`, on pull requests
and manually. It installs dependencies, type-checks, runs both projects and uploads:

- `playwright-report` – the HTML report (always, kept 14 days),
- `test-results` – traces, screenshots and videos of failed tests (on failure, kept 7 days).

It also writes a **job summary** on the run page ([`scripts/ci-summary.mjs`](scripts/ci-summary.mjs)): counts of
passed / failed / flaky / skipped tests, the list of failed and flaky tests, and known defects marked with
`test.fail()`. If the JSON report is missing or unreadable, the step fails instead of showing an empty, "green" result.

The report is published only as a build artifact; GitHub Pages is not used. The credentials are read from
repository secrets `SAUCE_DEMO_PASSWORD`, `RESTFUL_BOOKER_USERNAME` and `RESTFUL_BOOKER_PASSWORD`.

### Technical decisions

- **Locators.** Sauce Demo exposes `data-test` attributes, so `testIdAttribute` is set to `data-test` and tests use
  `getByTestId()`. Product cards are found by their visible name and buttons by role and accessible name
  (`getByRole('button', { name: 'Add to cart' })`), so tests read like the UI and do not depend on CSS or DOM order.
- **No fixed waits.** There is no `waitForTimeout`; every check uses web-first assertions (`toHaveText`,
  `toHaveURL`, `toBeHidden`), which retry until the condition is met.
- **Fixtures over hooks.** Page objects, the logged-in session, the API client, the auth token and test bookings
  are Playwright fixtures. A test asks only for what it needs, and setup/teardown lives in one place.
- **Independent, parallel tests.** Every test gets a fresh browser context or its own booking. Bookings use a
  unique last name, so parallel runs do not see each other's data, and the `booking` fixture deletes what it created.
- **Money compared in cents.** Prices are parsed and compared as integers to avoid floating-point drift.
- **API tests assert full bodies.** Responses are compared with `toEqual` against the data that was sent, not
  only status codes.
- **Known defects stay visible.** A bug in the system under test is marked with `test.fail()` and a reason,
  instead of changing the expected value to match the bug.
- **Retries only in CI** (one retry); a test that passes on retry is still reported as flaky.
- **Artifacts on failure only**: trace, screenshot and video are kept for failing tests.

---

## Manual testing artifacts

Folder [`manual-testing/`](manual-testing), written in Polish:

| Folder | Content |
|---|---|
| [`test-cases/`](manual-testing/test-cases) | Test plan in TestLink (screenshot) and edge-case test cases: double-click on payment, special characters and long input, network loss during async loading |
| [`bug-reports/`](manual-testing/bug-reports) | Two bug reports from my Jira (Sauce Demo, Automation Exercise) with steps, expected/actual result, environment and console logs |
| [`api-testing/`](manual-testing/api-testing) | Negative API test cases for Postman (malformed JSON, wrong data type, invalid path parameter) and how to run the shared Postman collection |
| [`sql/`](manual-testing/sql) | SQL test cases with setup scripts and screenshots from db<>fiddle: cascade delete, failed update leaving data unchanged, unique constraint |

The malformed-JSON case (API-TC-01) is also automated in `tests/api`.

---

## Skills from commercial work (described, not published)

The work below was done for employers. Its code, data and infrastructure are private and **nothing from it is
included in this repository**. It is described here only in general terms.

### Stabilizing a nightly E2E pipeline (CI/CD QA bot)

Manual and automation testing with AI tools in an e-commerce platform company. Part of the work was improving an
existing automated test bot: a Playwright + TypeScript end-to-end suite that runs every night and on pull requests
in GitHub Actions against test shops started in Docker.

- **Root-cause fixes of failing and flaky E2E tests** instead of extra retries: stable selectors, waiting for a
  concrete state (an enabled button, a loaded element, a finished verification) instead of fixed delays, and
  tolerating states left behind by an interrupted earlier attempt.
- **Test isolation for parallel runs**: separate test accounts and data per spec group, so tests that run in
  parallel do not interfere; artifacts kept for every parallel group.
- **CI orchestration**: matrix jobs over several product versions, sequencing of jobs that share one external
  resource, a health check before the upgrade scenario, keeping expectations aligned with the main branch of the
  tested modules.
- **Test environment**: Docker-based shops exposed through temporary tunnels, with detection of an expired tunnel
  instead of reusing it, and restricted outbound network access during tests.
- **Reporting**: test results merged into one standard report format and posted as a summary, with a dry-run mode
  that writes the messages to artifacts instead of sending them, and an alert when a run produced no results.
- **Way of working**: small, separately reviewable fix branches with descriptive commit messages and a change log
  kept step by step.

Day to day in the same role: functional and exploratory testing, building the structure of test modules, testing
from pull requests and Jira tickets, setting up test shops, data validation, working with developers on reproducing
and solving problems.

The job summary in this repository's CI (`scripts/ci-summary.mjs`) is an independent, small example of the same
idea: a report that says clearly what failed, what is flaky, and when there are no results at all.

### QA framework driven by an AI agent

A test framework I build at work with Claude Code: from a ticket and its merge request to a test plan, UI tests in
Playwright, mobile tests in Maestro on an Android emulator, API checks, log checks and a report. The AI agent works
behind hooks that block reading secret files, allow only read-only operations on production and require my approval
before anything is posted outside (bug reports, comments, messages).

---

## How I work with AI

I use Claude (Claude Code) as a working tool, not as a replacement for checking results:

- **Test design** – drafting scenarios and edge cases from requirements, which I then review and trim.
- **Writing and fixing automation** – generating page objects, fixtures and specs, investigating failing tests from
  traces and logs, then running and correcting them against the real application. The demo suite in this
  repository was written this way with Claude Code; every expected value was checked against the live demo apps
  before it went into an assertion.
- **Live browser exploration** – letting the agent drive a browser to reproduce a problem and collect evidence.
- **Guardrails** – no secrets in prompts or code, read-only access where data matters, and a human approval step
  before anything leaves the machine. A result is PASS/FAIL only when a step was executed and there is evidence
  (screenshot, test result, log).

## Contact

- LinkedIn: [Marcel Procajło](https://www.linkedin.com/in/marcel-procaj%C5%82o-2a9946356/)
- Email: marcel.procajlo@gmail.com
