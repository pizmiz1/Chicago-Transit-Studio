import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/cta/ridership": {
        target: "https://data.cityofchicago.org",
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL(path, "http://localhost");
          url.pathname = "/resource/5neh-572f.json";

          return `${url.pathname}${url.search}`;
        },
      },
      "/api/cta/stations": {
        target: "https://data.cityofchicago.org",
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL(path, "http://localhost");
          url.pathname = "/resource/8pix-ypme.json";

          return `${url.pathname}${url.search}`;
        },
      },
      "/api/cta/alerts": {
        target: "https://lapi.transitchicago.com",
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL(path, "http://localhost");
          url.pathname = "/api/1.0/alerts.aspx";
          url.searchParams.set("outputType", "JSON");
          return `${url.pathname}${url.search}`;
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "/src/styles/variables" as *; @use "/src/styles/mixins" as *;`,
      },
    },
  },
});
