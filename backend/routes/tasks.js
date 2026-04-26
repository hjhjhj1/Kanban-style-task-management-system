const express = require('express');
const { v4: uuidv4 } = require('uuid');
const {
  getTasksByBoard,
  findTaskById,
  createTask,
  updateTask,
  deleteTask,
  findBoardById
} = require('../utils/dataStore');

const router = express.Router();

router.get('/board/:boardId', (req, res) => {
  try {
    const board = findBoardById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ error: '看板不存在' });
    }

    const tasks = getTasksByBoard(req.params.boardId);
    res.json(tasks);
  } catch (error) {
    console.error('获取任务列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const task = findTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    res.json(task);
  } catch (error) {
    console.error('获取任务详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', (req, res) => {
  try {
    const { boardId, columnId, title, description, tags, dueDate, order } = req.body;

    if (!boardId || !columnId || !title) {
      return res.status(400).json({ error: '缺少必要字段' });
    }

    const board = findBoardById(boardId);
    if (!board) {
      return res.status(404).json({ error: '看板不存在' });
    }

    const newTask = {
      id: uuidv4(),
      boardId,
      columnId,
      title,
      description: description || '',
      tags: tags || [],
      dueDate: dueDate || null,
      order: order !== undefined ? order : 0,
      createdBy: req.user.id,
      createdByName: req.user.username,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const createdTask = createTask(newTask);
    res.status(201).json(createdTask);
  } catch (error) {
    console.error('创建任务错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const task = findTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    const { title, description, tags, dueDate, columnId, order } = req.body;
    const updates = {
      updatedBy: req.user.id,
      updatedByName: req.user.username,
      updatedAt: new Date().toISOString()
    };

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (tags !== undefined) updates.tags = tags;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (columnId !== undefined) updates.columnId = columnId;
    if (order !== undefined) updates.order = order;

    const updatedTask = updateTask(req.params.id, updates);
    res.json(updatedTask);
  } catch (error) {
    console.error('更新任务错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const task = findTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }

    const deleted = deleteTask(req.params.id);
    if (deleted) {
      res.json({ message: '任务已删除' });
    } else {
      res.status(500).json({ error: '删除失败' });
    }
  } catch (error) {
    console.error('删除任务错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
