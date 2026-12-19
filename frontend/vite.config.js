import { readFileSync } from "node:fs";
const settings = JSON.parse(readFileSync(new URL("../local-settings.json", import.meta.url), "utf8"));
const api = "http://127.0.0.1:" + settings.web;
export default {
  server: {
    port: settings.vite,
    strictPort: true,
    proxy: { "/rss.xml": api, "/api": api },
  },
};
