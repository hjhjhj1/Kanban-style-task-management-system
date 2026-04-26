const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getCards, saveCards, getLists, getBoards } = require('../data/database');

const router = express.Router();

// 获取列表的所有卡片
router.get('/list/:listId', (req, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user.id;
    
    const lists = getLists();
    const list = lists.find(l => l.id === listId);
    
    if (!list) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    // 验证看板权限
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    if (board.ownerId !== userId && 
        (!board.members || !board.members.includes(userId))) {
      return res.status(403).json({ message: '您没有权限访问此看板' });
    }
    
    const cards = getCards().filter(card => card.listId === listId);
    
    // 按位置排序
    cards.sort((a, b) => a.position - b.position);
    
    res.status(200).json({
      cards
    });
  } catch (error) {
    console.error('获取卡片错误:', error);
    res.status(500).json({ message: '获取卡片失败' });
  }
});

// 获取单个卡片详情
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const cards = getCards();
    const card = cards.find(c => c.id === id);
    
    if (!card) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
    // 验证权限
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    if (!list) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限访问此卡片' });
    }
    
    res.status(200).json({
      card
    });
  } catch (error) {
    console.error('获取卡片详情错误:', error);
    res.status(500).json({ message: '获取卡片详情失败' });
  }
});

// 创建新卡片
router.post('/', (req, res) => {
  try {
    const { listId, title, description, labels, dueDate } = req.body;
    const userId = req.user.id;
    
    if (!listId || !title) {
      return res.status(400).json({ message: '请填写所有必填字段' });
    }
    
    // 验证权限
    const lists = getLists();
    const list = lists.find(l => l.id === listId);
    
    if (!list) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限修改此看板' });
    }
    
    const cards = getCards();
    
    // 计算新卡片的位置
    const listCards = cards.filter(card => card.listId === listId);
    const maxPosition = listCards.length > 0 
      ? Math.max(...listCards.map(c => c.position)) 
      : -1;
    
    const newCard = {
      id: uuidv4(),
      listId,
      title,
      description: description || '',
      labels: labels || [],
      dueDate: dueDate || null,
      position: maxPosition + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    cards.push(newCard);
    saveCards(cards);
    
    res.status(201).json({
      message: '卡片创建成功',
      card: newCard
    });
  } catch (error) {
    console.error('创建卡片错误:', error);
    res.status(500).json({ message: '创建卡片失败' });
  }
});

// 更新卡片
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, labels, dueDate, position, listId } = req.body;
    const userId = req.user.id;
    
    const cards = getCards();
    const cardIndex = cards.findIndex(c => c.id === id);
    
    if (cardIndex === -1) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
    // 验证权限
    const lists = getLists();
    let list = lists.find(l => l.id === cards[cardIndex].listId);
    
    if (!list) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    const boards = getBoards();
    let board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限修改此卡片' });
    }
    
    // 如果移动到新列表，验证新列表权限
    if (listId && listId !== cards[cardIndex].listId) {
      const newList = lists.find(l => l.id === listId);
      if (!newList) {
        return res.status(404).json({ message: '目标列表不存在' });
      }
      
      const newBoard = boards.find(b => b.id === newList.boardId);
      if (!newBoard || 
          (newBoard.ownerId !== userId && 
           (!newBoard.members || !newBoard.members.includes(userId)))) {
        return res.status(403).json({ message: '您没有权限访问目标列表' });
      }
    }
    
    // 更新卡片信息
    if (title) cards[cardIndex].title = title;
    if (description !== undefined) cards[cardIndex].description = description;
    if (labels) cards[cardIndex].labels = labels;
    if (dueDate !== undefined) cards[cardIndex].dueDate = dueDate;
    if (position !== undefined) cards[cardIndex].position = position;
    if (listId) cards[cardIndex].listId = listId;
    cards[cardIndex].updatedAt = new Date().toISOString();
    
    saveCards(cards);
    
    res.status(200).json({
      message: '卡片更新成功',
      card: cards[cardIndex]
    });
  } catch (error) {
    console.error('更新卡片错误:', error);
    res.status(500).json({ message: '更新卡片失败' });
  }
});

// 移动卡片（拖拽）
router.put('/move/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { newListId, newPosition } = req.body;
    const userId = req.user.id;
    
    const cards = getCards();
    const cardIndex = cards.findIndex(c => c.id === id);
    
    if (cardIndex === -1) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
    const oldListId = cards[cardIndex].listId;
    
    // 验证权限
    const lists = getLists();
    const oldList = lists.find(l => l.id === oldListId);
    const newList = lists.find(l => l.id === newListId);
    
    if (!oldList || !newList) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    const boards = getBoards();
    const board = boards.find(b => b.id === oldList.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限移动此卡片' });
    }
    
    // 从旧列表移除并调整位置
    const oldListCards = cards
      .filter(card => card.listId === oldListId && card.id !== id)
      .sort((a, b) => a.position - b.position);
    
    oldListCards.forEach((card, index) => {
      const idx = cards.findIndex(c => c.id === card.id);
      if (idx !== -1) {
        cards[idx].position = index;
      }
    });
    
    // 移动到新列表
    cards[cardIndex].listId = newListId;
    cards[cardIndex].updatedAt = new Date().toISOString();
    
    // 调整新列表中卡片的位置
    const newListCards = cards
      .filter(card => card.listId === newListId)
      .sort((a, b) => {
        if (a.id === id) return newPosition;
        if (b.id === id) return Infinity;
        return a.position - b.position;
      });
    
    // 重新计算位置
    newListCards.forEach((card, index) => {
      const idx = cards.findIndex(c => c.id === card.id);
      if (idx !== -1) {
        cards[idx].position = index;
      }
    });
    
    saveCards(cards);
    
    // 返回更新后的卡片
    const updatedCard = cards.find(c => c.id === id);
    
    res.status(200).json({
      message: '卡片移动成功',
      card: updatedCard
    });
  } catch (error) {
    console.error('移动卡片错误:', error);
    res.status(500).json({ message: '移动卡片失败' });
  }
});

// 删除卡片
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const cards = getCards();
    const cardIndex = cards.findIndex(c => c.id === id);
    
    if (cardIndex === -1) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
    // 验证权限
    const lists = getLists();
    const list = lists.find(l => l.id === cards[cardIndex].listId);
    
    if (!list) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限删除此卡片' });
    }
    
    // 删除卡片
    const deletedCard = cards.splice(cardIndex, 1)[0];
    
    // 重新调整剩余卡片的位置
    const listCards = cards.filter(card => card.listId === deletedCard.listId);
    listCards.sort((a, b) => a.position - b.position);
    listCards.forEach((card, index) => {
      card.position = index;
    });
    
    saveCards(cards);
    
    res.status(200).json({
      message: '卡片删除成功'
    });
  } catch (error) {
    console.error('删除卡片错误:', error);
    res.status(500).json({ message: '删除卡片失败' });
  }
});

module.exports = router;