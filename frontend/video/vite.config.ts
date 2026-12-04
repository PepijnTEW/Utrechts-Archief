import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from "vite-plugin-svgr";
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    svgr({ include: "**/*.svg?react" }),
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    proxy: {
      "/info-points": {
        target: "http://localhost:8082",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:8082",
        changeOrigin: true,
      },
    },
  },
})
