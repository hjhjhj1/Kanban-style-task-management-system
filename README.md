# Kanban-style-task-management-system

看板式任务管理系统 - 一个功能完整的任务管理应用，支持用户认证、看板管理、拖拽排序、实时协作等功能。

## 功能特性

### 核心功能
- **用户认证**：支持用户注册、登录，使用 JWT 进行身份验证
- **看板管理**：创建、编辑、删除看板，支持多用户协作
- **三级结构**：看板 → 列表 → 卡片的层级结构
- **拖拽排序**：支持卡片在列表内排序和跨列表移动，支持列的拖拽排序
- **卡片详情**：
  - 标题和描述
  - 标签颜色（10种预设颜色可选）
  - 截止日期（支持逾期提醒）
  - 评论功能（支持添加、编辑、删除评论）

### 实时协作
- 使用 WebSocket (ws) 实现实时通信
- 同一看板的多个用户可以实时看到其他人的操作
- 支持卡片移动、更新、创建、删除等操作的实时同步
- 支持列顺序更新的实时同步

### 技术栈
- **后端**：Node.js + Express + JWT + WebSocket (ws)
- **前端**：React 18 + Vite + React Router + @dnd-kit（拖拽库）+ Axios + Zustand（状态管理）
- **数据库**：JSON 文件模拟（便于开发和演示）

## 项目结构

```
Kanban-style-task-management-system/
├── backend/                    # 后端代码
│   ├── middleware/             # 中间件
│   │   └── auth.js             # JWT 认证中间件
│   ├── routes/                 # API 路由
│   │   ├── auth.js             # 用户认证路由
│   │   ├── boards.js           # 看板路由
│   │   ├── tasks.js            # 任务路由
│   │   └── comments.js         # 评论路由
│   ├── utils/
│   │   └── dataStore.js        # 数据存储工具（JSON文件）
│   ├── data/                    # 数据文件（运行时自动生成）
│   │   ├── users.json          # 用户数据
│   │   ├── boards.json         # 看板数据
│   │   ├── tasks.json          # 任务数据
│   │   └── comments.json       # 评论数据
│   ├── package.json            # 后端依赖配置
│   └── server.js               # 服务器入口文件
│
├── frontend/                    # 前端代码
│   ├── src/
│   │   ├── components/          # 组件
│   │   │   ├── SortableColumn.jsx  # 可排序列组件
│   │   │   ├── SortableTask.jsx    # 可排序任务组件
│   │   │   ├── TaskModal.jsx        # 任务详情模态框
│   │   │   └── AddTaskButton.jsx    # 添加任务按钮
│   │   ├── contexts/            # React Context
│   │   │   └── AuthContext.jsx # 认证上下文
│   │   ├── pages/               # 页面组件
│   │   │   ├── Login.jsx        # 登录页面
│   │   │   ├── Register.jsx     # 注册页面
│   │   │   ├── Dashboard.jsx    # 仪表板页面
│   │   │   └── Board.jsx        # 看板页面（核心）
│   │   ├── services/            # API 服务
│   │   │   ├── api.js           # Axios 封装
│   │   │   └── websocket.js     # WebSocket 服务
│   │   ├── store/               # 状态管理
│   │   │   └── boardStore.js    # Zustand store
│   │   ├── App.css              # 全局样式
│   │   ├── App.jsx              # 应用主组件
│   │   ├── index.css            # 基础样式
│   │   └── main.jsx             # 应用入口
│   ├── index.html               # HTML 入口
│   ├── vite.config.js           # Vite 配置
│   └── package.json             # 前端依赖配置
│
├── package.json                 # 根目录 monorepo 配置
└── README.md                    # 项目说明文档
```

## 安装和启动

### 前置要求
- Node.js (推荐 v18 或更高版本)
- npm (Node Package Manager)

### 步骤 1：安装依赖

项目使用 npm workspaces 管理 monorepo，可以在根目录一次性安装所有依赖：

```bash
cd Kanban-style-task-management-system
npm install
```

### 步骤 2：启动服务

#### 方式 1：同时启动前后端（推荐）

在项目根目录运行：

```bash
npm run dev:all
```

这会同时启动后端（端口 3001）和前端（端口 3000）。

#### 方式 2：分开启动

**启动后端服务：**
```bash
npm run dev
# 或者
cd backend && npm run dev
```
后端服务将运行在 `http://localhost:3001`

**启动前端服务（新终端窗口）：**
```bash
npm run frontend
# 或者
cd frontend && npm run dev
```
前端服务将运行在 `http://localhost:3000`

### 步骤 3：访问应用

