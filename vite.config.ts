import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Variables lisibles par le navigateur (ancien préfixe Next.js conservé : le code existant les utilise telles quelles)
const PUBLIC_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  "NEXT_PUBLIC_REALTIME_SSE",
  "NEXT_PUBLIC_VERCEL_ENV",
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "NEXT_PUBLIC_");
  const define: Record<string, string> = {};
  for (const k of PUBLIC_KEYS) define[`process.env.${k}`] = JSON.stringify(env[k] || process.env[k] || "") || "undefined";

  return {
    plugins: [react(), tailwindcss()],
    define,
    resolve: {
      alias: {
        "@": here("./src"),
        "next/link": here("./src/shims/next-link.tsx"),
        "next/navigation": here("./src/shims/next-navigation.ts"),
        "next/dynamic": here("./src/shims/next-dynamic.tsx"),
      },
    },
    server: {
      port: 5173,
      proxy: { "/api": { target: "http://localhost:3000", changeOrigin: false } },
    },
    build: { outDir: "dist", sourcemap: false },
  };
});
