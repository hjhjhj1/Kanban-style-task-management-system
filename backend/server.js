const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const authRoutes = require('./routes/auth');
const boardRoutes = require('./routes/boards');
const listRoutes = require('./routes/lists');
const cardRoutes = require('./routes/cards');
const commentRoutes = require('./routes/comments');
const checklistRoutes = require('./routes/checklists');
const authMiddleware = require('./middleware/auth');

const app = express();
const server = http.createServer(app);

// 配置 CORS
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// 配置 Socket.IO
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/boards', authMiddleware, boardRoutes);
app.use('/api/lists', authMiddleware, listRoutes);
app.use('/api/cards', authMiddleware, cardRoutes);
app.use('/api/comments', authMiddleware, commentRoutes);
app.use('/api/checklists', authMiddleware, checklistRoutes);

// Socket.IO 连接处理
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // 加入看板房间
  socket.on('join-board', (boardId) => {
    socket.join(`board:${boardId}`);
    console.log(`Client ${socket.id} joined board ${boardId}`);
  });

  // 离开看板房间
  socket.on('leave-board', (boardId) => {
    socket.leave(`board:${boardId}`);
    console.log(`Client ${socket.id} left board ${boardId}`);
  });

  // 广播看板更新事件
  socket.on('board-update', (data) => {
    console.log('Board update:', data);
    // 广播给同一看板的其他用户
    socket.to(`board:${data.boardId}`).emit('board-updated', data);
  });

  // 列表更新事件
  socket.on('list-update', (data) => {
    console.log('List update:', data);
    socket.to(`board:${data.boardId}`).emit('list-updated', data);
  });

  // 卡片更新事件
  socket.on('card-update', (data) => {
    console.log('Card update:', data);
    socket.to(`board:${data.boardId}`).emit('card-updated', data);
  });

  // 卡片移动事件（拖拽）
  socket.on('card-move', (data) => {
    console.log('Card move:', data);
    socket.to(`board:${data.boardId}`).emit('card-moved', data);
  });

  // 评论更新事件
  socket.on('comment-update', (data) => {
    console.log('Comment update:', data);
    socket.to(`board:${data.boardId}`).emit('comment-updated', data);
  });

  // 检查清单更新事件
  socket.on('checklist-update', (data) => {
    console.log('Checklist update:', data);
    socket.to(`board:${data.boardId}`).emit('checklist-updated', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
});

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({ message: '请求的资源不存在' });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`API 地址: http://localhost:${PORT}/api`);
  console.log(`WebSocket 地址: ws://localhost:${PORT}`);
});