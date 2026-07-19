import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  Response.json({
    googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
