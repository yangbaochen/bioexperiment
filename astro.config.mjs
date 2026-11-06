// @ts-check
import { defineConfig } from 'astro/config';

// 纯静态站点，无后端、无数据库、无登录
// https://astro.build/config
export default defineConfig({
  output: 'static',
});
