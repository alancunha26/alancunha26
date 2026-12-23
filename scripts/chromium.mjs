import { existsSync } from 'node:fs';

/** The installed Chromium. Set CHROMIUM to use another one. */
export const executablePath = [process.env.CHROMIUM, '/usr/sbin/chromium', '/usr/bin/chromium'].find(
  (path) => path && existsSync(path),
);
if (!executablePath) {
  console.error('Chromium was not found. Set CHROMIUM to the path of a Chromium binary.');
  process.exit(1);
}
