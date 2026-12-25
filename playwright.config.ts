import { defineConfig } from '@playwright/test'

const port = 4173
const baseURL = `http://localhost:${port}`

// `WSM_TARGET=cloudflare` runs the same tests on the files of cloudflare/build.mjs: one simulator
// for each host.
const onCloudflare = process.env.WSM_TARGET === 'cloudflare'
const simulator = (config: string, sitePort: number) => ({
  command: `cloudflare/node_modules/.bin/wrangler dev --config cloudflare/${config} --port ${sitePort} --inspector-port 0 --var WSM_ANALYTICS_HOST:http://127.0.0.1:9`,
  url: `http://localhost:${sitePort}/health`,
  reuseExistingServer: !process.env.CI,
  env: { WRANGLER_SEND_METRICS: 'false' },
})

// Runs against the production build: `bun run build` first.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    // CI and sandboxes provide their own Chromium.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: onCloudflare
    ? [simulator('www.jsonc', port), simulator('ui.jsonc', port + 1)]
    : {
        command: 'bun .output/server/index.mjs',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        // No Telegram credentials: the contact API must never reach the network.
        env: {
          PORT: String(port),
          NITRO_PORT: String(port),
          NUXT_TELEGRAM_BOT_TOKEN: '',
          // The UI host on loopback: Chromium resolves every *.localhost name to it.
          NUXT_PUBLIC_UI_SITE_URL: `http://ui.localhost:${port}`,
        },
      },
})