打开浏览器访问：`http://localhost:3000`

### 构建生产版本

```bash
npm run build
```

## API 接口说明

### 认证接口
| 方法 | 路径 | 描述 | 认证 |
|------|------|------|------|
| POST | /api/auth/register | 用户注册 | 否 |
| POST | /api/auth/login | 用户登录 | 否 |
| GET | /api/auth/me | 获取当前用户信息 | 是 (Bearer Token) |

### 看板接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/boards | 获取用户的所有看板 |
| GET | /api/boards/:id | 获取单个看板详情 |
| POST | /api/boards | 创建新看板（默认创建3个列：待办、进行中、已完成） |
| PUT | /api/boards/:id | 更新看板（可更新列的顺序） |
| DELETE | /api/boards/:id | 删除看板 |

### 任务接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/tasks/board/:boardId | 获取看板的所有任务 |
| GET | /api/tasks/:id | 获取单个任务详情 |
| POST | /api/tasks | 创建新任务 |
| PUT | /api/tasks/:id | 更新任务（可更新列、顺序、标题、描述、标签、截止日期） |
| DELETE | /api/tasks/:id | 删除任务 |

### 评论接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/comments/task/:taskId | 获取任务的所有评论 |
| POST | /api/comments | 创建新评论 |
| PUT | /api/comments/:id | 更新评论 |
| DELETE | /api/comments/:id | 删除评论 |

## WebSocket 事件

### 客户端发送事件
| 事件类型 | 描述 | 数据格式 |
|----------|------|----------|
| authenticate | 认证用户 | `{ type: 'authenticate', userId: string }` |
| join-board | 加入看板房间 | `{ type: 'join-board', boardId: string }` |
| leave-board | 离开看板房间 | `{ type: 'leave-board', boardId: string }` |
| task-update | 任务更新 | `{ type: 'task-update', task: Task }` |
| task-create | 任务创建 | `{ type: 'task-create', task: Task }` |
| task-delete | 任务删除 | `{ type: 'task-delete', taskId: string }` |
| column-update | 列更新 | `{ type: 'column-update', columns: Column[] }` |

### 服务器广播事件
服务器会将接收到的事件广播给同一看板的其他用户，事件类型与客户端发送的相同。

## 使用指南

### 1. 注册和登录
1. 打开应用后，首先会看到登录页面
2. 如果没有账户，点击"立即注册"
3. 填写用户名、邮箱、密码（至少6位）完成注册
4. 系统会自动登录并跳转到仪表板

### 2. 创建看板
1. 在仪表板页面，点击"+ 新建看板"按钮
2. 输入看板标题和描述（可选）
3. 点击"创建"完成
4. 看板卡片会出现在仪表板中（默认创建3个列：待办、进行中、已完成）

### 3. 使用看板
1. 点击看板卡片进入看板详情页
2. 可以看到以下元素：
   - **列**：水平排列的任务列
   - **任务卡片**：每个列中的任务卡片

### 4. 管理列
- **拖拽排序**：按住列标题可以左右拖拽改变列的顺序
- **实时同步**：列顺序的变更会实时同步给其他用户

### 5. 管理任务
- **添加任务**：点击列表底部的"+ 添加任务"按钮
- **编辑任务**：点击任务卡片打开详情模态框，可以编辑：
  - 标题（必填）
  - 描述
  - 标签（10种颜色可选，支持添加/删除）
  - 截止日期（过期会标红提醒）
  - 评论（支持添加、编辑、删除）
- **删除任务**：在看板页面当前版本不支持直接删除，需通过 API 或扩展功能

### 6. 拖拽排序
- **同一列表内排序**：按住任务卡片上下拖动
- **跨列表移动**：将任务卡片拖到其他列表中
- **实时同步**：所有操作会实时同步给同一看板的其他在线用户

### 7. 评论功能
1. 打开任务详情
2. 在"评论"区域输入内容
3. 点击"发送"
4. 评论会按时间顺序显示，包含用户名和时间
5. 可以编辑或删除自己的评论

## 数据存储

所有数据都以 JSON 文件格式存储在 `backend/data/` 目录下（首次运行时自动创建）：

- **users.json**：用户数据（密码使用 bcrypt 加密）
- **boards.json**：看板数据
- **tasks.json**：任务数据
- **comments.json**：评论数据

### 数据结构示例

**用户 (User)：**
```json
{
  "id": "uuid",
  "username": "用户名",
  "email": "邮箱",
  "password": "bcrypt加密的密码",
  "createdAt": "ISO日期字符串"
}
```

