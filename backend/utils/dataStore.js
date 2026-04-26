const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const BOARDS_FILE = path.join(DATA_DIR, 'boards.json');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');

let users = [];
let boards = [];
let tasks = [];
let comments = [];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadData() {
  ensureDataDir();
  
  if (fs.existsSync(USERS_FILE)) {
    try {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      users = JSON.parse(data);
    } catch (e) {
      users = [];
    }
  }
  
  if (fs.existsSync(BOARDS_FILE)) {
    try {
      const data = fs.readFileSync(BOARDS_FILE, 'utf8');
      boards = JSON.parse(data);
    } catch (e) {
      boards = [];
    }
  }
  
  if (fs.existsSync(TASKS_FILE)) {
    try {
      const data = fs.readFileSync(TASKS_FILE, 'utf8');
      tasks = JSON.parse(data);
    } catch (e) {
      tasks = [];
    }
  }
  
  if (fs.existsSync(COMMENTS_FILE)) {
    try {
      const data = fs.readFileSync(COMMENTS_FILE, 'utf8');
      comments = JSON.parse(data);
    } catch (e) {
      comments = [];
    }
  }
}

function saveUsers() {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function saveBoards() {
  fs.writeFileSync(BOARDS_FILE, JSON.stringify(boards, null, 2), 'utf8');
}

function saveTasks() {
  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
}

function saveComments() {
  fs.writeFileSync(COMMENTS_FILE, JSON.stringify(comments, null, 2), 'utf8');
}

function initDataStore() {
  loadData();
  
  if (users.length === 0) {
    console.log('初始化数据存储...');
    saveUsers();
    saveBoards();
    saveTasks();
    saveComments();
  }
}

module.exports = {
  initDataStore,
  getUsers: () => users,
  findUserByEmail: (email) => users.find(u => u.email === email),
  findUserById: (id) => users.find(u => u.id === id),
  createUser: (user) => {
    users.push(user);
    saveUsers();
    return user;
  },
  
  getBoards: () => boards,
  findBoardById: (id) => boards.find(b => b.id === id),
  getBoardsByUser: (userId) => boards.filter(b => b.userId === userId),
  createBoard: (board) => {
    boards.push(board);
    saveBoards();
    return board;
  },
  updateBoard: (id, updates) => {
    const index = boards.findIndex(b => b.id === id);
    if (index !== -1) {
      boards[index] = { ...boards[index], ...updates };
      saveBoards();
      return boards[index];
    }
    return null;
  },
  deleteBoard: (id) => {
    const index = boards.findIndex(b => b.id === id);
    if (index !== -1) {
      boards.splice(index, 1);
      saveBoards();
      return true;
    }
    return false;
  },
  
  getTasks: () => tasks,
  findTaskById: (id) => tasks.find(t => t.id === id),
  getTasksByBoard: (boardId) => tasks.filter(t => t.boardId === boardId),
  createTask: (task) => {
    tasks.push(task);
    saveTasks();
    return task;
  },
  updateTask: (id, updates) => {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updates };
      saveTasks();
      return tasks[index];
    }
    return null;
  },
  deleteTask: (id) => {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      tasks.splice(index, 1);
      saveTasks();
      return true;
    }
    return false;
  },
  
  getComments: () => comments,
  findCommentById: (id) => comments.find(c => c.id === id),
  getCommentsByTask: (taskId) => comments.filter(c => c.taskId === taskId),
  createComment: (comment) => {
    comments.push(comment);
    saveComments();
    return comment;
  },
  updateComment: (id, updates) => {
    const index = comments.findIndex(c => c.id === id);
    if (index !== -1) {
      comments[index] = { ...comments[index], ...updates };
      saveComments();
      return comments[index];
    }
    return null;
  },
  deleteComment: (id) => {
    const index = comments.findIndex(c => c.id === id);
    if (index !== -1) {
      comments.splice(index, 1);
      saveComments();
      return true;
    }
    return false;
  }
};
