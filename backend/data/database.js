const fs = require('fs');
const path = require('path');

// 数据库文件路径
const DATA_DIR = path.join(__dirname, '.');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const BOARDS_FILE = path.join(DATA_DIR, 'boards.json');
const LISTS_FILE = path.join(DATA_DIR, 'lists.json');
const CARDS_FILE = path.join(DATA_DIR, 'cards.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const CHECKLISTS_FILE = path.join(DATA_DIR, 'checklists.json');

// 确保数据目录存在
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// 读取JSON文件
function readJSONFile(filePath, defaultData = []) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
    return defaultData;
  } catch (error) {
    console.error(`读取文件 ${filePath} 失败:`, error.message);
    return defaultData;
  }
}

// 写入JSON文件
function writeJSONFile(filePath, data) {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`写入文件 ${filePath} 失败:`, error.message);
    return false;
  }
}

// 初始化数据库文件
function initDatabase() {
  ensureDataDir();
  
  // 初始化空的JSON文件
  if (!fs.existsSync(USERS_FILE)) writeJSONFile(USERS_FILE, []);
  if (!fs.existsSync(BOARDS_FILE)) writeJSONFile(BOARDS_FILE, []);
  if (!fs.existsSync(LISTS_FILE)) writeJSONFile(LISTS_FILE, []);
  if (!fs.existsSync(CARDS_FILE)) writeJSONFile(CARDS_FILE, []);
  if (!fs.existsSync(COMMENTS_FILE)) writeJSONFile(COMMENTS_FILE, []);
  if (!fs.existsSync(CHECKLISTS_FILE)) writeJSONFile(CHECKLISTS_FILE, []);
}

// 导出数据操作函数
module.exports = {
  // 初始化
  initDatabase,
  
  // 用户相关操作
  getUsers: () => readJSONFile(USERS_FILE, []),
  saveUsers: (users) => writeJSONFile(USERS_FILE, users),
  
  // 看板相关操作
  getBoards: () => readJSONFile(BOARDS_FILE, []),
  saveBoards: (boards) => writeJSONFile(BOARDS_FILE, boards),
  
  // 列表相关操作
  getLists: () => readJSONFile(LISTS_FILE, []),
  saveLists: (lists) => writeJSONFile(LISTS_FILE, lists),
  
  // 卡片相关操作
  getCards: () => readJSONFile(CARDS_FILE, []),
  saveCards: (cards) => writeJSONFile(CARDS_FILE, cards),
  
  // 评论相关操作
  getComments: () => readJSONFile(COMMENTS_FILE, []),
  saveComments: (comments) => writeJSONFile(COMMENTS_FILE, comments),
  
  // 检查清单相关操作
  getChecklists: () => readJSONFile(CHECKLISTS_FILE, []),
  saveChecklists: (checklists) => writeJSONFile(CHECKLISTS_FILE, checklists)
};

// 初始化数据库
initDatabase();