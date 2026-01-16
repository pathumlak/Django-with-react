import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../services/api';
import KanbanBoard from '../User/KanbanBoard';
import TodoList from '../User/TodoList';
import './Dashboard.css';

const UserDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'table'
    
    const { user, logout, isAdmin } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // If user is admin, redirect to admin dashboard
        if (isAdmin()) {
            navigate('/admin/dashboard');
            return;
        }
        
        fetchDashboard();
    }, [isAdmin, navigate]);

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            const response = await userAPI.getDashboard();
            
            if (response.data.success) {
                setDashboardData(response.data);
            } else {
                setError(response.data.error || 'Failed to load dashboard');
            }
        } catch (err) {
            if (err.response?.status === 403) {
                setError('Access denied. Admins cannot access user dashboard.');
            } else {
                setError('Failed to load dashboard data');
            }
        } finally {
            setLoading(false);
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

    return (
        <div className="dashboard-container user-dashboard">
            <header className="dashboard-header">
                <div className="header-content">
                    <h1>User Dashboard</h1>
                    <div className="header-actions">
                        <span className="user-badge">User</span>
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

                <div className="profile-card">
                    <h3>Your Profile</h3>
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
                            <span className="role-badge user">{dashboardData?.user?.role}</span>
                        </div>
                        <div className="info-item">
                            <label>Account Status</label>
                            <span className={`status-badge ${dashboardData?.user?.is_active ? 'active' : 'inactive'}`}>
                                {dashboardData?.user?.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                        <div className="info-item">
                            <label>Member Since</label>
                            <span>{new Date(dashboardData?.user?.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                </div>

                {/* View Mode Toggle */}
                <div className="view-toggle-section">
                    <div className="view-toggle">
                        <button 
                            className={`toggle-btn ${viewMode === 'kanban' ? 'active' : ''}`}
                            onClick={() => setViewMode('kanban')}
                        >
                            📋 Kanban Board
                        </button>
                        <button 
                            className={`toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                        >
                            📊 Table View
                        </button>
                    </div>
                </div>

                {/* Tasks Section */}
                {viewMode === 'kanban' ? (
                    <KanbanBoard />
                ) : (
                    <TodoList />
                )}

                <div className="info-note">
                    <p>
                        <strong>Note:</strong> Your account type is "User". 
                        If you need admin access, please contact the administrator to upgrade your role.
                    </p>
                </div>
            </main>
        </div>
    );
};

export default UserDashboard;
