import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

// 创建Socket上下文
const SocketContext = createContext();

// Socket提供者组件
export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentBoardId, setCurrentBoardId] = useState(null);

  // 连接Socket服务器
  useEffect(() => {
    if (isAuthenticated) {
      const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        withCredentials: true,
        transports: ['websocket', 'polling']
      });

      socket.on('connect', () => {
        console.log('Socket connected:', socket.id);
        setIsConnected(true);
      });

      socket.on('disconnect', () => {
        console.log('Socket disconnected');
        setIsConnected(false);
      });

      socket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      socketRef.current = socket;

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
        }
      };
    } else {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
    }
  }, [isAuthenticated]);

  // 加入看板
  const joinBoard = (boardId) => {
    if (socketRef.current && boardId) {
      // 离开之前的看板
      if (currentBoardId) {
        socketRef.current.emit('leave-board', currentBoardId);
      }
      
      // 加入新看板
      socketRef.current.emit('join-board', boardId);
      setCurrentBoardId(boardId);
      console.log(`Joined board: ${boardId}`);
    }
  };

  // 离开看板
  const leaveBoard = (boardId) => {
    if (socketRef.current && boardId) {
      socketRef.current.emit('leave-board', boardId);
      if (currentBoardId === boardId) {
        setCurrentBoardId(null);
      }
      console.log(`Left board: ${boardId}`);
    }
  };

  // 广播看板更新
  const emitBoardUpdate = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('board-update', { ...data, boardId: currentBoardId });
    }
  };

  // 广播列表更新
  const emitListUpdate = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('list-update', { ...data, boardId: currentBoardId });
    }
  };

  // 广播卡片更新
  const emitCardUpdate = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('card-update', { ...data, boardId: currentBoardId });
    }
  };

  // 广播卡片移动
  const emitCardMove = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('card-move', { ...data, boardId: currentBoardId });
    }
  };

  // 广播评论更新
  const emitCommentUpdate = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('comment-update', { ...data, boardId: currentBoardId });
    }
  };

  // 广播检查清单更新
  const emitChecklistUpdate = (data) => {
    if (socketRef.current && currentBoardId) {
      socketRef.current.emit('checklist-update', { ...data, boardId: currentBoardId });
    }
  };

  // 监听事件
  const on = (event, callback) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback);
    }
  };

  // 取消监听事件
  const off = (event, callback) => {
    if (socketRef.current) {
      socketRef.current.off(event, callback);
    }
  };

  // 上下文值
  const value = {
    socket: socketRef.current,
    isConnected,
    currentBoardId,
    joinBoard,
    leaveBoard,
    emitBoardUpdate,
    emitListUpdate,
    emitCardUpdate,
    emitCardMove,
    emitCommentUpdate,
    emitChecklistUpdate,
    on,
    off
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

// 自定义Hook，方便使用Socket上下文
export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};