import { rewrite } from "@vercel/functions";
import { apiOrigin } from "./api-origin.mjs";

export const config = { matcher: ["/api/:path*", "/rss.xml"] };

export default function middleware(request: Request) {
  const incoming = new URL(request.url);
  const target = new URL(apiOrigin(process.env.VITE_API_BASE_URL, true));
  if (target.origin === incoming.origin) {
    return new Response("Invalid backend origin", { status: 503 });
  }
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  return rewrite(target);
}
