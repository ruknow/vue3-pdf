import { fileURLToPath, URL } from 'node:url'

import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
    build: {
        lib: {
            entry: './src/index.js',
            name: 'Vue3PDF',
            fileName: (format) => `index.${format}.js`
        },
        cssCodeSplit: false,
        rollupOptions: {
            external: ['vue', 'pdfjs-dist', '@tato30/vue-pdf'],
            output: {
                exports: 'named',
                globals: {
                    'vue': 'vue',
                    'pdfjs-dist': 'PDFJS',
                    '@tato30/vue-pdf': 'VuePDF'
                },
                assetFileNames: (assetInfo) => {
                    if (assetInfo.name.endsWith('.css')) {
                        return 'style.css';
                    }
                    return assetInfo.name;
                },
            },
        },
    }
})
