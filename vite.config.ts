/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Percorsi relativi: la build funziona sia in locale sia su GitHub Pages
  // (lucabruno91.github.io/poker-tracker/); il routing è tutto nell'hash.
  base: "./",
  plugins: [
    react(),
    // App installabile e usabile offline. Il service worker precarica tutta la
    // build (anche font e worker) e non fa richieste verso terzi. Aggiornamento
    // "prompt": dopo un deploy l'app chiede di ricaricare (UpdatePrompt).
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "Poker Session Tracker",
        short_name: "Poker Tracker",
        description: "Analisi dopo la sessione delle hand history di PokerStars. I dati restano nel browser.",
        lang: "it",
        // Relativi al manifest: /poker-tracker/ su GitHub Pages, / in locale.
        id: "./",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#14181c",
        background_color: "#14181c",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Solo woff2 tra i font: i browser con service worker non scaricano i woff.
        // Icone e manifest si aggiungono da sé (includeAssets e manifest.icons).
        globPatterns: ["**/*.{js,css,html,woff2}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx", "src/**/*.test.ts"],
    environment: "node",
  },
});
