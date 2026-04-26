const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getChecklists, saveChecklists, getCards, getLists, getBoards } = require('../data/database');

const router = express.Router();

// 获取卡片的所有检查清单
router.get('/card/:cardId', (req, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user.id;
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === cardId);
    
    if (!card) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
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
    
    const checklists = getChecklists().filter(checklist => checklist.cardId === cardId);
    
    // 按位置排序
    checklists.sort((a, b) => a.position - b.position);
    
    res.status(200).json({
      checklists
    });
  } catch (error) {
    console.error('获取检查清单错误:', error);
    res.status(500).json({ message: '获取检查清单失败' });
  }
});

// 创建新检查清单
router.post('/', (req, res) => {
  try {
    const { cardId, title, items } = req.body;
    const userId = req.user.id;
    
    if (!cardId || !title) {
      return res.status(400).json({ message: '请填写所有必填字段' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === cardId);
    
    if (!card) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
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
      return res.status(403).json({ message: '您没有权限修改此卡片' });
    }
    
    const checklists = getChecklists();
    
    // 计算新检查清单的位置
    const cardChecklists = checklists.filter(checklist => checklist.cardId === cardId);
    const maxPosition = cardChecklists.length > 0 
      ? Math.max(...cardChecklists.map(c => c.position)) 
      : -1;
    
    // 处理检查项
    const processedItems = (items || []).map((item, index) => ({
      id: uuidv4(),
      text: item.text,
      completed: item.completed || false,
      position: index
    }));
    
    const newChecklist = {
      id: uuidv4(),
      cardId,
      title,
      items: processedItems,
      position: maxPosition + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    checklists.push(newChecklist);
    saveChecklists(checklists);
    
    res.status(201).json({
      message: '检查清单创建成功',
      checklist: newChecklist
    });
  } catch (error) {
    console.error('创建检查清单错误:', error);
    res.status(500).json({ message: '创建检查清单失败' });
  }
});

// 更新检查清单
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, position } = req.body;
    const userId = req.user.id;
    
    const checklists = getChecklists();
    const checklistIndex = checklists.findIndex(c => c.id === id);
    
    if (checklistIndex === -1) {
      return res.status(404).json({ message: '检查清单不存在' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === checklists[checklistIndex].cardId);
    
    if (!card) {
      return res.status(404).json({ message: '卡片不存在' });
    }
    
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
      return res.status(403).json({ message: '您没有权限修改此检查清单' });
    }
    
    // 更新检查清单信息
    if (title) checklists[checklistIndex].title = title;
    if (position !== undefined) checklists[checklistIndex].position = position;
    checklists[checklistIndex].updatedAt = new Date().toISOString();
    
    saveChecklists(checklists);
    
    res.status(200).json({
      message: '检查清单更新成功',
      checklist: checklists[checklistIndex]
    });
  } catch (error) {
    console.error('更新检查清单错误:', error);
    res.status(500).json({ message: '更新检查清单失败' });
  }
});

