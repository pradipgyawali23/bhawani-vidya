import { loadEnv } from "vite";
import { existsSync, readFileSync } from "node:fs";
const settingsPath = new URL("../local-settings.json", import.meta.url);
const settings = existsSync(settingsPath)
  ? JSON.parse(readFileSync(settingsPath, "utf8"))
  : {};
export default ({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "SCHOOL_");
  const api = "http://127.0.0.1:" + (env.SCHOOL_BACKEND_PORT || settings.web || 8035);
  return {
    server: {
      port: Number(env.SCHOOL_FRONTEND_PORT || settings.vite || 5175),
      strictPort: true,
      proxy: { "/rss.xml": api, "/api": api },
    },
  };
};
