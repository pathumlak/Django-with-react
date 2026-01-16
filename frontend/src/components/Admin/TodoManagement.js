import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import './TodoManagement.css';

const TodoManagement = () => {
    const [todos, setTodos] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingTodo, setEditingTodo] = useState(null);
    const [message, setMessage] = useState(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        total_pages: 1,
        total_items: 0,
        has_next: false,
        has_previous: false,
    });
    
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        status: 'pending',
        priority: 'medium',
        assigned_to: '',
        due_date: '',
    });

    useEffect(() => {
        fetchTodos();
        fetchUsers();
    }, []);

    const fetchTodos = async (page = 1) => {
        try {
            setLoading(true);
            const response = await adminAPI.getTodos({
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

    const fetchUsers = async () => {
        try {
            const response = await adminAPI.getAssignableUsers();
            if (response.data.success) {
                setUsers(response.data.users);
            }
        } catch (err) {
            console.error('Failed to fetch users:', err);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchTodos(1);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormData({
            title: '',
            description: '',
            status: 'pending',
            priority: 'medium',
            assigned_to: '',
            due_date: '',
        });
        setEditingTodo(null);
    };

    const openModal = (todo = null) => {
        if (todo) {
            setEditingTodo(todo);
            setFormData({
                title: todo.title,
                description: todo.description || '',
                status: todo.status,
                priority: todo.priority,
                assigned_to: todo.assigned_to,
                due_date: todo.due_date || '',
            });
        } else {
            resetForm();
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            let response;
            if (editingTodo) {
                response = await adminAPI.updateTodo(editingTodo.id, formData);
            } else {
                response = await adminAPI.createTodo(formData);
            }
            
            if (response.data.success) {
                setMessage({ 
                    type: 'success', 
                    text: editingTodo ? 'Todo updated successfully!' : 'Todo created successfully!' 
                });
                closeModal();
                fetchTodos(pagination.current_page);
                setTimeout(() => setMessage(null), 3000);
            }
        } catch (err) {
            setMessage({ 
                type: 'error', 
                text: err.response?.data?.errors || 'Failed to save todo' 
            });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    const handleDelete = async (todoId) => {
        if (window.confirm('Are you sure you want to delete this todo?')) {
            try {
                const response = await adminAPI.deleteTodo(todoId);
                if (response.data.success) {
                    setMessage({ type: 'success', text: 'Todo deleted successfully!' });
                    fetchTodos(pagination.current_page);
                    setTimeout(() => setMessage(null), 3000);
                }
            } catch (err) {
                setMessage({ type: 'error', text: 'Failed to delete todo' });
                setTimeout(() => setMessage(null), 3000);
            }
        }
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

    return (
        <div className="todo-management">
            <div className="section-header">
                <h3>📋 Todo Management</h3>
                <button className="add-btn" onClick={() => openModal()}>
                    + Add New Todo
                </button>
            </div>

            {message && (
                <div className={`message ${message.type}`}>
                    {message.text}
                </div>
            )}

            {/* Search and Filter */}
            <div className="filters-row">
                <form onSubmit={handleSearch} className="search-form">
                    <input
                        type="text"
                        placeholder="Search todos..."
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

            {/* Todos Table */}
            {loading ? (
                <div className="loading">Loading todos...</div>
            ) : (
                <>
                    <div className="table-container">
                        <table className="todos-table">
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>Status</th>
                                    <th>Priority</th>
                                    <th>Assigned To</th>
                                    <th>Due Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {todos.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="no-data">
                                            No todos found
                                        </td>
                                    </tr>
                                ) : (
                                    todos.map(todo => (
                                        <tr key={todo.id}>
                                            <td>
                                                <div className="todo-title">{todo.title}</div>
                                                {todo.description && (
                                                    <div className="todo-desc">{todo.description.substring(0, 50)}...</div>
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
                                            <td>{todo.assigned_to_name}</td>
                                            <td>{todo.due_date || '-'}</td>
                                            <td className="actions">
                                                <button 
                                                    className="edit-btn"
                                                    onClick={() => openModal(todo)}
                                                    title="Edit"
                                                >
                                                    ✏️
                                                </button>
                                                <button 
                                                    className="delete-btn"
                                                    onClick={() => handleDelete(todo.id)}
                                                    title="Delete"
                                                >
                                                    🗑️
                                                </button>
                                            </td>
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
                            ({pagination.total_items} items)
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

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editingTodo ? 'Edit Todo' : 'Create New Todo'}</h3>
                            <button className="close-btn" onClick={closeModal}>×</button>
                        </div>
                        <form onSubmit={handleSubmit} className="modal-form">
                            <div className="form-group">
                                <label>Title *</label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter todo title"
                                />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter description (optional)"
                                    rows="3"
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Status</label>
                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleInputChange}
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Priority</label>
                                    <select
                                        name="priority"
                                        value={formData.priority}
                                        onChange={handleInputChange}
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Assign To *</label>
                                    <select
                                        name="assigned_to"
                                        value={formData.assigned_to}
                                        onChange={handleInputChange}
                                        required
                                    >
                                        <option value="">Select User</option>
                                        {users.map(user => (
                                            <option key={user.id} value={user.id}>
                                                {user.name} ({user.phone_number})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Due Date</label>
                                    <input
                                        type="date"
                                        name="due_date"
                                        value={formData.due_date}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={closeModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="submit-btn">
                                    {editingTodo ? 'Update Todo' : 'Create Todo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TodoManagement;
