import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import useBoardStore from '../store/boardStore';
import webSocketService from '../services/websocket';

function Dashboard() {
  const { user, logout } = useAuth();
  const { 
    boards, 
    fetchBoards, 
    createBoard, 
    deleteBoard, 
    loading,
    handleRemoteBoardCreate,
    handleRemoteBoardDelete,
    handleRemoteBoardUpdate
  } = useBoardStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardDescription, setNewBoardDescription] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBoards();
    
    if (user) {
      webSocketService.connect(user.id);
    }
  }, [fetchBoards, user]);

  useEffect(() => {
    const unsubCreate = webSocketService.on('board-create', (data) => {
      handleRemoteBoardCreate(data.board);
    });

    const unsubDelete = webSocketService.on('board-delete', (data) => {
      handleRemoteBoardDelete(data.boardId);
    });

    const unsubUpdate = webSocketService.on('board-update', (data) => {
      handleRemoteBoardUpdate(data.board);
    });

    return () => {
      unsubCreate();
      unsubDelete();
      unsubUpdate();
    };
  }, [handleRemoteBoardCreate, handleRemoteBoardDelete, handleRemoteBoardUpdate]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!newBoardTitle.trim()) return;

    const result = await createBoard({
      title: newBoardTitle.trim(),
      description: newBoardDescription.trim()
    });

    if (result) {
      setShowCreateModal(false);
      setNewBoardTitle('');
      setNewBoardDescription('');
    }
  };

  const handleDeleteBoard = async (boardId) => {
    const success = await deleteBoard(boardId);
    if (success) {
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>看板任务管理</h1>
        </div>
        <div className="header-right">
          <span className="user-info">欢迎, {user?.username}</span>
          <button className="btn-secondary" onClick={handleLogout}>
            退出登录
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="boards-header">
          <h2>所有看板</h2>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            + 新建看板
          </button>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : boards.length === 0 ? (
          <div className="empty-state">
            <p>还没有看板，点击"新建看板"开始吧！</p>
          </div>
        ) : (
          <div className="boards-grid">
            {boards.map((board) => (
              <div key={board.id} className="board-card">
                <div
                  className="board-card-content"
                  onClick={() => navigate(`/board/${board.id}`)}
                >
                  <h3>{board.title}</h3>
                  {board.description && (
                    <p className="board-description">{board.description}</p>
                  )}
                  <p className="board-creator">
                    创建者: {board.creatorName || board.userId}
                  </p>
                  <p className="board-columns">
                    {board.columns?.length || 3} 个列表
                  </p>
                </div>
                <button
                  className="btn-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteConfirm(board);
                  }}
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>新建看板</h3>
            <form onSubmit={handleCreateBoard}>
              <div className="form-group">
                <label>看板名称</label>
                <input
                  type="text"
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  placeholder="输入看板名称"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>描述（可选）</label>
                <textarea
                  value={newBoardDescription}
                  onChange={(e) => setNewBoardDescription(e.target.value)}
                  placeholder="输入看板描述"
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  取消
                </button>
                <button type="submit" className="btn-primary">
                  创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>确认删除</h3>
            <p>
              确定要删除看板 "{deleteConfirm.title}" 吗？此操作不可撤销。
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeleteConfirm(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleDeleteBoard(deleteConfirm.id)}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
