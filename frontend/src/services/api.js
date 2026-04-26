import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 添加token到请求头
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理响应错误
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // 处理401错误（未授权）
    if (error.response && error.response.status === 401) {
      // 清除token
      localStorage.removeItem('token');
      // 如果不是在登录页面，重定向到登录页面
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// API服务对象
const apiService = {
  // 用户相关
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (username, email, password) => api.post('/auth/register', { username, email, password }),
  getCurrentUser: () => api.get('/auth/me'),

  // 看板相关
  getBoards: () => api.get('/boards'),
  getBoard: (boardId) => api.get(`/boards/${boardId}`),
  createBoard: (data) => api.post('/boards', data),
  updateBoard: (boardId, data) => api.put(`/boards/${boardId}`, data),
  deleteBoard: (boardId) => api.delete(`/boards/${boardId}`),

  // 列表相关
  getLists: (boardId) => api.get(`/lists/board/${boardId}`),
  createList: (data) => api.post('/lists', data),
  updateList: (listId, data) => api.put(`/lists/${listId}`, data),
  reorderLists: (boardId, order) => api.put(`/lists/reorder/${boardId}`, { order }),
  deleteList: (listId) => api.delete(`/lists/${listId}`),

  // 卡片相关
  getCards: (listId) => api.get(`/cards/list/${listId}`),
  getCard: (cardId) => api.get(`/cards/${cardId}`),
  createCard: (data) => api.post('/cards', data),
  updateCard: (cardId, data) => api.put(`/cards/${cardId}`, data),
  moveCard: (cardId, newListId, newPosition) => 
    api.put(`/cards/move/${cardId}`, { newListId, newPosition }),
  deleteCard: (cardId) => api.delete(`/cards/${cardId}`),

  // 评论相关
  getComments: (cardId) => api.get(`/comments/card/${cardId}`),
  createComment: (data) => api.post('/comments', data),
  updateComment: (commentId, data) => api.put(`/comments/${commentId}`, data),
  deleteComment: (commentId) => api.delete(`/comments/${commentId}`),

  // 检查清单相关
  getChecklists: (cardId) => api.get(`/checklists/card/${cardId}`),
  createChecklist: (data) => api.post('/checklists', data),
  updateChecklist: (checklistId, data) => api.put(`/checklists/${checklistId}`, data),
  addChecklistItem: (checklistId, text) => 
    api.post(`/checklists/${checklistId}/items`, { text }),
  updateChecklistItem: (checklistId, itemId, data) => 
    api.put(`/checklists/${checklistId}/items/${itemId}`, data),
  deleteChecklistItem: (checklistId, itemId) => 
    api.delete(`/checklists/${checklistId}/items/${itemId}`),
  deleteChecklist: (checklistId) => api.delete(`/checklists/${checklistId}`)
};

export default api;