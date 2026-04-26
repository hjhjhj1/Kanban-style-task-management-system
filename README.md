# Kanban-style-task-management-system

看板式任务管理系统 - 一个功能完整的任务管理应用，支持用户认证、看板管理、拖拽排序、实时协作等功能。

## 功能特性

### 核心功能
- **用户认证**：支持用户注册、登录，使用 JWT 进行身份验证
- **看板管理**：创建、编辑、删除看板，支持多用户协作
- **三级结构**：看板 → 列表 → 卡片的层级结构
- **拖拽排序**：支持卡片在列表内排序和跨列表移动
- **卡片详情**：
  - 标题和描述
  - 标签颜色（红、绿、蓝、黄、紫、橙）
  - 截止日期（支持逾期提醒）
  - 评论功能
  - 检查清单

### 实时协作
- 使用 Socket.IO 实现实时通信
- 同一看板的多个用户可以实时看到其他人的操作
- 支持卡片移动、更新等操作的实时同步

### 技术栈
- **后端**：Node.js + Express + JWT + Socket.IO
- **前端**：React + React Router + @dnd-kit（拖拽库）+ Axios
- **数据库**：JSON 文件模拟（便于开发和演示）

## 项目结构

```
Kanban-style-task-management-system/
├── backend/                    # 后端代码
│   ├── config/                 # 配置文件
│   │   └── jwt.js             # JWT 配置
│   ├── data/                   # 数据文件
│   │   ├── database.js        # 数据库操作封装
│   │   ├── users.json         # 用户数据（自动生成）
│   │   ├── boards.json        # 看板数据（自动生成）
│   │   ├── lists.json         # 列表数据（自动生成）
│   │   ├── cards.json         # 卡片数据（自动生成）
│   │   ├── comments.json      # 评论数据（自动生成）
│   │   └── checklists.json    # 检查清单数据（自动生成）
│   ├── middleware/             # 中间件
│   │   └── auth.js            # JWT 认证中间件
│   ├── routes/                 # API 路由
│   │   ├── auth.js            # 用户认证路由
│   │   ├── boards.js          # 看板路由
│   │   ├── lists.js           # 列表路由
│   │   ├── cards.js           # 卡片路由
│   │   ├── comments.js        # 评论路由
│   │   └── checklists.js      # 检查清单路由
│   ├── package.json           # 后端依赖配置
│   └── server.js              # 服务器入口文件
│
├── frontend/                   # 前端代码
│   ├── public/
│   │   └── index.html         # HTML 入口
│   ├── src/
│   │   ├── context/           # React Context
│   │   │   ├── AuthContext.js   # 认证上下文
│   │   │   └── SocketContext.js # Socket 上下文
│   │   ├── pages/             # 页面组件
│   │   │   ├── Login.js       # 登录页面
│   │   │   ├── Register.js    # 注册页面
│   │   │   ├── Dashboard.js   # 仪表板页面
│   │   │   └── Board.js       # 看板页面（核心）
│   │   ├── services/          # API 服务
│   │   │   └── api.js         # Axios 封装
│   │   ├── App.css            # 全局样式
│   │   ├── App.js             # 应用主组件
│   │   └── index.js           # 应用入口
│   └── package.json           # 前端依赖配置
│
└── README.md                   # 项目说明文档
```

## 安装和启动

### 前置要求
- Node.js (推荐 v16 或更高版本)
- npm (Node Package Manager)

### 步骤 1：克隆项目
```bash
# 如果是从版本控制系统克隆
git clone <repository-url>
cd Kanban-style-task-management-system
```

### 步骤 2：安装后端依赖
```bash
cd backend
npm install
```

### 步骤 3：安装前端依赖
```bash
cd ../frontend
npm install
```

### 步骤 4：启动服务

#### 方式 1：分开启动（开发推荐）

**启动后端服务：**
```bash
cd backend
npm run dev
# 或者
npm start
```
后端服务将运行在 `http://localhost:5000`

**启动前端服务（新终端窗口）：**
```bash
cd frontend
npm start
```
前端服务将运行在 `http://localhost:3000`

#### 方式 2：同时启动

可以使用 `concurrently` 或类似工具同时启动前后端：

