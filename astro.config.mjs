// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages 주소: https://righanlefe.github.io/jeju-now/
// 나중에 now.jejugo.net 같은 도메인을 연결하면 SITE_URL만 바꾸고 BASE_PATH를 '/'로 (README 참고)
export default defineConfig({
  site: process.env.SITE_URL || 'https://righanlefe.github.io',
  base: process.env.BASE_PATH || '/jeju-now',
  trailingSlash: 'ignore',
});
