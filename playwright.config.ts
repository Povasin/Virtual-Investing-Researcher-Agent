import {defineConfig} from '@playwright/test';
const port=process.env.VIRA_E2E_PORT||'4173';
const externalURL=process.env.VIRA_E2E_URL;
const baseURL=externalURL||'http://127.0.0.1:'+port;
export default defineConfig({
 testDir:'tests/e2e',testMatch:'**/*.spec.ts',workers:1,
 use:{baseURL,browserName:'chromium',viewport:{width:1440,height:900}},
 webServer:externalURL?undefined:{command:'node node_modules/vite/bin/vite.js preview apps/web --host 127.0.0.1 --port '+port+' --strictPort',url:baseURL,reuseExistingServer:!process.env.CI,timeout:30000}
});
