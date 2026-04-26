const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getLists, saveLists, getBoards, getCards } = require('../data/database');

const router = express.Router();

// 获取看板的所有列表
router.get('/board/:boardId', (req, res) => {
  try {
    const { boardId } = req.params;
    const userId = req.user.id;
    const boards = getBoards();
    
    const board = boards.find(b => b.id === boardId);
    
    if (!board) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限
    if (board.ownerId !== userId && 
        (!board.members || !board.members.includes(userId))) {
      return res.status(403).json({ message: '您没有权限访问此看板' });
    }
    
    const lists = getLists().filter(list => list.boardId === boardId);
    
    // 按位置排序
    lists.sort((a, b) => a.position - b.position);
    
    res.status(200).json({
      lists
    });
  } catch (error) {
    console.error('获取列表错误:', error);
    res.status(500).json({ message: '获取列表失败' });
  }
});

// 创建新列表
router.post('/', (req, res) => {
  try {
    const { boardId, title } = req.body;
    const userId = req.user.id;
    
    if (!boardId || !title) {
      return res.status(400).json({ message: '请填写所有必填字段' });
    }
    
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    
    if (!board) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限
    if (board.ownerId !== userId && 
        (!board.members || !board.members.includes(userId))) {
      return res.status(403).json({ message: '您没有权限修改此看板' });
    }
    
    const lists = getLists();
    
    // 计算新列表的位置（放在最后）
    const boardLists = lists.filter(list => list.boardId === boardId);
    const maxPosition = boardLists.length > 0 
      ? Math.max(...boardLists.map(l => l.position)) 
      : -1;
    
    const newList = {
      id: uuidv4(),
      boardId,
      title,
      position: maxPosition + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    lists.push(newList);
    saveLists(lists);
    
    res.status(201).json({
      message: '列表创建成功',
      list: newList
    });
  } catch (error) {
    console.error('创建列表错误:', error);
    res.status(500).json({ message: '创建列表失败' });
  }
});

// 更新列表
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, position } = req.body;
    const userId = req.user.id;
    
    const lists = getLists();
    const listIndex = lists.findIndex(l => l.id === id);
    
    if (listIndex === -1) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    // 验证权限
    const boards = getBoards();
    const board = boards.find(b => b.id === lists[listIndex].boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限修改此列表' });
    }
    
    // 更新列表信息
    if (title) lists[listIndex].title = title;
    if (position !== undefined) lists[listIndex].position = position;
    lists[listIndex].updatedAt = new Date().toISOString();
    
    saveLists(lists);
    
    res.status(200).json({
      message: '列表更新成功',
      list: lists[listIndex]
    });
  } catch (error) {
    console.error('更新列表错误:', error);
    res.status(500).json({ message: '更新列表失败' });
  }
});

// 重新排序列表（拖拽）
router.put('/reorder/:boardId', (req, res) => {
  try {
    const { boardId } = req.params;
    const { order } = req.body;
    const userId = req.user.id;
    
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    
    if (!board) {
      return res.status(404).json({ message: '看板不存在' });
    }
    
    // 验证权限
    if (board.ownerId !== userId && 
        (!board.members || !board.members.includes(userId))) {
      return res.status(403).json({ message: '您没有权限修改此看板' });
    }
    
    if (!order || !Array.isArray(order)) {
      return res.status(400).json({ message: '请提供正确的排序数据' });
    }
    
    const lists = getLists();
    
    // 更新每个列表的位置
    order.forEach((listId, index) => {
      const listIndex = lists.findIndex(l => l.id === listId);
      if (listIndex !== -1) {
        lists[listIndex].position = index;
        lists[listIndex].updatedAt = new Date().toISOString();
      }
    });
    
    saveLists(lists);
    
    // 返回更新后的列表
    const updatedLists = lists.filter(list => list.boardId === boardId)
      .sort((a, b) => a.position - b.position);
    
    res.status(200).json({
      message: '列表排序成功',
      lists: updatedLists
    });
  } catch (error) {
    console.error('排序列表错误:', error);
    res.status(500).json({ message: '排序列表失败' });
  }
});

// 删除列表
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const lists = getLists();
    const listIndex = lists.findIndex(l => l.id === id);
    
    if (listIndex === -1) {
      return res.status(404).json({ message: '列表不存在' });
    }
    
    // 验证权限
    const boards = getBoards();
    const board = boards.find(b => b.id === lists[listIndex].boardId);
    
    if (!board || 
        (board.ownerId !== userId && 
         (!board.members || !board.members.includes(userId)))) {
      return res.status(403).json({ message: '您没有权限删除此列表' });
    }
    
    // 删除列表
    const deletedList = lists.splice(listIndex, 1)[0];
    
    // 重新调整剩余列表的位置
    const boardLists = lists.filter(list => list.boardId === deletedList.boardId);
    boardLists.sort((a, b) => a.position - b.position);
    boardLists.forEach((list, index) => {
      list.position = index;
    });
    
    saveLists(lists);
    
    res.status(200).json({
      message: '列表删除成功'
    });
  } catch (error) {
    console.error('删除列表错误:', error);
    res.status(500).json({ message: '删除列表失败' });
  }
});

module.exports = router;