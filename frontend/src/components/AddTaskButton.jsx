import React from 'react';

function AddTaskButton({ onClick }) {
  return (
    <button className="add-task-btn" onClick={onClick}>
      + 添加任务
    </button>
  );
}

export default AddTaskButton;
