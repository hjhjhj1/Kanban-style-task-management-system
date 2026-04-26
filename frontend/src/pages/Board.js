import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

// 导航栏组件
function Navbar({ onLogout, onBack, boardTitle }) {
  const { user } = useAuth();
  
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <button 
          onClick={onBack} 
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'white', 
            fontSize: '20px',
            cursor: 'pointer',
            marginRight: '12px'
          }}
        >
          ←
        </button>
        <span>📋</span>
        <span>{boardTitle || '看板式任务管理系统'}</span>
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

// 可排序卡片组件
function SortableCard({ card, onClick, labels }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // 获取标签颜色
  const getLabelColor = (labelName) => {
    const colors = {
      '红色': '#dc2626',
      '绿色': '#16a34a',
      '蓝色': '#2563eb',
      '黄色': '#d97706',
      '紫色': '#7c3aed',
      '橙色': '#ea580c',
    };
    return colors[labelName] || '#6b778c';
  };

  // 检查截止日期状态
  const getDueDateStatus = (dueDate) => {
    if (!dueDate) return null;
    
    const now = new Date();
    const due = new Date(dueDate);
    const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'overdue';
    if (diffDays <= 2) return 'due-soon';
    return null;
  };

  const dueDateStatus = getDueDateStatus(card.dueDate);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card-container ${isDragging ? 'dragging' : ''}`}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        e.stopPropagation();
        onClick(card);
      }}
    >
      <div className="card-title">{card.title}</div>
      
      {card.labels && card.labels.length > 0 && (
        <div className="card-labels">
          {card.labels.slice(0, 4).map((label, index) => (
            <div
              key={index}
              className="card-label"
              style={{ backgroundColor: getLabelColor(label) }}
              title={label}
            />
          ))}
        </div>
      )}
      
      {card.dueDate && (
        <div className="card-footer">
          <div className={`card-due-date ${dueDateStatus || ''}`}>
            📅 {new Date(card.dueDate).toLocaleDateString('zh-CN')}
          </div>
        </div>
      )}
    </div>
  );
}

// 列表组件
function ListComponent({ 
  list, 
  cards, 
  onCardClick, 
  onAddCard,
  onAddCardStart,
  isAddingCard,
  newCardTitle,
  setNewCardTitle,
  onAddCardConfirm,
  onAddCardCancel,
  listId
}) {
  const listCards = cards.filter(card => card.listId === list.id);
  
  // 按位置排序
  listCards.sort((a, b) => a.position - b.position);

  return (
    <div className="list-container">
      <div className="list-header">
        <h3 className="list-title">{list.title}</h3>
        <button className="list-menu-btn">⋮</button>
      </div>
      
      <div className="list-cards">
        <SortableContext
          items={listCards.map(card => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {listCards.map(card => (
            <SortableCard
              key={card.id}
              card={card}
              onClick={onCardClick}
            />
          ))}
        </SortableContext>
        
        {isAddingCard && listId === list.id && (
          <div style={{ 
            backgroundColor: 'white', 
            borderRadius: '4px', 
            padding: '12px',
            marginBottom: '8px'
          }}>
            <input
              type="text"
              className="form-input"
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              placeholder="输入卡片标题"
              autoFocus
            />
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
              <button 
                className="btn btn-primary" 
                style={{ padding: '8px 16px', width: 'auto' }}
                onClick={onAddCardConfirm}
              >
                添加卡片
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 16px', width: 'auto' }}
                onClick={onAddCardCancel}
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>
      
      {!isAddingCard && (
        <div 
          className="add-card-btn"
          onClick={() => onAddCardStart(list.id)}
        >
          <span>+</span>
          <span>添加卡片</span>
        </div>
      )}
    </div>
  );
}

// 卡片详情模态框
function CardDetailModal({ 
  isOpen, 
  onClose, 
  card, 
  onUpdate, 
  onDelete,
  comments,
  checklists,
  onAddComment,
  onAddChecklist,
  onToggleChecklistItem
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [selectedLabels, setSelectedLabels] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [loading, setLoading] = useState(false);

  // 可用标签
  const availableLabels = [
    { name: '红色', color: '#dc2626' },
    { name: '绿色', color: '#16a34a' },
    { name: '蓝色', color: '#2563eb' },
    { name: '黄色', color: '#d97706' },
    { name: '紫色', color: '#7c3aed' },
    { name: '橙色', color: '#ea580c' },
  ];

  useEffect(() => {
    if (card && isOpen) {
      setTitle(card.title || '');
      setDescription(card.description || '');
      setDueDate(card.dueDate ? card.dueDate.split('T')[0] : '');
      setSelectedLabels(card.labels || []);
    }
  }, [card, isOpen]);

  const handleSave = async () => {
    if (!title.trim()) return;
    
    setLoading(true);
    try {
      await onUpdate(card.id, {
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate || null,
        labels: selectedLabels
      });
    } catch (error) {
      console.error('更新卡片失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('确定要删除这个卡片吗？')) {
      try {
        await onDelete(card.id);
        onClose();
      } catch (error) {
        console.error('删除卡片失败:', error);
      }
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    
    try {
      await onAddComment(card.id, newComment.trim());
      setNewComment('');
    } catch (error) {
      console.error('添加评论失败:', error);
    }
  };

  const handleAddChecklist = async () => {
    if (!newChecklistTitle.trim()) return;
    
    try {
      await onAddChecklist(card.id, newChecklistTitle.trim());
      setNewChecklistTitle('');
    } catch (error) {
      console.error('添加检查清单失败:', error);
    }
  };

  const toggleLabel = (labelName) => {
    setSelectedLabels(prev => 
      prev.includes(labelName)
        ? prev.filter(l => l !== labelName)
        : [...prev, labelName]
    );
  };

  if (!isOpen || !card) return null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content card-detail-modal">
        <div className="modal-header">
          <div className="card-detail-header">
            <div>
              <input
                type="text"
                className="card-detail-title"
                style={{ 
                  border: 'none', 
                  width: '100%', 
                  fontSize: '20px',
                  fontWeight: '600',
                  outline: 'none',
                  padding: '0',
                  marginBottom: '8px'
                }}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <p className="card-detail-meta">
                最后更新于 {new Date(card.updatedAt).toLocaleString('zh-CN')}
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        
        <div className="modal-body">
          {/* 标签 */}
          <div className="card-detail-section">
            <h3 className="card-detail-section-title">
              🏷️ 标签
            </h3>
            <div className="labels-container">
              {availableLabels.map(label => (
                <div
                  key={label.name}
                  className="label-item"
                  style={{ 
                    backgroundColor: label.color,
                    opacity: selectedLabels.includes(label.name) ? 1 : 0.4,
                    cursor: 'pointer'
                  }}
                  onClick={() => toggleLabel(label.name)}
                >
                  {label.name}
                  {selectedLabels.includes(label.name) && ' ✓'}
                </div>
              ))}
            </div>
          </div>

          {/* 截止日期 */}
          <div className="card-detail-section">
            <h3 className="card-detail-section-title">
              📅 截止日期
            </h3>
            <input
              type="date"
              className="form-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          {/* 描述 */}
          <div className="card-detail-section">
            <h3 className="card-detail-section-title">
              📝 描述
            </h3>
            <textarea
              className="form-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="添加描述..."
              rows={4}
            />
          </div>

          {/* 检查清单 */}
          <div className="card-detail-section">
            <h3 className="card-detail-section-title">
              ✅ 检查清单
            </h3>
            
            {checklists.length > 0 && checklists.map(checklist => (
              <div key={checklist.id} className="checklist-container">
                <div className="checklist-header">
                  <h4 className="checklist-title">{checklist.title}</h4>
                  <span className="checklist-progress">
                    {checklist.items.filter(i => i.completed).length} / {checklist.items.length}
                  </span>
                </div>
                <div className="checklist-items">
                  {checklist.items.map(item => (
                    <div key={item.id} className="checklist-item">
                      <input
                        type="checkbox"
                        className="checklist-item-checkbox"
                        checked={item.completed}
                        onChange={() => onToggleChecklistItem(checklist.id, item.id, !item.completed)}
                      />
                      <span className={`checklist-item-text ${item.completed ? 'completed' : ''}`}>
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* 添加新检查清单 */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="form-input"
                value={newChecklistTitle}
                onChange={(e) => setNewChecklistTitle(e.target.value)}
                placeholder="新检查清单标题"
                style={{ flex: 1 }}
              />
              <button
                className="btn btn-primary btn-small"
                onClick={handleAddChecklist}
                disabled={!newChecklistTitle.trim()}
              >
                添加
              </button>
            </div>
          </div>

          {/* 评论 */}
          <div className="card-detail-section">
            <h3 className="card-detail-section-title">
              💬 评论
            </h3>
            
            <div className="comments-container">
              {comments.length > 0 ? comments.map(comment => (
                <div key={comment.id} className="comment-item">
                  <div className="comment-avatar">
                    {comment.userId?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">用户</span>
                      <span className="comment-time">
                        {new Date(comment.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <p className="comment-text">{comment.content}</p>
                  </div>
                </div>
              )) : (
                <p style={{ color: '#6b778c', fontSize: '14px' }}>还没有评论</p>
              )}
            </div>

            {/* 添加评论 */}
            <div className="comment-input-container" style={{ marginTop: '16px' }}>
              <div className="comment-avatar">
                {useAuth().user?.username?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div style={{ flex: 1 }}>
                <textarea
                  className="comment-input"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="添加评论..."
                />
                <button
                  className="btn btn-primary btn-small"
                  style={{ marginTop: '8px' }}
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                >
                  发表评论
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-secondary"
            style={{ color: '#dc2626' }}
            onClick={handleDelete}
          >
            删除卡片
          </button>
          <button
            className="btn btn-secondary"
            onClick={onClose}
          >
            取消
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={loading || !title.trim()}
          >
            {loading ? '保存中...' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}

// 创建列表模态框
function CreateListModal({ isOpen, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('请输入列表标题');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      await onSubmit({ title: title.trim() });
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
          <h2 className="modal-title">创建新列表</h2>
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
              <label className="form-label" htmlFor="list-title">
                列表标题
              </label>
              <input
                type="text"
                id="list-title"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="输入列表标题"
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

function Board() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  
  const { logout } = useAuth();
  const { 
    joinBoard, 
    leaveBoard, 
    emitCardUpdate, 
    emitCardMove,
    on: socketOn,
    off: socketOff
  } = useSocket();

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  
  // 卡片详情状态
  const [selectedCard, setSelectedCard] = useState(null);
  const [showCardModal, setShowCardModal] = useState(false);
  const [comments, setComments] = useState([]);
  const [checklists, setChecklists] = useState([]);
  
  // 创建列表状态
  const [showCreateListModal, setShowCreateListModal] = useState(false);
  
  // 添加卡片状态
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [addingToListId, setAddingToListId] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState('');

  // 传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // 加载看板数据
  useEffect(() => {
    if (boardId) {
      loadBoardData();
      joinBoard(boardId);
      
      // 监听实时更新
      setupSocketListeners();
    }
    
    return () => {
      if (boardId) {
        leaveBoard(boardId);
        cleanupSocketListeners();
      }
    };
  }, [boardId]);

  const setupSocketListeners = () => {
    socketOn('card-updated', handleCardUpdated);
    socketOn('card-moved', handleCardMoved);
  };

  const cleanupSocketListeners = () => {
    socketOff('card-updated', handleCardUpdated);
    socketOff('card-moved', handleCardMoved);
  };

  const handleCardUpdated = (data) => {
    if (data.card) {
      setCards(prev => 
        prev.map(card => 
          card.id === data.card.id ? data.card : card
        )
      );
    }
  };

  const handleCardMoved = (data) => {
    if (data.card) {
      setCards(prev => 
        prev.map(card => 
          card.id === data.card.id ? data.card : card
        )
      );
    }
  };

  const loadBoardData = async () => {
    try {
      const response = await api.get(`/boards/${boardId}`);
      setBoard(response.data.board);
      setLists(response.data.lists.sort((a, b) => a.position - b.position));
      setCards(response.data.cards);
    } catch (error) {
      console.error('加载看板失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 拖拽处理
  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);
    
    if (!over) return;
    
    const activeCard = cards.find(c => c.id === active.id);
    if (!activeCard) return;

    // 找到目标列表
    let targetListId = null;
    
    // 检查over是否是一个卡片
    const overCard = cards.find(c => c.id === over.id);
    if (overCard) {
      targetListId = overCard.listId;
    } else {
      // 检查over是否是一个列表
      const overList = lists.find(l => l.id === over.id);
      if (overList) {
        targetListId = over.id;
      }
    }

    if (!targetListId) return;

    // 同一列表内的排序
    if (activeCard.listId === targetListId) {
      const listCards = cards
        .filter(card => card.listId === targetListId)
        .sort((a, b) => a.position - b.position);
      
      const oldIndex = listCards.findIndex(card => card.id === active.id);
      const newIndex = listCards.findIndex(card => card.id === over.id);
      
      if (oldIndex !== newIndex) {
        const newCards = arrayMove(listCards, oldIndex, newIndex)
          .map((card, index) => ({ ...card, position: index }));
        
        // 更新所有卡片的位置
        const updatedCards = cards.map(card => {
          const updatedCard = newCards.find(c => c.id === card.id);
          return updatedCard || card;
        });
        
        setCards(updatedCards);
        
        // 保存到服务器
        try {
          for (const card of newCards) {
            await api.put(`/cards/${card.id}`, { position: card.position });
          }
          emitCardMove({ card: activeCard, newListId, newPosition: newIndex });
        } catch (error) {
          console.error('更新卡片位置失败:', error);
          loadBoardData();
        }
      }
    } else {
      // 跨列表移动
      try {
        // 计算新位置
        const targetListCards = cards
          .filter(card => card.listId === targetListId)
          .sort((a, b) => a.position - b.position);
        
        let newPosition = targetListCards.length;
        
        // 如果目标是一个卡片，插入到它的位置
        if (overCard) {
          newPosition = overCard.position;
        }
        
        // 更新本地状态
        const updatedCard = { ...activeCard, listId: targetListId, position: newPosition };
        
        // 调整原列表位置
        const oldListCards = cards
          .filter(card => card.listId === activeCard.listId && card.id !== activeCard.id)
          .sort((a, b) => a.position - b.position)
          .map((card, index) => ({ ...card, position: index }));
        
        // 调整新列表位置
        const newTargetListCards = targetListCards
          .map((card, index) => ({ ...card, position: index >= newPosition ? index + 1 : index }));
        newTargetListCards.splice(newPosition, 0, updatedCard);
        
        const updatedCards = [
          ...cards.filter(card => 
            card.listId !== activeCard.listId && card.listId !== targetListId
          ),
          ...oldListCards,
          ...newTargetListCards
        ];
        
        setCards(updatedCards);
        
        // 保存到服务器
        await api.put(`/cards/move/${activeCard.id}`, {
          newListId: targetListId,
          newPosition
        });
        
        emitCardMove({ card: updatedCard, newListId: targetListId, newPosition });
      } catch (error) {
        console.error('移动卡片失败:', error);
        loadBoardData();
      }
    }
  };

  // 处理点击卡片
  const handleCardClick = async (card) => {
    setSelectedCard(card);
    
    // 加载评论和检查清单
    try {
      const [commentsRes, checklistsRes] = await Promise.all([
        api.get(`/comments/card/${card.id}`),
        api.get(`/checklists/card/${card.id}`)
      ]);
      setComments(commentsRes.data.comments);
      setChecklists(checklistsRes.data.checklists);
    } catch (error) {
      console.error('加载卡片详情失败:', error);
    }
    
    setShowCardModal(true);
  };

  // 处理更新卡片
  const handleUpdateCard = async (cardId, data) => {
    const response = await api.put(`/cards/${cardId}`, data);
    const updatedCard = response.data.card;
    
    setCards(prev => 
      prev.map(card => card.id === cardId ? updatedCard : card)
    );
    
    setSelectedCard(updatedCard);
    emitCardUpdate({ card: updatedCard });
  };

  // 处理删除卡片
  const handleDeleteCard = async (cardId) => {
    await api.delete(`/cards/${cardId}`);
    setCards(prev => prev.filter(card => card.id !== cardId));
  };

  // 处理添加评论
  const handleAddComment = async (cardId, content) => {
    const response = await api.post('/comments', { cardId, content });
    setComments(prev => [...prev, response.data.comment]);
  };

  // 处理添加检查清单
  const handleAddChecklist = async (cardId, title) => {
    const response = await api.post('/checklists', { cardId, title, items: [] });
    setChecklists(prev => [...prev, response.data.checklist]);
  };

  // 处理切换检查清单项
  const handleToggleChecklistItem = async (checklistId, itemId, completed) => {
    await api.put(`/checklists/${checklistId}/items/${itemId}`, { completed });
    
    setChecklists(prev => 
      prev.map(checklist => {
        if (checklist.id === checklistId) {
          return {
            ...checklist,
            items: checklist.items.map(item => 
              item.id === itemId ? { ...item, completed } : item
            )
          };
        }
        return checklist;
      })
    );
  };

  // 处理创建列表
  const handleCreateList = async (data) => {
    const response = await api.post('/lists', { 
      boardId, 
      title: data.title 
    });
    setLists(prev => [...prev, response.data.list]);
  };

  // 处理开始添加卡片
  const handleAddCardStart = (listId) => {
    setIsAddingCard(true);
    setAddingToListId(listId);
    setNewCardTitle('');
  };

  // 处理取消添加卡片
  const handleAddCardCancel = () => {
    setIsAddingCard(false);
    setAddingToListId(null);
    setNewCardTitle('');
  };

  // 处理确认添加卡片
  const handleAddCardConfirm = async () => {
    if (!newCardTitle.trim()) return;
    
    try {
      const response = await api.post('/cards', {
        listId: addingToListId,
        title: newCardTitle.trim()
      });
      
      setCards(prev => [...prev, response.data.card]);
      emitCardUpdate({ card: response.data.card });
      handleAddCardCancel();
    } catch (error) {
      console.error('创建卡片失败:', error);
    }
  };

  // 处理退出登录
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 处理返回
  const handleBack = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div>
        <Navbar onLogout={handleLogout} onBack={handleBack} />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  // 获取当前拖拽的卡片
  const activeCard = cards.find(card => card.id === activeId);

  return (
    <div className="board-container">
      <Navbar 
        onLogout={handleLogout} 
        onBack={handleBack}
        boardTitle={board?.title}
      />
      
      <div className="board-content">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {lists.map(list => (
            <ListComponent
              key={list.id}
              list={list}
              cards={cards}
              onCardClick={handleCardClick}
              onAddCardStart={handleAddCardStart}
              isAddingCard={isAddingCard}
              listId={addingToListId}
              newCardTitle={newCardTitle}
              setNewCardTitle={setNewCardTitle}
              onAddCardConfirm={handleAddCardConfirm}
              onAddCardCancel={handleAddCardCancel}
            />
          ))}
          
          <DragOverlay>
            {activeCard ? (
              <div className="card-container dragging" style={{ opacity: 0.8 }}>
                <div className="card-title">{activeCard.title}</div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
        
        {/* 添加列表按钮 */}
        <div className="add-list-container">
          {!showCreateListModal ? (
            <div 
              className="add-list-btn"
              onClick={() => setShowCreateListModal(true)}
            >
              <span>+</span>
              <span>添加列表</span>
            </div>
          ) : (
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '4px', 
              padding: '12px' 
            }}>
              <input
                type="text"
                className="form-input"
                placeholder="输入列表标题"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleCreateList({ title: e.target.value });
                  }
                }}
                autoFocus
              />
              <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '8px 16px', width: 'auto' }}
                  onClick={(e) => {
                    const input = e.target.closest('.add-list-container').querySelector('input');
                    if (input.value.trim()) {
                      handleCreateList({ title: input.value.trim() });
                    }
                  }}
                >
                  添加列表
                </button>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '8px 16px', width: 'auto' }}
                  onClick={() => setShowCreateListModal(false)}
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 卡片详情模态框 */}
      <CardDetailModal
        isOpen={showCardModal}
        onClose={() => {
          setShowCardModal(false);
          setSelectedCard(null);
        }}
        card={selectedCard}
        onUpdate={handleUpdateCard}
        onDelete={handleDeleteCard}
        comments={comments}
        checklists={checklists}
        onAddComment={handleAddComment}
        onAddChecklist={handleAddChecklist}
        onToggleChecklistItem={handleToggleChecklistItem}
      />

      {/* 创建列表模态框 */}
      <CreateListModal
        isOpen={showCreateListModal}
        onClose={() => setShowCreateListModal(false)}
        onSubmit={handleCreateList}
      />
    </div>
  );
}

export default Board;