const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const authRoutes = require('./routes/auth');
const boardRoutes = require('./routes/boards');
const taskRoutes = require('./routes/tasks');
const commentRoutes = require('./routes/comments');
const { initDataStore } = require('./utils/dataStore');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

initDataStore();

app.use('/api/auth', authRoutes);
app.use('/api/boards', authenticateToken, boardRoutes);
app.use('/api/tasks', authenticateToken, taskRoutes);
app.use('/api/comments', authenticateToken, commentRoutes);

const clients = new Map();

function broadcastToBoard(boardId, data, excludeWs = null) {
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      const clientData = clients.get(client);
      if (clientData && clientData.boardId === boardId) {
        client.send(JSON.stringify(data));
      }
    }
  });
}

function broadcastToAll(data, excludeWs = null) {
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

wss.on('connection', (ws) => {
  console.log('新的 WebSocket 连接');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'authenticate') {
        clients.set(ws, { userId: data.userId, boardId: null });
        console.log(`用户 ${data.userId} 已认证`);
      } else if (data.type === 'join-board') {
        const clientData = clients.get(ws);
        if (clientData) {
          clientData.boardId = data.boardId;
          console.log(`用户加入看板 ${data.boardId}`);
        }
      } else if (data.type === 'leave-board') {
        const clientData = clients.get(ws);
        if (clientData) {
          clientData.boardId = null;
          console.log(`用户离开看板`);
        }
      } else if (data.type === 'task-update' || data.type === 'task-create' || data.type === 'task-delete' || data.type === 'column-update') {
        const clientData = clients.get(ws);
        if (clientData && clientData.boardId) {
          broadcastToBoard(clientData.boardId, data, ws);
        }
      } else if (data.type === 'comment-create' || data.type === 'comment-update' || data.type === 'comment-delete') {
        const clientData = clients.get(ws);
        if (clientData && clientData.boardId) {
          broadcastToBoard(clientData.boardId, data, ws);
        }
      } else if (data.type === 'board-create' || data.type === 'board-delete' || data.type === 'board-update') {
        broadcastToAll(data, ws);
      }
    } catch (error) {
      console.error('WebSocket 消息处理错误:', error);
    }
  });

  ws.on('close', () => {
    console.log('WebSocket 连接关闭');
    clients.delete(ws);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`API 地址: http://localhost:${PORT}/api`);
  console.log(`WebSocket 地址: ws://localhost:${PORT}`);
});
