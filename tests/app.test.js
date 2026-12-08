import { afterEach, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const appSrc = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

afterEach(() => {
  vi.restoreAllMocks();
});

it('never removes integrity verification when dependency loading fails', async () => {
  const attempts = [];
  vi.spyOn(document.head, 'appendChild').mockImplementation((script) => {
    attempts.push({ src: script.src, integrity: script.integrity });
    queueMicrotask(() => script.dispatchEvent(new Event('error')));
    return script;
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});

  const runApp = new Function('BlogTheme', appSrc);
  runApp({ initTheme: vi.fn() });

  await vi.waitFor(() => {
    expect(error).toHaveBeenCalledWith('Failed to load dependencies:', expect.any(Error));
  });
  expect(attempts.length).toBeGreaterThan(0);
  for (const attempt of attempts) {
    expect(attempt.integrity).toEqual(expect.stringMatching(/^sha384-/));
  }
});
