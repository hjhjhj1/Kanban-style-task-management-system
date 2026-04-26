import { create } from 'zustand';
import { boardApi, taskApi, commentApi } from '../services/api';
import webSocketService from '../services/websocket';

const useBoardStore = create((set, get) => ({
  boards: [],
  currentBoard: null,
  tasks: [],
  comments: {},
  loading: false,
  error: null,

  fetchBoards: async () => {
    set({ loading: true, error: null });
    try {
      const response = await boardApi.getAll();
      set({ boards: response.data, loading: false });
    } catch (error) {
      set({ error: error.response?.data?.error || '获取看板列表失败', loading: false });
    }
  },

  createBoard: async (data) => {
    set({ loading: true, error: null });
    try {
      const response = await boardApi.create(data);
      const newBoard = response.data;
      set((state) => ({
        boards: [...state.boards, newBoard],
        loading: false
      }));
      webSocketService.sendBoardCreate(newBoard);
      return newBoard;
    } catch (error) {
      set({ error: error.response?.data?.error || '创建看板失败', loading: false });
      return null;
    }
  },

  deleteBoard: async (boardId) => {
    set({ loading: true, error: null });
    try {
      await boardApi.delete(boardId);
      set((state) => ({
        boards: state.boards.filter((b) => b.id !== boardId),
        loading: false
      }));
      webSocketService.sendBoardDelete(boardId);
      return true;
    } catch (error) {
      set({ error: error.response?.data?.error || '删除看板失败', loading: false });
      return false;
    }
  },

  fetchBoard: async (boardId) => {
    set({ loading: true, error: null });
    try {
      const response = await boardApi.getById(boardId);
      set({ currentBoard: response.data, loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '获取看板失败', loading: false });
      return null;
    }
  },

  updateBoard: async (boardId, data) => {
    try {
      const response = await boardApi.update(boardId, data);
      set((state) => ({
        currentBoard: response.data,
        boards: state.boards.map((b) =>
          b.id === boardId ? response.data : b
        )
      }));
      webSocketService.sendColumnUpdate(response.data.columns);
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '更新看板失败' });
      return null;
    }
  },

  fetchTasks: async (boardId) => {
    set({ loading: true, error: null });
    try {
      const response = await taskApi.getByBoard(boardId);
      set({ tasks: response.data, loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '获取任务列表失败', loading: false });
      return [];
    }
  },

  createTask: async (data) => {
    try {
      const response = await taskApi.create(data);
      set((state) => ({
        tasks: [...state.tasks, response.data]
      }));
      webSocketService.sendTaskCreate(response.data);
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '创建任务失败' });
      return null;
    }
  },

  updateTask: async (taskId, data) => {
    try {
      const response = await taskApi.update(taskId, data);
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId ? response.data : t
        )
      }));
      webSocketService.sendTaskUpdate(response.data);
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '更新任务失败' });
      return null;
    }
  },

  deleteTask: async (taskId) => {
    try {
      await taskApi.delete(taskId);
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== taskId)
      }));
      webSocketService.sendTaskDelete(taskId);
      return true;
    } catch (error) {
      set({ error: error.response?.data?.error || '删除任务失败' });
      return false;
    }
  },

  fetchComments: async (taskId) => {
    try {
      const response = await commentApi.getByTask(taskId);
      set((state) => ({
        comments: {
          ...state.comments,
          [taskId]: response.data
        }
      }));
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.error || '获取评论失败' });
      return [];
    }
  },

  createComment: async (data) => {
    try {
      const response = await commentApi.create(data);
      const newComment = response.data;
      set((state) => ({
        comments: {
          ...state.comments,
          [newComment.taskId]: [
            ...(state.comments[newComment.taskId] || []),
            newComment
          ]
        }
      }));
      webSocketService.sendCommentCreate(newComment);
      return newComment;
    } catch (error) {
      set({ error: error.response?.data?.error || '创建评论失败' });
      return null;
    }
  },

  updateComment: async (commentId, data) => {
    try {
      const response = await commentApi.update(commentId, data);
      const updatedComment = response.data;
      set((state) => ({
        comments: {
          ...state.comments,
          [updatedComment.taskId]: state.comments[updatedComment.taskId]?.map(
            (c) => (c.id === commentId ? updatedComment : c)
          )
        }
      }));
      webSocketService.sendCommentUpdate(updatedComment);
      return updatedComment;
    } catch (error) {
      set({ error: error.response?.data?.error || '更新评论失败' });
      return null;
    }
  },

  deleteComment: async (commentId, taskId) => {
    try {
      await commentApi.delete(commentId);
      set((state) => ({
        comments: {
          ...state.comments,
          [taskId]: state.comments[taskId]?.filter((c) => c.id !== commentId)
        }
      }));
      webSocketService.sendCommentDelete(commentId, taskId);
      return true;
    } catch (error) {
      set({ error: error.response?.data?.error || '删除评论失败' });
      return false;
    }
  },

  handleRemoteTaskUpdate: (task) => {
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === task.id ? task : t
      )
    }));
  },

  handleRemoteTaskCreate: (task) => {
    set((state) => ({
      tasks: [...state.tasks, task]
    }));
  },

  handleRemoteTaskDelete: (taskId) => {
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId)
    }));
  },

  handleRemoteColumnUpdate: (columns) => {
    set((state) => ({
      currentBoard: state.currentBoard ? {
        ...state.currentBoard,
        columns
      } : null
    }));
  },

  handleRemoteBoardCreate: (board) => {
    set((state) => ({
      boards: [...state.boards, board]
    }));
  },

  handleRemoteBoardDelete: (boardId) => {
    set((state) => ({
      boards: state.boards.filter((b) => b.id !== boardId)
    }));
  },

  handleRemoteBoardUpdate: (board) => {
    set((state) => ({
      boards: state.boards.map((b) =>
        b.id === board.id ? board : b
      ),
      currentBoard: state.currentBoard?.id === board.id ? board : state.currentBoard
    }));
  },

  handleRemoteCommentCreate: (comment) => {
    set((state) => ({
      comments: {
        ...state.comments,
        [comment.taskId]: [
          ...(state.comments[comment.taskId] || []),
          comment
        ]
      }
    }));
  },

  handleRemoteCommentUpdate: (comment) => {
    set((state) => ({
      comments: {
        ...state.comments,
        [comment.taskId]: state.comments[comment.taskId]?.map(
          (c) => (c.id === comment.id ? comment : c)
        )
      }
    }));
  },

  handleRemoteCommentDelete: (commentId, taskId) => {
    set((state) => ({
      comments: {
        ...state.comments,
        [taskId]: state.comments[taskId]?.filter((c) => c.id !== commentId)
      }
    }));
  },

  clearCurrentBoard: () => {
    set({ currentBoard: null, tasks: [], comments: {} });
  }
}));

export default useBoardStore;
