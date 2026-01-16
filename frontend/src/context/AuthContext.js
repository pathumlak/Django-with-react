import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI, userAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [tokens, setTokens] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Initialize auth state from localStorage
    useEffect(() => {
        const storedTokens = localStorage.getItem('tokens');
        const storedUser = localStorage.getItem('user');
        
        if (storedTokens && storedUser) {
            setTokens(JSON.parse(storedTokens));
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    // Register new user
    const register = async (userData) => {
        try {
            setError(null);
            const response = await authAPI.register(userData);
            
            if (response.data.success) {
                const { user: newUser, tokens: newTokens } = response.data;
                
                setUser(newUser);
                setTokens(newTokens);
                
                localStorage.setItem('tokens', JSON.stringify(newTokens));
                localStorage.setItem('user', JSON.stringify(newUser));
                
                return { success: true, user: newUser };
            }
            
            return { success: false, errors: response.data.errors };
        } catch (err) {
            const errorMessage = err.response?.data?.errors || err.response?.data?.error || 'Registration failed';
            setError(errorMessage);
            return { success: false, errors: errorMessage };
        }
    };

    // Login user
    const login = async (credentials) => {
        try {
            setError(null);
            const response = await authAPI.login(credentials);
            
            if (response.data.success) {
                const { user: loggedInUser, tokens: newTokens } = response.data;
                
                setUser(loggedInUser);
                setTokens(newTokens);
                
                localStorage.setItem('tokens', JSON.stringify(newTokens));
                localStorage.setItem('user', JSON.stringify(loggedInUser));
                
                return { success: true, user: loggedInUser };
            }
            
            return { success: false, error: response.data.error };
        } catch (err) {
            const errorMessage = err.response?.data?.error || 'Login failed';
            setError(errorMessage);
            return { success: false, error: errorMessage };
        }
    };

    // Logout user
    const logout = async () => {
        try {
            if (tokens?.refresh) {
                await authAPI.logout({ refresh: tokens.refresh });
            }
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            setUser(null);
            setTokens(null);
            localStorage.removeItem('tokens');
            localStorage.removeItem('user');
        }
    };

    // Get current user profile
    const getProfile = async () => {
        try {
            const response = await userAPI.getProfile();
            if (response.data.success) {
                setUser(response.data.user);
                localStorage.setItem('user', JSON.stringify(response.data.user));
                return response.data.user;
            }
        } catch (err) {
            console.error('Get profile error:', err);
            return null;
        }
    };

    // Check if user is authenticated
    const isAuthenticated = () => {
        return !!tokens?.access && !!user;
    };

    // Check if user is admin
    const isAdmin = () => {
        return user?.role === 'admin';
    };

    // Check if user is regular user
    const isUser = () => {
        return user?.role === 'user';
    };

    const value = {
        user,
        tokens,
        loading,
        error,
        register,
        login,
        logout,
        getProfile,
        isAuthenticated,
        isAdmin,
        isUser,
        setError,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
