# FousMail

基于 Cloudflare Workers（D1 / KV / R2 / Durable Objects / Workers AI / Email Routing）的多域名自托管邮箱平台。

## 目录结构

- `mail-vue/` — 前端 Webmail 与管理控制台（Vue 3 + Vite + Pinia + Element Plus）
- `mail-worker/` — Cloudflare Worker 后端、邮件入站处理、WebSocket 实时推送与定时任务（Hono + Drizzle ORM）

## 本地开发与预览

```bash
# 前端连接线上 API 预览
pnpm --dir mail-vue run remote

# 生产构建（输出至 mail-worker/dist）
pnpm --dir mail-vue run build
```
