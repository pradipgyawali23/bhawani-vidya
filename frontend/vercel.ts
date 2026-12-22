import { apiOrigin } from "./api-origin.mjs";

const backend = apiOrigin(process.env.VITE_API_BASE_URL, true);

export const config = {
  framework: "vite",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: backend + "/api/:path*" },
    { source: "/rss.xml", destination: backend + "/rss.xml" },
    { source: "/(.*)", destination: "/index.html" },
  ],
};
