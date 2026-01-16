import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import TodoManagement from '../Admin/TodoManagement';
import './Dashboard.css';

const AdminDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showUsers, setShowUsers] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [updateMessage, setUpdateMessage] = useState(null);
    
    const { user, logout, isUser } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // If user is regular user, redirect to user dashboard
        if (isUser()) {
            navigate('/user/dashboard');
            return;
        }
        
        fetchDashboard();
    }, [isUser, navigate]);

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            const response = await adminAPI.getDashboard();
            
            if (response.data.success) {
                setDashboardData(response.data);
            } else {
                setError(response.data.error || 'Failed to load dashboard');
            }
        } catch (err) {
            if (err.response?.status === 403) {
                setError('Access denied. Regular users cannot access admin dashboard.');
            } else {
                setError('Failed to load dashboard data');
            }
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await adminAPI.getAllUsers();
            if (response.data.success) {
                setUsers(response.data.users);
            }
        } catch (err) {
            console.error('Failed to fetch users:', err);
        }
    };

    const handleShowUsers = () => {
        if (!showUsers) {
            fetchUsers();
        }
        setShowUsers(!showUsers);
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            const response = await adminAPI.updateUser(userId, { role: newRole });
            if (response.data.success) {
                setUpdateMessage({ type: 'success', text: 'User role updated successfully!' });
                fetchUsers();
                fetchDashboard();
                setTimeout(() => setUpdateMessage(null), 3000);
            }
        } catch (err) {
            setUpdateMessage({ type: 'error', text: 'Failed to update user role' });
            setTimeout(() => setUpdateMessage(null), 3000);
        }
        setEditingUser(null);
    };

    const handleDeleteUser = async (userId) => {
        if (window.confirm('Are you sure you want to delete this user?')) {
            try {
                const response = await adminAPI.deleteUser(userId);
                if (response.data.success) {
                    setUpdateMessage({ type: 'success', text: 'User deleted successfully!' });
                    fetchUsers();
                    fetchDashboard();
                    setTimeout(() => setUpdateMessage(null), 3000);
                }
            } catch (err) {
                setUpdateMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete user' });
                setTimeout(() => setUpdateMessage(null), 3000);
            }
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="dashboard-container">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-container">
                <div className="error-container">
                    <h2>Access Denied</h2>
                    <p>{error}</p>
                    <button onClick={() => navigate('/login')} className="dashboard-button">
                        Back to Login
                    </button>
                </div>
            </div>
        );
    }

    const stats = dashboardData?.dashboard_data?.statistics;

    return (
        <div className="dashboard-container admin-dashboard">
            <header className="dashboard-header admin-header">
                <div className="header-content">
                    <h1>Admin Dashboard</h1>
                    <div className="header-actions">
                        <span className="user-badge admin">Admin</span>
                        <button onClick={handleLogout} className="logout-button">
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="dashboard-main">
                <div className="welcome-section">
                    <h2>{dashboardData?.dashboard_data?.welcome_message}</h2>
                    <p className="account-type">{dashboardData?.dashboard_data?.account_type}</p>
                </div>

                {updateMessage && (
                    <div className={`update-message ${updateMessage.type}`}>
                        {updateMessage.text}
                    </div>
                )}

                {/* Statistics Cards */}
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon">👥</div>
                        <div className="stat-info">
                            <h3>{stats?.total_users}</h3>
                            <p>Total Users</p>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">👤</div>
                        <div className="stat-info">
                            <h3>{stats?.regular_users}</h3>
                            <p>Regular Users</p>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">🔐</div>
                        <div className="stat-info">
                            <h3>{stats?.admin_users}</h3>
                            <p>Admin Users</p>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">✅</div>
                        <div className="stat-info">
                            <h3>{stats?.active_users}</h3>
                            <p>Active Users</p>
                        </div>
                    </div>
                </div>

                {/* Admin Profile */}
                <div className="profile-card">
                    <h3>Your Admin Profile</h3>
                    <div className="profile-info">
                        <div className="info-item">
                            <label>Name</label>
                            <span>{dashboardData?.user?.name}</span>
                        </div>
                        <div className="info-item">
                            <label>Phone Number</label>
                            <span>{dashboardData?.user?.phone_number}</span>
                        </div>
                        <div className="info-item">
                            <label>Role</label>
                            <span className="role-badge admin">{dashboardData?.user?.role}</span>
                        </div>
                    </div>
                </div>

                {/* User Management Section */}
                <div className="management-section">
                    <div className="section-header">
                        <h3>User Management</h3>
                        <button onClick={handleShowUsers} className="toggle-button">
                            {showUsers ? 'Hide Users' : 'Show All Users'}
                        </button>
                    </div>

                    {showUsers && (
                        <div className="users-table-container">
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Name</th>
                                        <th>Phone Number</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => (
                                        <tr key={u.id}>
                                            <td>{u.id}</td>
                                            <td>{u.name}</td>
                                            <td>{u.phone_number}</td>
                                            <td>
                                                {editingUser === u.id ? (
                                                    <select
                                                        defaultValue={u.role}
                                                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                                        onBlur={() => setEditingUser(null)}
                                                        autoFocus
                                                    >
                                                        <option value="user">User</option>
                                                        <option value="admin">Admin</option>
                                                    </select>
                                                ) : (
                                                    <span className={`role-badge ${u.role}`}>{u.role}</span>
                                                )}
                                            </td>
                                            <td>
                                                <span className={`status-badge ${u.is_active ? 'active' : 'inactive'}`}>
                                                    {u.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="actions-cell">
                                                {u.id !== user.id && (
                                                    <>
                                                        <button 
                                                            className="action-btn edit"
                                                            onClick={() => setEditingUser(u.id)}
                                                            title="Change Role"
                                                        >
                                                            ✏️
                                                        </button>
                                                        <button 
                                                            className="action-btn delete"
                                                            onClick={() => handleDeleteUser(u.id)}
                                                            title="Delete User"
                                                        >
                                                            🗑️
                                                        </button>
                                                    </>
                                                )}
                                                {u.id === user.id && (
                                                    <span className="current-user">You</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Todo Management Section */}
                <TodoManagement />
            </main>
        </div>
    );
};

export default AdminDashboard;
