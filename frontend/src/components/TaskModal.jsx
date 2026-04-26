import React, { useState, useEffect } from 'react';
import useBoardStore from '../store/boardStore';

const TAG_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E9',
];

function TaskModal({ task, onClose, onSave, isNew }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tags, setTags] = useState([]);
  const [newTagName, setNewTagName] = useState('');
  const [selectedColor, setSelectedColor] = useState(TAG_COLORS[0]);
  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const { comments, fetchComments, createComment, updateComment, deleteComment } =
    useBoardStore();

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setDueDate(
        task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''
      );
      setTags(task.tags || []);
      if (task.id) {
        fetchComments(task.id);
      }
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
      setTags([]);
    }
  }, [task, fetchComments]);

  const handleAddTag = () => {
    if (newTagName.trim()) {
      const newTag = {
        name: newTagName.trim(),
        color: selectedColor,
      };
      setTags([...tags, newTag]);
      setNewTagName('');
    }
  };

  const handleRemoveTag = (index) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || null,
      tags,
    });
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !task?.id) return;

    await createComment({
      taskId: task.id,
      content: newComment.trim(),
    });
    setNewComment('');
  };

  const handleEditComment = async () => {
    if (!editingCommentText.trim() || !editingCommentId) return;

    await updateComment(editingCommentId, {
      content: editingCommentText.trim(),
    });
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const handleDeleteComment = async (commentId) => {
    if (!task?.id) return;
    await deleteComment(commentId, task.id);
  };

  const taskComments = (task?.id && comments[task.id]) || [];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="task-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isNew ? '新建任务' : '编辑任务'}</h2>
          <button className="btn-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="task-form">
          <div className="form-group">
            <label>标题 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="输入任务标题"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="输入任务描述"
              rows={4}
            />
          </div>

          <div className="form-group">
            <label>截止日期</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>标签</label>
            <div className="tags-container">
              <div className="tags-input">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="添加标签"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <div className="color-picker">
                  {TAG_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-option ${selectedColor === color ? 'selected' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setSelectedColor(color)}
                    />
                  ))}
                </div>
                <button type="button" className="btn-add-tag" onClick={handleAddTag}>
                  添加
                </button>
              </div>
              <div className="tags-list">
                {tags.map((tag, index) => (
                  <span
                    key={index}
                    className="tag"
                    style={{ backgroundColor: tag.color }}
                  >
                    {tag.name}
                    <button
                      type="button"
                      className="btn-remove-tag"
                      onClick={() => handleRemoveTag(index)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn-primary">
              {isNew ? '创建' : '保存'}
            </button>
          </div>
        </form>

        {!isNew && task?.id && (
          <div className="comments-section">
            <h3>评论</h3>
            <div className="add-comment">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="添加评论..."
                rows={2}
              />
              <button
                type="button"
                className="btn-primary btn-small"
                onClick={handleAddComment}
                disabled={!newComment.trim()}
              >
                发送
              </button>
            </div>

            <div className="comments-list">
              {taskComments.length === 0 ? (
                <p className="no-comments">暂无评论</p>
              ) : (
                taskComments.map((comment) => (
                  <div key={comment.id} className="comment">
                    <div className="comment-header">
                      <span className="comment-author">{comment.username}</span>
                      <span className="comment-date">
                        {new Date(comment.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    {editingCommentId === comment.id ? (
                      <div className="comment-edit">
                        <textarea
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          rows={2}
                        />
                        <div className="comment-actions">
                          <button
                            type="button"
                            className="btn-small"
                            onClick={handleEditComment}
                          >
                            保存
                          </button>
                          <button
                            type="button"
                            className="btn-small btn-secondary"
                            onClick={() => {
                              setEditingCommentId(null);
                              setEditingCommentText('');
                            }}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="comment-content">{comment.content}</p>
                        <div className="comment-actions">
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => {
                              setEditingCommentId(comment.id);
                              setEditingCommentText(comment.content);
                            }}
                          >
                            编辑
                          </button>
                          <button
                            type="button"
                            className="btn-link btn-danger"
                            onClick={() => handleDeleteComment(comment.id)}
                          >
                            删除
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TaskModal;