1. 在项目根目录安装 concurrently：
```bash
npm install -g concurrently
```

2. 创建启动脚本或手动运行：
```bash
concurrently "cd backend && npm run dev" "cd frontend && npm start"
```

### 步骤 5：访问应用
打开浏览器访问：`http://localhost:3000`

## API 接口说明

### 认证接口
| 方法 | 路径 | 描述 | 认证 |
|------|------|------|------|
| POST | /api/auth/register | 用户注册 | 否 |
| POST | /api/auth/login | 用户登录 | 否 |
| GET | /api/auth/me | 获取当前用户信息 | 是 |

### 看板接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/boards | 获取用户的所有看板 |
| GET | /api/boards/:id | 获取单个看板详情 |
| POST | /api/boards | 创建新看板 |
| PUT | /api/boards/:id | 更新看板 |
| DELETE | /api/boards/:id | 删除看板 |

### 列表接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/lists/board/:boardId | 获取看板的所有列表 |
| POST | /api/lists | 创建新列表 |
| PUT | /api/lists/:id | 更新列表 |
| PUT | /api/lists/reorder/:boardId | 重新排序列表 |
| DELETE | /api/lists/:id | 删除列表 |

### 卡片接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/cards/list/:listId | 获取列表的所有卡片 |
| GET | /api/cards/:id | 获取单个卡片详情 |
| POST | /api/cards | 创建新卡片 |
| PUT | /api/cards/:id | 更新卡片 |
| PUT | /api/cards/move/:id | 移动卡片 |
| DELETE | /api/cards/:id | 删除卡片 |

### 评论接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/comments/card/:cardId | 获取卡片的所有评论 |
| POST | /api/comments | 创建新评论 |
| PUT | /api/comments/:id | 更新评论 |
| DELETE | /api/comments/:id | 删除评论 |

### 检查清单接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/checklists/card/:cardId | 获取卡片的所有检查清单 |
| POST | /api/checklists | 创建新检查清单 |
| PUT | /api/checklists/:id | 更新检查清单 |
| POST | /api/checklists/:id/items | 添加检查项 |
| PUT | /api/checklists/:id/items/:itemId | 更新检查项 |
| DELETE | /api/checklists/:id/items/:itemId | 删除检查项 |
| DELETE | /api/checklists/:id | 删除检查清单 |

## Socket.IO 事件

### 客户端发送事件
| 事件名 | 描述 | 数据格式 |
|--------|------|----------|
| join-board | 加入看板房间 | `boardId` |
| leave-board | 离开看板房间 | `boardId` |
| board-update | 看板更新 | `{ boardId, ... }` |
| list-update | 列表更新 | `{ boardId, ... }` |
| card-update | 卡片更新 | `{ boardId, card, ... }` |
| card-move | 卡片移动 | `{ boardId, card, newListId, newPosition }` |
| comment-update | 评论更新 | `{ boardId, ... }` |
| checklist-update | 检查清单更新 | `{ boardId, ... }` |

### 服务器广播事件
| 事件名 | 描述 | 数据格式 |
|--------|------|----------|
| board-updated | 看板已更新 | 同发送数据 |
| list-updated | 列表已更新 | 同发送数据 |
| card-updated | 卡片已更新 | 同发送数据 |
| card-moved | 卡片已移动 | 同发送数据 |
| comment-updated | 评论已更新 | 同发送数据 |
| checklist-updated | 检查清单已更新 | 同发送数据 |

## 使用指南

### 1. 注册和登录
1. 打开应用后，首先会看到登录页面
2. 如果没有账户，点击"立即注册"
3. 填写用户名、邮箱、密码完成注册
4. 系统会自动登录并跳转到仪表板

### 2. 创建看板
1. 在仪表板页面，点击"+ 创建新看板"按钮
2. 输入看板标题和描述（可选）
3. 点击"创建"完成
4. 看板卡片会出现在仪表板中

### 3. 使用看板
1. 点击看板卡片进入看板详情页
2. 可以看到以下元素：
   - **列表**：水平排列的任务列（如"待办"、"进行中"、"已完成"）
   - **卡片**：每个列表中的任务卡片

