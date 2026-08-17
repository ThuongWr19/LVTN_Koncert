import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
    plugins: [
        react(), 
        tailwindcss(),
        nodePolyfills({
            globals: {
                Buffer: true,
                global: true,
            },
        })
    ],
    //   server.hmr.overlay: false
    server: { hmr: { overlay: false }, allowedHosts: true },
    define: {
        "global": "window",
        "buffer": "window.Buffer",
    }
});
