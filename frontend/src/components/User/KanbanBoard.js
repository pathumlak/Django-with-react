import React, { useState, useEffect } from 'react';
import { userAPI } from '../../services/api';
import './KanbanBoard.css';

const KanbanBoard = () => {
    const [kanban, setKanban] = useState({
        pending: [],
        in_progress: [],
        completed: [],
    });
    const [counts, setCounts] = useState({
        pending: 0,
        in_progress: 0,
        completed: 0,
        total: 0,
    });
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [message, setMessage] = useState(null);
    const [draggedTodo, setDraggedTodo] = useState(null);

    useEffect(() => {
        fetchKanban();
    }, []);

    const fetchKanban = async (searchQuery = '') => {
        try {
            setLoading(true);
            const response = await userAPI.getKanban({ search: searchQuery });
            if (response.data.success) {
                setKanban(response.data.kanban);
                setCounts(response.data.counts);
            }
        } catch (err) {
            console.error('Failed to fetch kanban:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchKanban(search);
    };

    const handleDragStart = (e, todo, sourceStatus) => {
        setDraggedTodo({ ...todo, sourceStatus });
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.currentTarget.classList.add('drag-over');
    };

    const handleDragLeave = (e) => {
        e.currentTarget.classList.remove('drag-over');
    };

    const handleDrop = async (e, targetStatus) => {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        
        if (!draggedTodo || draggedTodo.sourceStatus === targetStatus) {
            setDraggedTodo(null);
            return;
        }

        // Optimistic update
        const updatedKanban = { ...kanban };
        const sourceList = [...updatedKanban[draggedTodo.sourceStatus]];
        const targetList = [...updatedKanban[targetStatus]];
        
        const todoIndex = sourceList.findIndex(t => t.id === draggedTodo.id);
        if (todoIndex > -1) {
            const [movedTodo] = sourceList.splice(todoIndex, 1);
            movedTodo.status = targetStatus;
            targetList.unshift(movedTodo);
            
            updatedKanban[draggedTodo.sourceStatus] = sourceList;
            updatedKanban[targetStatus] = targetList;
            setKanban(updatedKanban);
            
            // Update counts
            setCounts(prev => ({
                ...prev,
                [draggedTodo.sourceStatus]: prev[draggedTodo.sourceStatus] - 1,
                [targetStatus]: prev[targetStatus] + 1,
            }));
        }

        try {
            const response = await userAPI.updateTodoStatus(draggedTodo.id, targetStatus);
            if (response.data.success) {
                setMessage({ 
                    type: 'success', 
                    text: `Task moved to ${targetStatus.replace('_', ' ')}!` 
                });
                setTimeout(() => setMessage(null), 2000);
            }
        } catch (err) {
            // Revert on error
            fetchKanban(search);
            setMessage({ type: 'error', text: 'Failed to update status' });
            setTimeout(() => setMessage(null), 3000);
        }
        
        setDraggedTodo(null);
    };

    const getPriorityClass = (priority) => {
        switch (priority) {
            case 'high': return 'priority-high';
            case 'medium': return 'priority-medium';
            case 'low': return 'priority-low';
            default: return '';
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return null;
        return new Date(dateString).toLocaleDateString();
    };

    const isOverdue = (dueDate) => {
        if (!dueDate) return false;
        return new Date(dueDate) < new Date();
    };

    const columns = [
        { id: 'pending', title: '📋 Pending', color: '#ff9800' },
        { id: 'in_progress', title: '🔄 In Progress', color: '#2196f3' },
        { id: 'completed', title: '✅ Completed', color: '#4caf50' },
    ];

    if (loading) {
        return (
            <div className="kanban-loading">
                <div className="spinner"></div>
                <p>Loading your tasks...</p>
            </div>
        );
    }

    return (
        <div className="kanban-container">
            <div className="kanban-header">
                <h2>📌 My Tasks</h2>
                <div className="task-summary">
                    <span className="summary-item total">Total: {counts.total}</span>
                    <span className="summary-item pending">Pending: {counts.pending}</span>
                    <span className="summary-item progress">In Progress: {counts.in_progress}</span>
                    <span className="summary-item completed">Completed: {counts.completed}</span>
                </div>
            </div>

            {message && (
                <div className={`kanban-message ${message.type}`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleSearch} className="kanban-search">
                <input
                    type="text"
                    placeholder="Search tasks..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit">🔍 Search</button>
                {search && (
                    <button 
                        type="button" 
                        className="clear-btn"
                        onClick={() => { setSearch(''); fetchKanban(''); }}
                    >
                        ✕ Clear
                    </button>
                )}
            </form>

            <div className="kanban-board">
                {columns.map(column => (
                    <div 
                        key={column.id}
                        className="kanban-column"
                        onDragOver={handleDragOver}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, column.id)}
                    >
                        <div 
                            className="column-header"
                            style={{ borderTopColor: column.color }}
                        >
                            <h3>{column.title}</h3>
                            <span className="count">{counts[column.id]}</span>
                        </div>
                        <div className="column-content">
                            {kanban[column.id].length === 0 ? (
                                <div className="empty-column">
                                    <p>No tasks</p>
                                    <span>Drag tasks here</span>
                                </div>
                            ) : (
                                kanban[column.id].map(todo => (
                                    <div
                                        key={todo.id}
                                        className={`kanban-card ${getPriorityClass(todo.priority)}`}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, todo, column.id)}
                                    >
                                        <div className="card-header">
                                            <span className={`priority-badge ${getPriorityClass(todo.priority)}`}>
                                                {todo.priority}
                                            </span>
                                            {todo.due_date && (
                                                <span className={`due-date ${isOverdue(todo.due_date) && column.id !== 'completed' ? 'overdue' : ''}`}>
                                                    📅 {formatDate(todo.due_date)}
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="card-title">{todo.title}</h4>
                                        {todo.description && (
                                            <p className="card-description">
                                                {todo.description.length > 100 
                                                    ? todo.description.substring(0, 100) + '...' 
                                                    : todo.description}
                                            </p>
                                        )}
                                        <div className="card-footer">
                                            <span className="assigned-by">
                                                👤 {todo.created_by_name}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <div className="kanban-help">
                <p>💡 <strong>Tip:</strong> Drag and drop tasks between columns to change their status</p>
            </div>
        </div>
    );
};

export default KanbanBoard;
