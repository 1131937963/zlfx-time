# 刷题时间记录与数据分析平台

一个基于 Next.js 构建的刷题时间记录和数据分析平台，帮助开发者追踪编程练习进度。

## ✨ 功能特性

- **时间记录** - 记录每次刷题的开始和结束时间
- **分类统计** - 按题目类型（算法、数据库、系统设计等）分类统计
- **目标管理** - 设置每日/每周刷题目标
- **趋势分析** - 可视化展示刷题进度趋势
- **社区排名** - 查看其他用户的刷题排名
- **主题切换** - 支持明暗主题切换

## 🛠️ 技术栈

- **框架**: Next.js 15
- **语言**: TypeScript
- **数据库**: SQLite (Prisma ORM)
- **样式**: TailwindCSS 3
- **认证**: NextAuth.js
- **图表**: Chart.js
- **部署**: Docker

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:3000 查看应用。

### 构建生产版本

```bash
npm run build
npm run start
```

### Docker 部署

```bash
docker compose up -d
```

## 📁 项目结构

```
src/
├── app/          # Next.js App Router
│   ├── api/      # API 路由
│   ├── login/    # 登录页面
│   ├── register/ # 注册页面
│   ├── records/  # 记录页面
│   └── profile/  # 个人资料页面
├── components/   # UI 组件
│   ├── ui/       # 基础 UI 组件
│   └── ...       # 业务组件
├── lib/          # 工具库
│   ├── auth.ts   # 认证相关
│   ├── cache.ts  # 缓存管理
│   └── prisma.ts # Prisma 客户端
└── middleware.ts # 中间件
```

## 🔧 环境变量

创建 `.env` 文件：

```env
DATABASE_URL="file:./data/dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
```

## 📊 API 接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/register` | POST | 用户注册 |
| `/api/auth/signin` | POST | 用户登录 |
| `/api/records` | GET/POST | 记录列表/创建记录 |
| `/api/records/:id` | PUT/DELETE | 更新/删除记录 |
| `/api/ranking` | GET | 社区排名 |
| `/api/goal` | GET/POST | 目标管理 |

## 📄 许可证

MIT License
