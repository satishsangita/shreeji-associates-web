import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../types/router";

export const trpc = createTRPCReact<AppRouter>();

// Use VITE_API_URL env variable if set (for production on Vercel),
// otherwise fall back to relative /api/trpc (for local dev with Vite proxy)
const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return `${import.meta.env.VITE_API_URL}/api/trpc`;
  }
  return "/api/trpc";
};

export function createTRPCClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: getBaseUrl(),
        transformer: superjson,
      }),
    ],
  });
}
