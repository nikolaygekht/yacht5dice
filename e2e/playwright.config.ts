import { defineConfig, devices } from '@playwright/test';

// The built site is served from a sub-path, not the root: our website's path is still open
// (BUILD-PLAN §3.4, §7), so the build must not assume one.
// Not Vite's default 4173: Windows (Hyper-V / WinNAT) reserves blocks of ports, and on one of our
// machines 4173 fell inside one (`netsh interface ipv4 show excludedportrange protocol=tcp`).
// 6173 is outside those blocks and outside Vite's dev ports (5173 and up).
const port = 6173;
const path = '/games/yacht/';

// The two reference layouts (D-002) in the two tested engines (D-008).
const sizes = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};
const engines = {
  chromium: devices['Desktop Chrome'],
  webkit: devices['Desktop Safari'],
};

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  // Reduced motion everywhere: the dice do not wait to land (D-059), so whole matches play as fast as
  // before; roll.spec.ts turns the motion on for itself.
  use: { baseURL: `http://localhost:${port}${path}`, reducedMotion: 'reduce' },
  // The roll's motion (roll.spec.ts) runs after everything else, in projects of its own: real
  // animations in WebKit, drawn in software on Windows, slowed the specs beside them past their
  // timeouts (step 030).
  projects: Object.entries(engines).flatMap(([engine, device]) =>
    Object.entries(sizes).flatMap(([size, viewport]) => [
      { name: `${engine}-${size}`, use: { ...device, viewport }, testIgnore: /roll\.spec\.ts/ },
      {
        name: `${engine}-${size}-motion`,
        use: { ...device, viewport },
        testMatch: /roll\.spec\.ts/,
        dependencies: Object.keys(engines).flatMap((e) => Object.keys(sizes).map((s) => `${e}-${s}`)),
      },
    ]),
  ),
  webServer: {
    command: `npx vite preview --base ${path} --port ${port} --strictPort`,
    cwd: '../app',
    url: `http://localhost:${port}${path}`,
    reuseExistingServer: false,
  },
});
