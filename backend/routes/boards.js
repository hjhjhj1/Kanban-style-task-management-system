const express = require('express');
const { v4: uuidv4 } = require('uuid');
const {
  getBoards,
  findBoardById,
  createBoard,
  updateBoard,
  deleteBoard,
  findUserById
} = require('../utils/dataStore');

const router = express.Router();

router.get('/', (req, res) => {
  try {
    const boards = getBoards();
    const boardsWithCreator = boards.map(board => {
      const creator = findUserById(board.userId);
      return {
        ...board,
        creatorName: creator?.username || '未知用户'
      };
    });
    res.json(boardsWithCreator);
  } catch (error) {
    console.error('获取看板列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const board = findBoardById(req.params.id);
    if (!board) {
      return res.status(404).json({ error: '看板不存在' });
    }

    const creator = findUserById(board.userId);
    res.json({
      ...board,
      creatorName: creator?.username || '未知用户'
    });
  } catch (error) {
    console.error('获取看板详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: '看板标题不能为空' });
    }

    const newBoard = {
      id: uuidv4(),
      userId: req.user.id,
      creatorName: req.user.username,
      title,
      description: description || '',
      columns: [
        { id: uuidv4(), title: '待办', order: 0 },
        { id: uuidv4(), title: '进行中', order: 1 },
        { id: uuidv4(), title: '已完成', order: 2 }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const createdBoard = createBoard(newBoard);
    res.status(201).json(createdBoard);
  } catch (error) {
    console.error('创建看板错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const board = findBoardById(req.params.id);
    if (!board) {
      return res.status(404).json({ error: '看板不存在' });
    }

    const { title, description, columns } = req.body;
    const updates = {
      updatedAt: new Date().toISOString()
    };

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (columns !== undefined) updates.columns = columns;

    const updatedBoard = updateBoard(req.params.id, updates);
    res.json(updatedBoard);
  } catch (error) {
    console.error('更新看板错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const board = findBoardById(req.params.id);
    if (!board) {
      return res.status(404).json({ error: '看板不存在' });
    }

    const deleted = deleteBoard(req.params.id);
    if (deleted) {
      res.json({ message: '看板已删除' });
    } else {
      res.status(500).json({ error: '删除失败' });
    }
  } catch (error) {
    console.error('删除看板错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
