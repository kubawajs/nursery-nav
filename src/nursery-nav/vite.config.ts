import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteTsconfigPaths from 'vite-tsconfig-paths'
import { places, prerender } from './prerender/plugin'

const dataFolder = resolve(__dirname, '../../data')

export default defineConfig({
    // depending on your application, base can also be "/"
    base: '/',
    plugins: [react({ jsxImportSource: '@emotion/react' }), viteTsconfigPaths(), places(dataFolder), prerender(dataFolder)],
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
