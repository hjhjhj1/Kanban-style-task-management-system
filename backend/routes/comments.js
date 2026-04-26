const express = require('express');
const { v4: uuidv4 } = require('uuid');
const {
  getCommentsByTask,
  findCommentById,
  createComment,
  updateComment,
  deleteComment,
  findTaskById,
  findBoardById
} = require('../utils/dataStore');

const router = express.Router();

router.get('/task/:taskId', (req, res) => {
  try {
    const task = findTaskById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    const board = findBoardById(task.boardId);
    if (!board || board.userId !== req.user.id) {
      return res.status(403).json({ error: '无权访问此任务的评论' });
    }

    const comments = getCommentsByTask(req.params.taskId);
    res.json(comments);
  } catch (error) {
    console.error('获取评论列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const comment = findCommentById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }

    const task = findTaskById(comment.taskId);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    const board = findBoardById(task.boardId);
    if (!board || board.userId !== req.user.id) {
      return res.status(403).json({ error: '无权访问此评论' });
    }

    res.json(comment);
  } catch (error) {
    console.error('获取评论详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', (req, res) => {
  try {
    const { taskId, content } = req.body;

    if (!taskId || !content) {
      return res.status(400).json({ error: '缺少必要字段' });
    }

    const task = findTaskById(taskId);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    const board = findBoardById(task.boardId);
    if (!board || board.userId !== req.user.id) {
      return res.status(403).json({ error: '无权在此任务添加评论' });
    }

    const newComment = {
      id: uuidv4(),
      taskId,
      userId: req.user.id,
      username: req.user.username,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const createdComment = createComment(newComment);
    res.status(201).json(createdComment);
  } catch (error) {
    console.error('创建评论错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const comment = findCommentById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }

    if (comment.userId !== req.user.id) {
      return res.status(403).json({ error: '只能修改自己的评论' });
    }

    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ error: '评论内容不能为空' });
    }

    const updates = {
      content,
      updatedAt: new Date().toISOString()
    };

    const updatedComment = updateComment(req.params.id, updates);
    res.json(updatedComment);
  } catch (error) {
    console.error('更新评论错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const comment = findCommentById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }

    if (comment.userId !== req.user.id) {
      return res.status(403).json({ error: '只能删除自己的评论' });
    }

    const deleted = deleteComment(req.params.id);
    if (deleted) {
      res.json({ message: '评论已删除' });
    } else {
      res.status(500).json({ error: '删除失败' });
    }
  } catch (error) {
    console.error('删除评论错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
