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
  use: { baseURL: `http://localhost:${port}${path}` },
  projects: Object.entries(engines).flatMap(([engine, device]) =>
    Object.entries(sizes).map(([size, viewport]) => ({
      name: `${engine}-${size}`,
      use: { ...device, viewport },
    })),
  ),
  webServer: {
    command: `npx vite preview --base ${path} --port ${port} --strictPort`,
    cwd: '../app',
    url: `http://localhost:${port}${path}`,
    reuseExistingServer: false,
  },
});
