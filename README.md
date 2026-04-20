# 本地项目管理系统

一个纯本地运行的项目管理系统，无权限控制，前后端分离架构。

## 技术栈

### 后端
- Node.js
- Express
- mysql2
- cors
- multer

### 前端
- Vue 3
- Vite
- Element Plus
- ECharts
- Pinia
- Axios
- Vue Router

### 数据库
- MySQL

## 项目结构

```
project manager/
├── backend/          # 后端项目
│   ├── config/       # 配置文件
│   ├── routes/       # API路由
│   ├── package.json
│   └── index.js      # 后端入口
├── frontend/         # 前端项目
│   ├── src/
│   │   ├── api/      # API接口
│   │   ├── views/    # 页面组件
│   │   ├── router/   # 路由配置
│   │   ├── utils/    # 工具函数
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 安装和运行

### 前置条件

1. 安装 Node.js (建议 16.x 或更高版本)
2. 安装 MySQL 并启动服务

### 1. 数据库配置

1. 创建数据库并导入表结构：
   ```bash
   mysql -u root -p < backend/config/init.sql
   ```

2. 修改数据库连接配置（如需）：
   编辑 `backend/config/database.js`，修改数据库用户名和密码

### 2. 后端启动

```bash
cd backend
npm install
npm start
```

后端服务将在 http://localhost:3000 启动

### 3. 前端启动

```bash
cd frontend
npm install
npm run dev
```

前端服务将在 http://localhost:5173 启动

## 功能模块

### 数据统计
- 项目总数统计
- 人员总数统计
- 项目状态分布图表
- 人员项目参与统计

### 项目管理
- 项目的增删改查
- 项目8步流程状态管理
- 项目搜索和筛选

### 项目详情
- 基本信息查看
- 项目成员管理（添加/移除）
- 项目数据管理（需求、数据整理、任务、测试、上线、验收、总结）
- 项目文件管理（上传、预览、下载、删除，Base64存储）

### 人员管理
- 人员的增删改查
- 查看人员参与的项目

## 数据库表

### projects
项目信息表，包含项目基本信息和8大流程状态

### members
人员信息表，存储人员基本信息

### project_members
项目-人员关联表，实现多对多关系

### project_data
项目数据表，存储需求、数据、任务、测试、上线、验收、总结等

### project_files
项目文件表，存储文件/图片的Base64编码

## 注意事项

- 所有文件和图片都转Base64存入数据库，不生成本地文件
- 无权限控制，无角色验证，纯本地使用
- 无需外网连接，完全本地运行
