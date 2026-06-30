# 📋 部署指南

项目：zlfx_time（刷题记录追踪系统）
服务器：47.100.174.98（阿里云轻量，2核2G）
SSH密钥：~/.ssh/aliyun_deploy
部署目录：/root/zlfx-time/
端口：3000

---

## 第一步：确认连接

```bash
ssh -o StrictHostKeyChecking=no -i ~/.ssh/aliyun_deploy root@47.100.174.98
```

---

## 第二步：同步代码文件

先 tar 打包本地项目（**注意排除项**），再 scp 到服务器：

```bash
cd /项目目录
tar -czf /tmp/zlfx-time.tar.gz \
  --exclude=node_modules \
  --exclude=.next \
  --exclude=.git \
  --exclude=data \
  --exclude=dev.db \
  --exclude=prisma/dev.db \
  --exclude=.workbuddy \
  .

scp -o StrictHostKeyChecking=no \
  -i ~/.ssh/aliyun_deploy \
  /tmp/zlfx-time.tar.gz \
  root@47.100.174.98:/root/zlfx-time/
```

---

## 第三步：解压并修复关键配置

```bash
# 解压覆盖
cd /root/zlfx-time
rm -rf src prisma next.config.mjs Dockerfile docker-compose.yml
tar -xzf zlfx-time.tar.gz && rm zlfx-time.tar.gz
chown -R root:root .

# ⚠️ 重要：修正 NEXTAUTH_URL 为公网 IP
sed -i 's|NEXTAUTH_URL=.*|NEXTAUTH_URL=http://47.100.174.98:3000|' .env.production
```

---

## 第四步：构建并启动

```bash
cd /root/zlfx-time
docker compose up -d --build
```

> ⏱ 构建耗时约 2-5 分钟（npm ci + next build）
>
> ⚠️ **如果构建卡死或 SSH 断连**（服务器仅 2GB 内存，Next.js 构建吃资源）：
> 1. 等 1-2 分钟
> 2. 让用户在阿里云控制台重启服务器
> 3. 重启后只需 `docker compose up -d`（不带 --build），使用已缓存的镜像

---

## 第五步：数据库迁移

```bash
# 解决新表（DailyGoal）未创建的问题
# 将 schema 复制到数据卷目录（否则容器内找不到）
cp /root/zlfx-time/prisma/schema.prisma /root/zlfx-time/data/

# 在容器内执行数据库迁移
docker exec zlfx-time npx prisma db push \
  --schema=/app/prisma/schema.prisma

# 验证容器日志
docker logs zlfx-time --tail 10
```

---

## 第六步：验证

```bash
# 检查容器状态
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'

# 访问测试
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000
# 应返回 307（重定向到登录页）
```

---

## ⚠️ 已知问题清单（避免踩坑）

| # | 问题 | 说明 | 应对 |
|---|---|---|---|
| 1 | **服务器内存不足** | 2GB RAM 跑 `next build` 可能 OOM | Dockerfile 已加 `NODE_OPTIONS="--max-old-space-size=512"` + 2GB Swap |
| 2 | **NEXTAUTH_URL 必须更新** | .env.production 默认是 `192.168.1.100` | `sed -i` 改成公网 IP |
| 3 | **数据卷覆盖 schema** | `./data:/app/prisma/data` 挂载不会覆盖 schema | 需要单独把 `schema.prisma` 复制到 `./data/` 目录 |
| 4 | **`version` 字段废弃** | docker-compose.yml 中不要加 `version: "3.8"` | 直接写 `services:` 开头 |
| 5 | **`public/` 目录必须存在** | Dockerfile 需要 COPY public | `mkdir -p public` |
| 6 | **Logging 配置** | 已配置日志轮转（10MB/3个文件），改 docker-compose.yml 后需 `docker compose up -d` 重启生效 |
| 7 | **Standalone 模式** | `next.config.mjs` 配置了 `output: "standalone"`，Dockerfile CMD 用 `node server.js` |
| 8 | **健康检查** | 每 30s 探测，3 次失败标记 unhealthy，但不会自动重启（要加 `restart: always`，已配置） |

---

## 🔧 常用维护命令

```bash
# 查看实时日志
docker logs -f zlfx-time

# 仅重启（不重新构建）
docker compose restart

# 重新构建并启动
docker compose up -d --build

# 停止
docker compose down

# 清理 Docker 缓存（释放磁盘空间）
docker image prune -a -f && docker builder prune -f
```
