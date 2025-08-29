import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()], // ✅ 加上 Vue 插件
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
//        rewrite: (path) => path.replace(/^\/api/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            console.log('📡 代理请求到:', proxyReq.method, proxyReq.path) 
          })
          proxy.on('error', (err) => {
            console.error('🔥 代理错误:', err)
          })
        }
      }
    }
  }
})
