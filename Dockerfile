# ===== 构建阶段 =====
FROM node:22-alpine AS builder

WORKDIR /app

# 限制 Node 内存以防止服务器 OOM
ENV NODE_OPTIONS="--max-old-space-size=512"
ENV NEXT_TELEMETRY_DISABLED=1

# 安装所有依赖（含 devDependencies，构建需要）
COPY package.json package-lock.json ./
RUN npm ci

# 复制源码
COPY . .

# 生成 Prisma Client 并构建 Next.js（standalone 输出）
RUN npx prisma generate && npm run build

# ===== 运行阶段 =====
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# standalone 模式下，Next.js 会把所有运行时依赖打包到 .next/standalone
# 只需要复制 standalone 产物 + 静态资源 + Prisma schema
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

# standalone 产物里已包含 prisma client，无需重新生成
# 但 sqlite 驱动需要原生二进制，确认一下
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

EXPOSE 3000

# 健康检查：每 30s 探测一次，3 次失败标记为 unhealthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:3000/ || exit 1

# standalone 模式用 node server.js 启动，无需 npm start
CMD ["node", "server.js"]
