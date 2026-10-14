'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthTokens, clearAuthTokens, isAuthenticated } from '../utils/cookies';
import axiosInstance from '../utils/axiosInstance';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

// Helper to decode JWT token payload safely in the browser
const decodeJwt = (token) => {
    try {
        if (!token) return null;
        const base64Url = token.split('.')[1];
        if (!base64Url) return null;
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch (e) {
        console.error('Failed to decode JWT token:', e);
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticatedState, setIsAuthenticatedState] = useState(false);
    const [editorProductsAccess, setEditorProductsAccess] = useState('closed'); // 'open' | 'closed'
    const router = useRouter();

    const fetchEditorProductsAccess = useCallback(async () => {
        try {
            const res = await axiosInstance.get('/settings/editor_products_access');
            if (res.data?.success) {
                const val = res.data.value === 'open' ? 'open' : 'closed';
                setEditorProductsAccess(val);
                return val;
            }
        } catch (err) {
            console.error('Failed to load editor_products_access setting:', err);
        }
        return 'closed';
    }, []);

    const checkAuthStatus = async () => {
        try {
            const tokens = getAuthTokens();

            if (tokens.accessToken && tokens.refreshToken) {
                setIsAuthenticatedState(true);

                // 1. Try to restore full user object from localStorage
                let restoredUser = null;
                try {
                    const saved = localStorage.getItem('cly_admin_user');
                    if (saved) {
                        restoredUser = JSON.parse(saved);
                    }
                } catch (e) {
                    console.error('Error reading saved user:', e);
                }

                // 2. Fall back to decoding JWT payload
                if (!restoredUser && tokens.accessToken) {
                    const decoded = decodeJwt(tokens.accessToken);
                    if (decoded && decoded.uid) {
                        restoredUser = {
                            uid: decoded.uid,
                            username: decoded.username,
                            role: decoded.role,
                            name: decoded.name || decoded.username,
                            emailID: decoded.emailID || ''
                        };
                    }
                }

                if (restoredUser) {
                    setUser(restoredUser);
                }

                // Fetch current editor products setting
                await fetchEditorProductsAccess();
            } else {
                setIsAuthenticatedState(false);
                setUser(null);
                try {
                    localStorage.removeItem('cly_admin_user');
                } catch (e) {}
            }
        } catch (error) {
            setIsAuthenticatedState(false);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    };

    // Check authentication status on mount
    useEffect(() => {
        checkAuthStatus();
    }, []);

    const login = async (email, password) => {
        try {
            setIsLoading(true);
            const response = await axiosInstance.post('/auth/login/admin', {
                emailID: email,
                password: password
            });

            // Store tokens in cookies
            const { setAuthTokens } = await import('../utils/cookies');
            setAuthTokens(response.data.tokens.accessToken, response.data.tokens.refreshToken);

            // Set user data
            const userData = response.data.user || response.data;
            setUser(userData);
            try {
                localStorage.setItem('cly_admin_user', JSON.stringify(userData));
            } catch (e) {}

            setIsAuthenticatedState(true);
            await fetchEditorProductsAccess();

            return { success: true, data: response.data, user: userData };
        } catch (error) {
            console.error('Login failed:', error);
            return {
                success: false,
                error: error.response?.data?.message || 'Login failed'
            };
        } finally {
            setIsLoading(false);
        }
    };

    const register = async (userData) => {
        try {
            setIsLoading(true);
            const response = await fetch('https://api.cursiveletters.in/api/auth/register/admin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (data.success === true) {
                return { success: true, data: data };
            } else {
                return {
                    success: false,
                    error: data.message || 'Registration failed'
                };
            }
        } catch (error) {
            return {
                success: false,
                error: 'Registration failed'
            };
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        clearAuthTokens();
        try {
            localStorage.removeItem('cly_admin_user');
        } catch (e) {}
        setUser(null);
        setIsAuthenticatedState(false);
        router.push('/login');
    };

    const refreshUser = async () => {
        try {
            const response = await axiosInstance.get('/auth/profile');
            setUser(response.data);
            try {
                localStorage.setItem('cly_admin_user', JSON.stringify(response.data));
            } catch (e) {}
            return response.data;
        } catch (error) {
            console.error('Failed to refresh user:', error);
            logout();
            throw error;
        }
    };

    const setAuthenticated = (userData) => {
        setUser(userData);
        try {
            if (userData) {
                localStorage.setItem('cly_admin_user', JSON.stringify(userData));
            }
        } catch (e) {}
        setIsAuthenticatedState(true);
        fetchEditorProductsAccess();
    };

    const value = {
        user,
        isLoading,
        isAuthenticated: isAuthenticatedState,
        editorProductsAccess,
        setEditorProductsAccess,
        fetchEditorProductsAccess,
        login,
        register,
        logout,
        refreshUser,
        checkAuthStatus,
        setAuthenticated
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
