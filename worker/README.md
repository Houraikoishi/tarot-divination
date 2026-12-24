# Moonlit Tarot AI Worker

这个 Worker 使用 Cloudflare Workers AI 生成塔罗解读，前端失败时会回退到本地规则解读。

## 部署

1. 在 Cloudflare 创建 Worker 项目。
2. 将 `wrangler.toml.example` 复制为 `wrangler.toml`。
3. 确认 Worker 已绑定 Workers AI，绑定名为 `AI`。
4. 将 `ALLOWED_ORIGIN` 改成实际的 GitHub Pages 地址。
5. 在 `worker/` 目录执行 `npx wrangler secret put DIVINATION_CODE`，输入你自己的神秘代码。
6. 执行 `npx wrangler deploy`，然后把 Worker URL 填入项目根目录的 `worker-config.js`。

## 当前保护措施

- 每个 Worker 实例、每个客户端每天最多 5 次调用；
- 单次问题最多 240 字；
- 单次最多 1200 个输出 token；
- 前端请求超时 20 秒；
- 不自动重试，避免重复消耗模型额度；
- Worker 失败时回退本地规则解读。

当前次数限制是 Worker 实例内的低频保护。若以后公开给更多人使用，应改为 Durable Object、D1 或 Cloudflare Rate Limiting 做集中计数。
