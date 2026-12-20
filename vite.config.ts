import {defineConfig} from 'vite'
export default defineConfig({
  build:{target:'chrome120',assetsInlineLimit:0,modulePreload:false,rollupOptions:{input:'popup.html'}},
  esbuild:{jsx:'automatic'},
})
