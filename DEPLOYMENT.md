# Render 部署指南（使用 Render PostgreSQL）

本指南将帮助你将项目管理系统部署到 Render 平台，使用 Render 原生的 PostgreSQL 数据库服务。

## 前置准备

1. **GitHub/GitLab 仓库**：将代码推送到 GitHub 或 GitLab 仓库
2. **Render 账号**：注册并登录 [Render](https://render.com)

---

## 步骤 1：使用 render.yaml 自动部署（推荐）

### 1.1 确认代码已推送到 GitHub/GitLab
- 确保 `render.yaml` 文件在项目根目录（已配置 PostgreSQL 数据库）
- 确保所有修改已提交并推送

### 1.2 连接 Render 到你的仓库
- 登录 Render 账号
- 点击右上角 "New +" 按钮，选择 "Blueprint"
- 连接你的 GitHub/GitLab 账号并选择该项目仓库

### 1.3 配置 Blueprint
- Render 会自动识别 `render.yaml` 文件
- 你可以查看预览，将创建 2 个资源：
  - `project-manager-db`: PostgreSQL 数据库
  - `project-manager`: Node.js Web Service
- 点击 "Apply"

### 1.4 等待部署完成
- Render 会自动创建并配置 PostgreSQL 数据库
- 然后部署后端服务
- 整个过程大约需要 2-5 分钟

---

## 步骤 2：初始化数据库表结构

### 方式一：使用 Render 数据库管理（推荐）

1. 进入 Render 控制台 → 找到 `project-manager-db` 数据库
2. 点击 "Connect" → "External Connection" 获取连接信息
3. 使用数据库管理工具（如 DBeaver、TablePlus、pgAdmin）连接
4. 执行 `backend/config/init_postgres.sql` 文件中的 SQL 语句

### 方式二：使用 Render Shell 执行

1. 进入 Render 控制台 → 找到 `project-manager` 服务
2. 点击 "Shell" 进入 Shell
3. 使用 `psql` 连接（使用环境变量 `DATABASE_URL`）执行 SQL

---

## 访问应用

部署完成后，Render 会提供一个访问地址，如：
`https://project-manager-xxx.onrender.com`

首次访问时可以注册新用户账号。

---

## 注意事项

1. **Render PostgreSQL**：使用 Render 原生 PostgreSQL，自动配置，无需手动管理连接信息
2. **文件存储**：当前项目文件存储在数据库中（Base64），适合小文件；大文件建议使用云存储服务
3. **免费计划限制**：
   - Render 免费计划有休眠限制，15 分钟无访问会休眠
   - PostgreSQL 免费计划每月有 1GB 存储限制
4. **环境变量安全**：Render 的环境变量是加密存储的，可安全存放密码
5. **数据库备份**：在 Render 控制台自动有数据库备份功能

---

## 本地开发

如需本地开发，需要本地安装 PostgreSQL：

```bash
# 安装依赖
npm run install:all

# 配置本地 PostgreSQL 环境变量
# 在 backend/.env 文件中配置：
# DATABASE_URL=postgres://user:password@localhost:5432/project_manager

# 开发模式
npm run dev:backend  # 后端
npm run dev:frontend # 前端

# 构建
npm run build

# 生产模式启动
npm start
```

---

## 故障排查

- **构建失败**：检查 Build Command 是否正确，确保依赖能正常安装
- **数据库连接失败**：
  - 确认环境变量配置正确（使用 `DATABASE_URL`）
  - 确认数据库已创建完成并正常运行
- **前端无法访问 API**：检查后端是否正常启动，端口配置是否正确
- **500 错误**：查看 Render 控制台的 "Logs" 标签查看详细错误信息