// 添加检查项
router.post('/:checklistId/items', (req, res) => {
  try {
    const { checklistId } = req.params;
    const { text } = req.body;
    const userId = req.user.id;
    
    if (!text) {
      return res.status(400).json({ message: '请输入检查项内容' });
    }
    
    const checklists = getChecklists();
    const checklistIndex = checklists.findIndex(c => c.id === checklistId);
    
    if (checklistIndex === -1) {
      return res.status(404).json({ message: '检查清单不存在' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === checklists[checklistIndex].cardId);
    
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限修改此检查清单' });
    }
    
    // 计算新检查项的位置
    const items = checklists[checklistIndex].items;
    const maxPosition = items.length > 0 
      ? Math.max(...items.map(i => i.position)) 
      : -1;
    
    const newItem = {
      id: uuidv4(),
      text,
      completed: false,
      position: maxPosition + 1
    };
    
    checklists[checklistIndex].items.push(newItem);
    checklists[checklistIndex].updatedAt = new Date().toISOString();
    
    saveChecklists(checklists);
    
    res.status(201).json({
      message: '检查项添加成功',
      item: newItem
    });
  } catch (error) {
    console.error('添加检查项错误:', error);
    res.status(500).json({ message: '添加检查项失败' });
  }
});

// 更新检查项
router.put('/:checklistId/items/:itemId', (req, res) => {
  try {
    const { checklistId, itemId } = req.params;
    const { text, completed, position } = req.body;
    const userId = req.user.id;
    
    const checklists = getChecklists();
    const checklistIndex = checklists.findIndex(c => c.id === checklistId);
    
    if (checklistIndex === -1) {
      return res.status(404).json({ message: '检查清单不存在' });
    }
    
    const itemIndex = checklists[checklistIndex].items.findIndex(i => i.id === itemId);
    
    if (itemIndex === -1) {
      return res.status(404).json({ message: '检查项不存在' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === checklists[checklistIndex].cardId);
    
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限修改此检查项' });
    }
    
    // 更新检查项信息
    if (text !== undefined) checklists[checklistIndex].items[itemIndex].text = text;
    if (completed !== undefined) checklists[checklistIndex].items[itemIndex].completed = completed;
    if (position !== undefined) checklists[checklistIndex].items[itemIndex].position = position;
    checklists[checklistIndex].updatedAt = new Date().toISOString();
    
    saveChecklists(checklists);
    
    res.status(200).json({
      message: '检查项更新成功',
      item: checklists[checklistIndex].items[itemIndex]
    });
  } catch (error) {
    console.error('更新检查项错误:', error);
    res.status(500).json({ message: '更新检查项失败' });
  }
});

// 删除检查项
router.delete('/:checklistId/items/:itemId', (req, res) => {
  try {
    const { checklistId, itemId } = req.params;
    const userId = req.user.id;
    
    const checklists = getChecklists();
    const checklistIndex = checklists.findIndex(c => c.id === checklistId);
    
    if (checklistIndex === -1) {
      return res.status(404).json({ message: '检查清单不存在' });
    }
    
    const itemIndex = checklists[checklistIndex].items.findIndex(i => i.id === itemId);
    
    if (itemIndex === -1) {
      return res.status(404).json({ message: '检查项不存在' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === checklists[checklistIndex].cardId);
    
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限删除此检查项' });
    }
    
    // 删除检查项
    checklists[checklistIndex].items.splice(itemIndex, 1);
    checklists[checklistIndex].updatedAt = new Date().toISOString();
    
    // 重新调整位置
    checklists[checklistIndex].items.forEach((item, index) => {
      item.position = index;
    });
    
    saveChecklists(checklists);
    
    res.status(200).json({
      message: '检查项删除成功'
    });
  } catch (error) {
    console.error('删除检查项错误:', error);
    res.status(500).json({ message: '删除检查项失败' });
  }
});

// 删除检查清单
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const checklists = getChecklists();
    const checklistIndex = checklists.findIndex(c => c.id === id);
    
    if (checklistIndex === -1) {
      return res.status(404).json({ message: '检查清单不存在' });
    }
    
    // 验证权限
    const cards = getCards();
    const card = cards.find(c => c.id === checklists[checklistIndex].cardId);
    
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限删除此检查清单' });
    }
    
    // 删除检查清单
    const deletedChecklist = checklists.splice(checklistIndex, 1)[0];
    
    // 重新调整剩余检查清单的位置
    const cardChecklists = checklists.filter(checklist => checklist.cardId === deletedChecklist.cardId);
    cardChecklists.sort((a, b) => a.position - b.position);
    cardChecklists.forEach((checklist, index) => {
      checklist.position = index;
    });
    
    saveChecklists(checklists);
    
    res.status(200).json({
      message: '检查清单删除成功'
    });
  } catch (error) {
    console.error('删除检查清单错误:', error);
    res.status(500).json({ message: '删除检查清单失败' });
  }
});

module.exports = router;