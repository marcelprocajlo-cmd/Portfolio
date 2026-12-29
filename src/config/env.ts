/**
 * Reads a required environment variable. Credentials are never hard-coded:
 * export them in your shell locally; CI passes them from GitHub Actions secrets.
 */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See "Running the tests" in README.md.`);
  }
  return value;
}