### 4. 管理列表
- **添加列表**：点击最右侧的"添加列表"按钮，输入标题
- **编辑列表**：点击列表标题旁的菜单按钮（⋮）
- **删除列表**：通过菜单操作删除（会删除列表内的所有卡片）

### 5. 管理卡片
- **添加卡片**：点击列表底部的"添加卡片"按钮
- **编辑卡片**：点击卡片打开详情模态框，可以编辑：
  - 标题
  - 描述
  - 标签（多种颜色可选）
  - 截止日期
  - 评论
  - 检查清单
- **删除卡片**：在卡片详情页点击"删除卡片"

### 6. 拖拽排序
- **同一列表内排序**：按住卡片上下拖动
- **跨列表移动**：将卡片拖到其他列表中
- **实时同步**：所有操作会实时同步给其他在线用户

### 7. 评论功能
1. 打开卡片详情
2. 在"评论"区域输入内容
3. 点击"发表评论"
4. 评论会按时间顺序显示，包含用户名和时间

### 8. 检查清单
1. 打开卡片详情
2. 在"检查清单"区域输入清单标题
3. 点击"添加"创建清单
4. 可以勾选/取消勾选检查项
5. 实时显示完成进度

## 数据存储

所有数据都以 JSON 文件格式存储在 `backend/data/` 目录下：

- **users.json**：用户数据（密码使用 bcrypt 加密）
- **boards.json**：看板数据
- **lists.json**：列表数据
- **cards.json**：卡片数据
- **comments.json**：评论数据
- **checklists.json**：检查清单数据

首次运行时，如果文件不存在会自动创建空文件。

## 环境变量配置

### 后端环境变量
可以通过环境变量配置以下参数：

| 变量名 | 描述 | 默认值 |
|--------|------|--------|
| PORT | 后端服务端口 | 5000 |
| JWT_SECRET | JWT 密钥 | kanban-secret-key-2024 |

使用示例：
```bash
# Windows
set PORT=8080
set JWT_SECRET=your-secret-key
npm start

# Linux/Mac
PORT=8080 JWT_SECRET=your-secret-key npm start
```

### 前端环境变量
在 `frontend/.env` 文件中配置：

```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## 开发说明

### 后端开发
- 使用 `nodemon` 进行热重载，运行 `npm run dev`
- 代码修改后服务器会自动重启
- API 路由放在 `backend/routes/` 目录下
- 数据操作通过 `backend/data/database.js` 进行

### 前端开发
- 运行 `npm start` 启动开发服务器
- 支持热模块替换（HMR）
- 组件放在 `frontend/src/pages/` 目录下
- Context 管理放在 `frontend/src/context/` 目录下

### 注意事项
1. **生产环境部署**：当前实现使用 JSON 文件作为数据库，不适合高并发生产环境。生产环境建议使用 MongoDB、PostgreSQL 等真实数据库。
2. **安全性**：
   - JWT_SECRET 应该使用复杂的随机字符串
   - 密码使用 bcrypt 加密存储
   - 前端 API 请求使用 HTTPS（生产环境）
3. **实时通信**：Socket.IO 连接需要保持在线状态，网络断开时会自动尝试重连。

## 常见问题

### Q1: 启动后无法连接后端？
- 确认后端服务已启动（端口 5000）
- 检查前端的 API 配置是否正确
- 确认没有防火墙阻止端口连接

### Q2: 拖拽功能不工作？
- 确认使用的是现代浏览器（Chrome、Firefox、Safari）
- 检查浏览器控制台是否有错误
- 确认 @dnd-kit 依赖已正确安装

### Q3: 实时同步不工作？
- 确认 Socket.IO 服务已启动
- 检查浏览器控制台的连接状态
- 确认多个客户端使用相同的看板 ID

### Q4: 数据丢失？
- JSON 文件存储在 `backend/data/` 目录下
- 检查文件权限
- 确认没有其他进程修改这些文件

## 版本历史

### v1.0.0
- 初始版本发布
- 包含完整的用户认证功能
- 实现看板、列表、卡片三级结构
- 支持拖拽排序
- 实现评论和检查清单功能
- 集成 Socket.IO 实时通信

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

---

**享受使用看板管理您的任务吧！** 📋