class WebSocketService {
  constructor() {
    this.ws = null;
    this.boardId = null;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
  }

  connect(userId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket 连接成功');
      this.reconnectAttempts = 0;
      
      if (userId) {
        this.send({ type: 'authenticate', userId });
      }
      
      if (this.boardId) {
        this.send({ type: 'join-board', boardId: this.boardId });
      }
      
      this.notify('connected', {});
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        console.error('WebSocket 消息解析错误:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket 连接关闭');
      this.notify('disconnected', {});
      this.attemptReconnect(userId);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket 错误:', error);
      this.notify('error', error);
    };
  }

  attemptReconnect(userId) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`尝试重新连接 (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
      setTimeout(() => this.connect(userId), this.reconnectDelay);
    } else {
      console.log('达到最大重连次数');
      this.reconnectAttempts = 0;
    }
  }

  handleMessage(data) {
    const { type } = data;
    
    if (this.listeners.has(type)) {
      this.listeners.get(type).forEach(callback => callback(data));
    }
    
    if (this.listeners.has('*')) {
      this.listeners.get('*').forEach(callback => callback(data));
    }
  }

  joinBoard(boardId) {
    this.boardId = boardId;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'join-board', boardId });
    }
  }

  leaveBoard() {
    if (this.boardId && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'leave-board', boardId: this.boardId });
    }
    this.boardId = null;
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  sendTaskUpdate(task) {
    this.send({
      type: 'task-update',
      task
    });
  }

  sendTaskCreate(task) {
    this.send({
      type: 'task-create',
      task
    });
  }

  sendTaskDelete(taskId) {
    this.send({
      type: 'task-delete',
      taskId
    });
  }

  sendColumnUpdate(columns) {
    this.send({
      type: 'column-update',
      columns
    });
  }

  sendBoardCreate(board) {
    this.send({
      type: 'board-create',
      board
    });
  }

  sendBoardDelete(boardId) {
    this.send({
      type: 'board-delete',
      boardId
    });
  }

  sendBoardUpdate(board) {
    this.send({
      type: 'board-update',
      board
    });
  }

  sendCommentCreate(comment) {
    this.send({
      type: 'comment-create',
      comment
    });
  }

  sendCommentUpdate(comment) {
    this.send({
      type: 'comment-update',
      comment
    });
  }

  sendCommentDelete(commentId, taskId) {
    this.send({
      type: 'comment-delete',
      commentId,
      taskId
    });
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
    
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  disconnect() {
    this.leaveBoard();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.listeners.clear();
  }
}

const webSocketService = new WebSocketService();
export default webSocketService;
