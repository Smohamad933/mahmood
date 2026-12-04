import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// سرور توسعه برای پیش‌نمایش زنده روی 0.0.0.0 سرو می‌شود و
// درخواست‌های host پیش‌نمایش را می‌پذیرد.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    // آدرس پایهٔ API نسبی است (/api/v1)؛ در توسعه به بک‌اند محلی پروکسی می‌شود
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
