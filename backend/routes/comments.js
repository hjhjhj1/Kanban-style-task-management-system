const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getComments, saveComments, getCards, getLists, getBoards } = require('../data/database');

const router = express.Router();

// 获取卡片的所有评论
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
    
    const comments = getComments().filter(comment => comment.cardId === cardId);
    
    // 按创建时间排序
    comments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    
    res.status(200).json({
      comments
    });
  } catch (error) {
    console.error('获取评论错误:', error);
    res.status(500).json({ message: '获取评论失败' });
  }
});

// 创建新评论
router.post('/', (req, res) => {
  try {
    const { cardId, content } = req.body;
    const userId = req.user.id;
    
    if (!cardId || !content) {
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
    
    const comments = getComments();
    
    const newComment = {
      id: uuidv4(),
      cardId,
      userId,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    comments.push(newComment);
    saveComments(comments);
    
    res.status(201).json({
      message: '评论创建成功',
      comment: newComment
    });
  } catch (error) {
    console.error('创建评论错误:', error);
    res.status(500).json({ message: '创建评论失败' });
  }
});

// 更新评论
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    
    const comments = getComments();
    const commentIndex = comments.findIndex(c => c.id === id);
    
    if (commentIndex === -1) {
      return res.status(404).json({ message: '评论不存在' });
    }
    
    // 验证权限（只有评论创建者可以修改）
    if (comments[commentIndex].userId !== userId) {
      return res.status(403).json({ message: '您没有权限修改此评论' });
    }
    
    if (content) {
      comments[commentIndex].content = content;
      comments[commentIndex].updatedAt = new Date().toISOString();
    }
    
    saveComments(comments);
    
    res.status(200).json({
      message: '评论更新成功',
      comment: comments[commentIndex]
    });
  } catch (error) {
    console.error('更新评论错误:', error);
    res.status(500).json({ message: '更新评论失败' });
  }
});

// 删除评论
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const comments = getComments();
    const commentIndex = comments.findIndex(c => c.id === id);
    
    if (commentIndex === -1) {
      return res.status(404).json({ message: '评论不存在' });
    }
    
    // 验证权限（只有评论创建者或看板所有者可以删除）
    const cards = getCards();
    const card = cards.find(c => c.id === comments[commentIndex].cardId);
    
    const lists = getLists();
    const list = lists.find(l => l.id === card.listId);
    
    const boards = getBoards();
    const board = boards.find(b => b.id === list.boardId);
    
    const isCommentOwner = comments[commentIndex].userId === userId;
    const isBoardOwner = board && board.ownerId === userId;
    
    if (!isCommentOwner && !isBoardOwner) {
      return res.status(403).json({ message: '您没有权限删除此评论' });
    }
    
    // 删除评论
    comments.splice(commentIndex, 1);
    saveComments(comments);
    
    res.status(200).json({
      message: '评论删除成功'
    });
  } catch (error) {
    console.error('删除评论错误:', error);
    res.status(500).json({ message: '删除评论失败' });
  }
});

module.exports = router;