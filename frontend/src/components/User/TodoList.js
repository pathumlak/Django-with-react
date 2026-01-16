import React, { useState, useEffect } from 'react';
import { userAPI } from '../../services/api';
import './TodoList.css';

const TodoList = () => {
    const [todos, setTodos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        total_pages: 1,
        total_items: 0,
        has_next: false,
        has_previous: false,
    });

    useEffect(() => {
        fetchTodos();
    }, []);

    const fetchTodos = async (page = 1) => {
        try {
            setLoading(true);
            const response = await userAPI.getTodos({
                page,
                page_size: 5,
                search,
                status: statusFilter,
            });
            if (response.data.success) {
                setTodos(response.data.todos);
                setPagination(response.data.pagination);
            }
        } catch (err) {
            console.error('Failed to fetch todos:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchTodos(1);
    };

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'pending': return 'status-pending';
            case 'in_progress': return 'status-progress';
            case 'completed': return 'status-completed';
            default: return '';
        }
    };

    const getPriorityBadgeClass = (priority) => {
        switch (priority) {
            case 'low': return 'priority-low';
            case 'medium': return 'priority-medium';
            case 'high': return 'priority-high';
            default: return '';
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString();
    };

    return (
        <div className="todo-list-container">
            <div className="list-header">
                <h3>📋 My Tasks (Table View)</h3>
            </div>

            {/* Search and Filter */}
            <div className="filters-row">
                <form onSubmit={handleSearch} className="search-form">
                    <input
                        type="text"
                        placeholder="Search tasks..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="search-input"
                    />
                    <button type="submit" className="search-btn">🔍</button>
                </form>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setTimeout(() => fetchTodos(1), 0);
                    }}
                    className="filter-select"
                >
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>
            </div>

            {loading ? (
                <div className="loading">Loading tasks...</div>
            ) : (
                <>
                    <div className="table-container">
                        <table className="todo-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Title</th>
                                    <th>Status</th>
                                    <th>Priority</th>
                                    <th>Due Date</th>
                                    <th>Assigned By</th>
                                </tr>
                            </thead>
                            <tbody>
                                {todos.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="no-data">
                                            No tasks found
                                        </td>
                                    </tr>
                                ) : (
                                    todos.map((todo, index) => (
                                        <tr key={todo.id}>
                                            <td>{(pagination.current_page - 1) * 5 + index + 1}</td>
                                            <td>
                                                <div className="todo-title">{todo.title}</div>
                                                {todo.description && (
                                                    <div className="todo-desc">
                                                        {todo.description.substring(0, 60)}...
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                <span className={`badge ${getStatusBadgeClass(todo.status)}`}>
                                                    {todo.status.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge ${getPriorityBadgeClass(todo.priority)}`}>
                                                    {todo.priority}
                                                </span>
                                            </td>
                                            <td>{formatDate(todo.due_date)}</td>
                                            <td>{todo.created_by_name}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="pagination">
                        <span className="page-info">
                            Page {pagination.current_page} of {pagination.total_pages} 
                            ({pagination.total_items} tasks)
                        </span>
                        <div className="page-buttons">
                            <button
                                onClick={() => fetchTodos(pagination.current_page - 1)}
                                disabled={!pagination.has_previous}
                                className="page-btn"
                            >
                                ← Previous
                            </button>
                            <button
                                onClick={() => fetchTodos(pagination.current_page + 1)}
                                disabled={!pagination.has_next}
                                className="page-btn"
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default TodoList;
