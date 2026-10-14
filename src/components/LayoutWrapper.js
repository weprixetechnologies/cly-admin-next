'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from './Sidebar';

const LayoutWrapper = ({ children }) => {
    const pathname = usePathname();
    const { isAuthenticated, isLoading } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Pages that should not have sidebar and header
    const excludePages = ['/login', '/register', '/forgot-password', '/reset-password'];
    const shouldShowSidebar = !excludePages.includes(pathname);

    // Show loading spinner while checking authentication
    if (isLoading && !excludePages.includes(pathname)) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Redirect to login if not authenticated and not on excluded pages
    if (!isAuthenticated && !excludePages.includes(pathname)) {
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
        return null;
    }

    if (!shouldShowSidebar) {
        return <>{children}</>;
    }

    const { user, editorProductsAccess } = useAuth();
    const isEditor = user?.role === 'editor';
    const canAccessProducts = !isEditor || editorProductsAccess === 'open';

    // Check if the current route is permitted for this role
    let isRouteAllowed = true;
    let accessDeniedReason = '';

    if (isEditor) {
        if (pathname === '/dashboard') {
            isRouteAllowed = true;
        } else if (pathname.startsWith('/blog')) {
            isRouteAllowed = true;
        } else if (pathname.startsWith('/products') || pathname.startsWith('/categories')) {
            if (canAccessProducts) {
                isRouteAllowed = true;
            } else {
                isRouteAllowed = false;
                accessDeniedReason = 'Products options are currently closed for editors by superadmin.';
            }
        } else {
            isRouteAllowed = false;
            accessDeniedReason = 'Editors do not have access to this section. You have access to Blogs' + (canAccessProducts ? ' and Products.' : '.');
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Mobile Menu Button */}
            <button
                onClick={() => setSidebarOpen(true)}
                className="fixed top-4 left-4 z-30 lg:hidden bg-slate-800 text-white p-2 rounded-lg shadow-lg hover:bg-slate-700 transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            {/* Sidebar */}
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            {/* Main Content Area */}
            <div className="flex-1 w-full lg:ml-64 min-w-0 overflow-hidden pt-16 lg:pt-0">
                {!isRouteAllowed ? (
                    <div className="p-8 max-w-2xl mx-auto mt-12">
                        <div className="bg-white rounded-2xl shadow-xl border border-rose-100 p-8 text-center">
                            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-200">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Restricted</h2>
                            <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                                {accessDeniedReason || 'Your account does not have permission to view this page.'}
                            </p>
                            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                <a
                                    href="/blog/posts"
                                    className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors text-sm shadow-md"
                                >
                                    Go to Blog Posts
                                </a>
                                {canAccessProducts && (
                                    <a
                                        href="/products/list"
                                        className="px-6 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors text-sm"
                                    >
                                        Go to Products
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    children
                )}
            </div>
        </div>
    );
};

export default LayoutWrapper;
