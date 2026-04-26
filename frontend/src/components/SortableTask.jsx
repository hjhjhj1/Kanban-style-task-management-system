import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableTask({ task, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'task',
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="task-card"
      onClick={(e) => {
        if (!isDragging) {
          onClick && onClick();
        }
      }}
    >
      <div className="task-header">
        <h4>{task.title}</h4>
      </div>
      {task.description && (
        <p className="task-description">{task.description}</p>
      )}
      {task.tags?.length > 0 && (
        <div className="task-tags">
          {task.tags.slice(0, 3).map((tag, index) => (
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
      {task.dueDate && (
        <div className={`task-due-date ${isOverdue ? 'overdue' : ''}`}>
          📅 {new Date(task.dueDate).toLocaleDateString('zh-CN')}
        </div>
      )}
    </div>
  );
}

export default SortableTask;
