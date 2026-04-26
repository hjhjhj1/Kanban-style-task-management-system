const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getBoards, saveBoards, getLists, getCards } = require('../data/database');

const router = express.Router();

// 获取用户的所有看板
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const boards = getBoards();
    
    // 过滤出属于当前用户的看板
    const userBoards = boards.filter(board => 
      board.ownerId === userId || 
      (board.members && board.members.includes(userId))
    );
    
    res.status(200).json({
      boards: userBoards
    });
  } catch (error) {
    console.error('获取看板错误:', error);
    res.status(500).json({ message: '获取看板失败' });
  }
});

// 获取单个看板详情
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const boards = getBoards();
    
    const board = boards.find(b => b.id === id);
    
    if (!board) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限
    if (board.ownerId !== userId && 
        (!board.members || !board.members.includes(userId))) {
      return res.status(403).json({ message: '您没有权限访问此看板' });
    }
    
    // 获取看板的所有列表
    const lists = getLists().filter(list => list.boardId === id);
    
    // 获取看板的所有卡片
    const cards = getCards().filter(card => {
      return lists.some(list => list.id === card.listId);
    });
    
    res.status(200).json({
      board,
      lists,
      cards
    });
  } catch (error) {
    console.error('获取看板详情错误:', error);
    res.status(500).json({ message: '获取看板详情失败' });
  }
});

// 创建新看板
router.post('/', (req, res) => {
  try {
    const { title, description } = req.body;
    const userId = req.user.id;
    
    if (!title) {
      return res.status(400).json({ message: '请输入看板标题' });
    }
    
    const boards = getBoards();
    
    const newBoard = {
      id: uuidv4(),
      title,
      description: description || '',
      ownerId: userId,
      members: [userId],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    boards.push(newBoard);
    saveBoards(boards);
    
    res.status(201).json({
      message: '看板创建成功',
      board: newBoard
    });
  } catch (error) {
    console.error('创建看板错误:', error);
    res.status(500).json({ message: '创建看板失败' });
  }
});

// 更新看板
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, members } = req.body;
    const userId = req.user.id;
    
    const boards = getBoards();
    const boardIndex = boards.findIndex(b => b.id === id);
    
    if (boardIndex === -1) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限（只有看板所有者可以更新）
    if (boards[boardIndex].ownerId !== userId) {
      return res.status(403).json({ message: '您没有权限更新此看板' });
    }
    
    // 更新看板信息
    if (title) boards[boardIndex].title = title;
    if (description !== undefined) boards[boardIndex].description = description;
    if (members) boards[boardIndex].members = members;
    boards[boardIndex].updatedAt = new Date().toISOString();
    
    saveBoards(boards);
    
    res.status(200).json({
      message: '看板更新成功',
      board: boards[boardIndex]
    });
  } catch (error) {
    console.error('更新看板错误:', error);
    res.status(500).json({ message: '更新看板失败' });
  }
});

// 删除看板
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const boards = getBoards();
    const boardIndex = boards.findIndex(b => b.id === id);
    
    if (boardIndex === -1) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限（只有看板所有者可以删除）
    if (boards[boardIndex].ownerId !== userId) {
      return res.status(403).json({ message: '您没有权限删除此看板' });
    }
    
    // 删除看板
    boards.splice(boardIndex, 1);
    saveBoards(boards);
    
    res.status(200).json({
      message: '看板删除成功'
    });
  } catch (error) {
    console.error('删除看板错误:', error);
    res.status(500).json({ message: '删除看板失败' });
  }
});

module.exports = router;