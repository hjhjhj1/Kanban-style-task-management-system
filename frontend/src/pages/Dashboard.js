import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

// 导航栏组件
function Navbar({ onLogout }) {
  const { user } = useAuth();
  
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span>📋</span>
        <span>看板式任务管理系统</span>
      </div>
      <div className="navbar-user">
        <span className="navbar-username">{user?.username}</span>
        <button className="btn-logout" onClick={onLogout}>
          退出登录
        </button>
      </div>
    </nav>
  );
}

// 创建看板模态框
function CreateBoardModal({ isOpen, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('请输入看板标题');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      await onSubmit({ title, description });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || '创建失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">创建新看板</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error">
                {error}
              </div>
            )}
            <div className="form-group">
              <label className="form-label" htmlFor="board-title">
                看板标题
              </label>
              <input
                type="text"
                id="board-title"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="输入看板标题"
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="board-description">
                描述（可选）
              </label>
              <textarea
                id="board-description"
                className="form-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="输入看板描述"
                rows={3}
                disabled={loading}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              取消
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Dashboard() {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  const { logout } = useAuth();
  const navigate = useNavigate();

  // 加载用户看板
  useEffect(() => {
    loadBoards();
  }, []);

  const loadBoards = async () => {
    try {
      const response = await api.get('/boards');
      setBoards(response.data.boards);
    } catch (error) {
      console.error('加载看板失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 创建新看板
  const handleCreateBoard = async (data) => {
    const response = await api.post('/boards', data);
    setBoards([...boards, response.data.board]);
    return response;
  };

  // 处理点击看板
  const handleBoardClick = (boardId) => {
    navigate(`/board/${boardId}`);
  };

  // 处理退出登录
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 格式化日期
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div>
        <Navbar onLogout={handleLogout} />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar onLogout={handleLogout} />
      
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1 className="dashboard-title">我的看板</h1>
          <button
            className="btn btn-primary btn-small"
            onClick={() => setShowCreateModal(true)}
          >
            + 创建新看板
          </button>
        </div>

        {boards.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h2 className="empty-state-title">还没有看板</h2>
            <p className="empty-state-text">
              点击"创建新看板"按钮开始您的第一个任务管理项目
            </p>
          </div>
        ) : (
          <div className="boards-grid">
            {boards.map((board) => (
              <div
                key={board.id}
                className="board-card"
                onClick={() => handleBoardClick(board.id)}
              >
                <h3 className="board-card-title">{board.title}</h3>
                {board.description && (
                  <p className="board-card-description">{board.description}</p>
                )}
                <div className="board-card-footer">
                  <span>成员: {board.members?.length || 1}</span>
                  <span>创建于: {formatDate(board.createdAt)}</span>
                </div>
              </div>
            ))}
            
            <div
              className="create-board-card"
              onClick={() => setShowCreateModal(true)}
            >
              <div className="create-board-icon">+</div>
              <div className="create-board-text">创建新看板</div>
            </div>
          </div>
        )}
      </div>

      <CreateBoardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateBoard}
      />
    </div>
  );
}

export default Dashboard;