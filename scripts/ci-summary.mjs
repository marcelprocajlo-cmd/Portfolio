#!/usr/bin/env node
// Turns Playwright's JSON report into a short Markdown summary.
// In GitHub Actions it is appended to the job summary page; locally it is printed.
// Usage: node scripts/ci-summary.mjs [reports/results.json]
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'reports/results.json';
const target = process.env.GITHUB_STEP_SUMMARY;
const write = (markdown) => (target ? appendFileSync(target, markdown) : process.stdout.write(markdown));

// A missing or unreadable report must not look like a green run.
if (!existsSync(file)) {
  write(`## Playwright results\n\n:warning: No report found at \`${file}\` - the test step produced no results.\n`);
  process.exit(1);
}

let report;
try {
  report = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  write(`## Playwright results\n\n:warning: Report \`${file}\` could not be parsed: ${error.message}\n`);
  process.exit(1);
}

/** Flattens nested suites into { title, project, status, expectedStatus } per test. */
function collectTests(suites, path = []) {
  return suites.flatMap((suite) => {
    const titles = suite.title ? [...path, suite.title] : path;
    const own = (suite.specs ?? []).flatMap((spec) =>
      spec.tests.map((test) => ({
        title: [...titles.slice(1), spec.title].join(' › '),
        project: test.projectName,
        status: test.status, // expected | unexpected | flaky | skipped
        expectedStatus: test.expectedStatus,
      })),
    );
    return [...own, ...collectTests(suite.suites ?? [], titles)];
  });
}

const tests = collectTests(report.suites ?? []);
const count = (status) => tests.filter((test) => test.status === status).length;
const failed = tests.filter((test) => test.status === 'unexpected');
const flaky = tests.filter((test) => test.status === 'flaky');
const knownDefects = tests.filter((test) => test.expectedStatus === 'failed' && test.status === 'expected');
const seconds = Math.round((report.stats?.duration ?? 0) / 1000);

const lines = [
  `## Playwright results ${failed.length ? ':x:' : ':white_check_mark:'}`,
  '',
  '| Passed | Failed | Flaky | Skipped | Duration |',
  '|---:|---:|---:|---:|---:|',
  `| ${count('expected')} | ${failed.length} | ${flaky.length} | ${count('skipped')} | ${seconds}s |`,
  '',
];

const list = (heading, items) => {
  if (!items.length) return;
  lines.push(`### ${heading}`, '', ...items.map((test) => `- \`[${test.project}]\` ${test.title}`), '');
};
list('Failed', failed);
list('Flaky (passed on retry)', flaky);
list('Known defects (marked with test.fail, still failing as expected)', knownDefects);

lines.push('Full HTML report: artifact `playwright-report` of this run.', '');
write(lines.join('\n'));