**看板 (Board)：**
```json
{
  "id": "uuid",
  "userId": "所属用户ID",
  "title": "看板标题",
  "description": "看板描述",
  "columns": [
    { "id": "uuid", "title": "待办", "order": 0 },
    { "id": "uuid", "title": "进行中", "order": 1 },
    { "id": "uuid", "title": "已完成", "order": 2 }
  ],
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串"
}
```

**任务 (Task)：**
```json
{
  "id": "uuid",
  "boardId": "所属看板ID",
  "columnId": "所属列ID",
  "title": "任务标题",
  "description": "任务描述",
  "tags": [
    { "name": "标签名", "color": "#FF6B6B" }
  ],
  "dueDate": "ISO日期字符串或null",
  "order": 0,
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串"
}
```

**评论 (Comment)：**
```json
{
  "id": "uuid",
  "taskId": "所属任务ID",
  "userId": "评论用户ID",
  "username": "评论用户名",
  "content": "评论内容",
  "createdAt": "ISO日期字符串",
  "updatedAt": "ISO日期字符串"
}
```

## 环境变量配置

### 后端环境变量
可以通过环境变量配置以下参数：

| 变量名 | 描述 | 默认值 |
|--------|------|--------|
| PORT | 后端服务端口 | 3001 |
| JWT_SECRET | JWT 密钥 | kanban-secret-key-2024 |

使用示例：
```bash
# Windows (PowerShell)
$env:PORT=8080
$env:JWT_SECRET="your-secret-key"
npm run dev

# Windows (CMD)
set PORT=8080
set JWT_SECRET=your-secret-key
npm run dev

# Linux/Mac
PORT=8080 JWT_SECRET=your-secret-key npm run dev
```

### 前端配置
前端通过 Vite 代理访问后端 API，无需额外配置。代理配置在 `frontend/vite.config.js` 中。

## 开发说明

### 后端开发
- 使用 `nodemon` 进行热重载，运行 `npm run dev`
- 代码修改后服务器会自动重启
- API 路由放在 `backend/routes/` 目录下
- 数据操作通过 `backend/utils/dataStore.js` 进行

### 前端开发
- 运行 `npm run frontend` 启动开发服务器
- 支持热模块替换（HMR）
- 组件放在 `frontend/src/pages/` 和 `frontend/src/components/` 目录下
- 状态管理使用 Zustand，放在 `frontend/src/store/` 目录下

### 注意事项
1. **生产环境部署**：当前实现使用 JSON 文件作为数据库，不适合高并发生产环境。生产环境建议使用 MongoDB、PostgreSQL 等真实数据库。
2. **安全性**：
   - JWT_SECRET 应该使用复杂的随机字符串
   - 密码使用 bcrypt 加密存储
   - 前端 API 请求使用 HTTPS（生产环境）
3. **实时通信**：WebSocket 连接需要保持在线状态，网络断开时会自动尝试重连（最多5次，每次间隔3秒）。

## 常见问题

### Q1: 启动后无法连接后端？
- 确认后端服务已启动（端口 3001）
- 检查浏览器控制台是否有错误
- 确认没有防火墙阻止端口连接

### Q2: 拖拽功能不工作？
- 确认使用的是现代浏览器（Chrome、Firefox、Safari）
- 检查浏览器控制台是否有错误
- 确认 @dnd-kit 依赖已正确安装

### Q3: 实时同步不工作？
- 确认 WebSocket 服务已启动（端口 3001）
- 检查浏览器控制台的连接状态
- 确认多个客户端登录同一账户或使用同一看板（当前版本支持同一用户多端同步）

### Q4: 数据丢失？
- JSON 文件存储在 `backend/data/` 目录下
- 检查文件权限
- 确认没有其他进程修改这些文件

### Q5: npm install 失败？
- 确保 Node.js 版本 >= 18
- 尝试删除 `node_modules` 和 `package-lock.json` 后重新安装
- 检查网络连接（可能需要使用 npm 镜像）

## 版本历史

### v1.0.0
- 初始版本发布
- 包含完整的用户认证功能（JWT）
- 实现看板、列、任务三级结构
- 支持拖拽排序（任务和列）
- 实现任务详情（标题、描述、标签、截止日期、评论）
- 集成 WebSocket 实时通信
- 使用 Zustand 状态管理
- 使用 Vite 构建工具
- 使用 npm workspaces 管理 monorepo

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

---

**享受使用看板管理您的任务吧！** 📋

## 快速启动

```bash
# 1. 安装依赖
npm install

# 2. 同时启动前后端
npm run dev:all

# 3. 访问 http://localhost:3000
```
