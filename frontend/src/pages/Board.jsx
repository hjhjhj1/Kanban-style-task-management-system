import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useAuth } from '../contexts/AuthContext';
import useBoardStore from '../store/boardStore';
import webSocketService from '../services/websocket';
import SortableColumn from '../components/SortableColumn';
import SortableTask from '../components/SortableTask';
import TaskModal from '../components/TaskModal';
import AddTaskButton from '../components/AddTaskButton';

function Board() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    currentBoard,
    tasks,
    fetchBoard,
    fetchTasks,
    updateBoard,
    updateTask,
    createTask,
    handleRemoteTaskUpdate,
    handleRemoteTaskCreate,
    handleRemoteTaskDelete,
    handleRemoteColumnUpdate,
    handleRemoteCommentCreate,
    handleRemoteCommentUpdate,
    handleRemoteCommentDelete,
    clearCurrentBoard,
  } = useBoardStore();

  const [activeId, setActiveId] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [addingToColumn, setAddingToColumn] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (boardId) {
      fetchBoard(boardId);
      fetchTasks(boardId);
    }

    return () => {
      clearCurrentBoard();
    };
  }, [boardId, fetchBoard, fetchTasks, clearCurrentBoard]);

  useEffect(() => {
    if (user && boardId) {
      webSocketService.connect(user.id);
      webSocketService.joinBoard(boardId);

      const unsubTaskUpdate = webSocketService.on('task-update', (data) => {
        handleRemoteTaskUpdate(data.task);
      });

      const unsubTaskCreate = webSocketService.on('task-create', (data) => {
        handleRemoteTaskCreate(data.task);
      });

      const unsubTaskDelete = webSocketService.on('task-delete', (data) => {
        handleRemoteTaskDelete(data.taskId);
      });

      const unsubColumnUpdate = webSocketService.on('column-update', (data) => {
        handleRemoteColumnUpdate(data.columns);
      });

      const unsubCommentCreate = webSocketService.on('comment-create', (data) => {
        handleRemoteCommentCreate(data.comment);
      });

      const unsubCommentUpdate = webSocketService.on('comment-update', (data) => {
        handleRemoteCommentUpdate(data.comment);
      });

      const unsubCommentDelete = webSocketService.on('comment-delete', (data) => {
        handleRemoteCommentDelete(data.commentId, data.taskId);
      });

      return () => {
        unsubTaskUpdate();
        unsubTaskCreate();
        unsubTaskDelete();
        unsubColumnUpdate();
        unsubCommentCreate();
        unsubCommentUpdate();
        unsubCommentDelete();
        webSocketService.leaveBoard();
      };
    }
  }, [user, boardId, handleRemoteTaskUpdate, handleRemoteTaskCreate, handleRemoteTaskDelete, handleRemoteColumnUpdate, handleRemoteCommentCreate, handleRemoteCommentUpdate, handleRemoteCommentDelete]);

  const getTasksByColumn = useCallback((columnId) => {
    return tasks
      .filter((task) => task.columnId === columnId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [tasks]);

  const findContainer = useCallback((id) => {
    if (id in tasks.reduce((acc, task) => ({ ...acc, [task.id]: true }), {})) {
      const task = tasks.find((t) => t.id === id);
      return task?.columnId;
    }
    return id;
  }, [tasks]);

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer) return;

    const isTask = tasks.some((t) => t.id === activeId);

    if (isTask) {
      const activeTasks = getTasksByColumn(activeContainer);
      const overTasks = getTasksByColumn(overContainer);

      const activeIndex = activeTasks.findIndex((t) => t.id === activeId);
      const overIndex = overTasks.findIndex((t) => t.id === overId);

      if (activeContainer === overContainer) {
        if (activeIndex === overIndex) return;

        const newTasks = arrayMove(activeTasks, activeIndex, overIndex);
        newTasks.forEach((task, index) => {
          updateTask(task.id, { order: index });
        });
      } else {
        const movedTask = tasks.find((t) => t.id === activeId);
        if (movedTask) {
          const newOverTasks = [...overTasks];
          const insertIndex = overIndex !== -1 ? overIndex : newOverTasks.length;
          newOverTasks.splice(insertIndex, 0, movedTask);

          await updateTask(activeId, {
            columnId: overContainer,
            order: insertIndex,
          });

          const remainingTasks = activeTasks.filter((t) => t.id !== activeId);
          remainingTasks.forEach((task, index) => {
            updateTask(task.id, { order: index });
          });

          newOverTasks.forEach((task, index) => {
            if (task.id !== activeId) {
              updateTask(task.id, { order: index });
            }
          });
        }
      }
    } else {
      const columns = currentBoard?.columns || [];
      const activeIndex = columns.findIndex((c) => c.id === activeId);
      const overIndex = columns.findIndex((c) => c.id === overId);

      if (activeIndex !== -1 && overIndex !== -1) {
        const newColumns = arrayMove(columns, activeIndex, overIndex);
        newColumns.forEach((col, index) => {
          col.order = index;
        });
        await updateBoard(boardId, { columns: newColumns });
      }
    }
  };

  const handleAddTask = (columnId) => {
    setAddingToColumn(columnId);
    setSelectedTask(null);
    setIsAddingTask(true);
    setShowTaskModal(true);
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setIsAddingTask(false);
    setShowTaskModal(true);
  };

  const handleSaveTask = async (taskData) => {
    if (isAddingTask) {
      const columnTasks = getTasksByColumn(addingToColumn);
      await createTask({
        ...taskData,
        boardId,
        columnId: addingToColumn,
        order: columnTasks.length,
      });
    } else if (selectedTask) {
      await updateTask(selectedTask.id, taskData);
    }
    setShowTaskModal(false);
    setSelectedTask(null);
    setIsAddingTask(false);
  };

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  if (!currentBoard) {
    return (
      <div className="board-page">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  const columns = currentBoard.columns || [];
  const sortedColumns = [...columns].sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <div className="board-page">
      <header className="board-header">
        <div className="header-left">
          <button className="btn-back" onClick={() => navigate('/dashboard')}>
            ← 返回
          </button>
          <h1>{currentBoard.title}</h1>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortedColumns.map((col) => col.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="board-columns">
            {sortedColumns.map((column) => {
              const columnTasks = getTasksByColumn(column.id);
              return (
                <SortableColumn key={column.id} column={column}>
                  <SortableContext
                    items={columnTasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="task-list">
                      {columnTasks.map((task) => (
                        <SortableTask
                          key={task.id}
                          task={task}
                          onClick={() => handleTaskClick(task)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                  <AddTaskButton onClick={() => handleAddTask(column.id)} />
                </SortableColumn>
              );
            })}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeTask ? (
            <div className="task-card dragging">
              <div className="task-header">
                <h4>{activeTask.title}</h4>
              </div>
              {activeTask.description && (
                <p className="task-description">{activeTask.description}</p>
              )}
              {activeTask.tags?.length > 0 && (
                <div className="task-tags">
                  {activeTask.tags.slice(0, 3).map((tag, index) => (
                    <span
                      key={index}
                      className="tag"
                      style={{ backgroundColor: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
              {activeTask.dueDate && (
                <div className="task-due-date">
                  📅 {new Date(activeTask.dueDate).toLocaleDateString('zh-CN')}
                </div>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {showTaskModal && (
        <TaskModal
          task={isAddingTask ? null : selectedTask}
          onClose={() => {
            setShowTaskModal(false);
            setSelectedTask(null);
            setIsAddingTask(false);
          }}
          onSave={handleSaveTask}
          isNew={isAddingTask}
          boardId={boardId}
        />
      )}
    </div>
  );
}

export default Board;
