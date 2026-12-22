import { loadEnv } from "vite";
import { apiOrigin } from "./api-origin.mjs";

export default ({ mode }) => {
  const envDir = import.meta.dirname;
  const env = loadEnv(mode, envDir, ["VITE_", "SCHOOL_FRONTEND_PORT"]);
  const deployed = process.env.VERCEL === "1" || env.VITE_APP_ENV !== "development";
  const api = apiOrigin(env.VITE_API_BASE_URL, deployed);
  const port = Number(env.SCHOOL_FRONTEND_PORT || 5175);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid SCHOOL_FRONTEND_PORT");
  if (!["development", "preview", "staging", "production"].includes(env.VITE_APP_ENV) ||
      (deployed && env.VITE_APP_ENV === "development"))
    throw new Error("Set VITE_APP_ENV for this deployment");
  if (!env.VITE_APP_NAME?.trim() || /[<>]/.test(env.VITE_APP_NAME))
    throw new Error("Set VITE_APP_NAME to a plain text name");
  const proxy = { "/rss.xml": api, "/api": api };
  return {
    envDir,
    envPrefix: ["VITE_APP_NAME", "VITE_APP_ENV", "VITE_API_BASE_URL"],
    server: { port, strictPort: true, proxy },
    preview: { proxy },
  };
};
