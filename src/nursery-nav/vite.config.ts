import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import viteTsconfigPaths from 'vite-tsconfig-paths'

// Vercel answers unknown addresses with 404.html and the status 404. The app then shows its own "not found" page.
function create404Page(): Plugin {
    let outDir: string
    return {
        name: 'create-404-page',
        apply: 'build',
        configResolved(config) {
            outDir = resolve(config.root, config.build.outDir)
        },
        closeBundle() {
            copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
        }
    }
}

export default defineConfig({
    // depending on your application, base can also be "/"
    base: '/',
    plugins: [react({ jsxImportSource: '@emotion/react' }), viteTsconfigPaths(), create404Page()],
    server: {
        // this ensures that the browser opens upon server start
        open: true,
        // this sets a default port to 3000  
        port: 3001,
    },
    preview: {
        port: 3001
    }
})