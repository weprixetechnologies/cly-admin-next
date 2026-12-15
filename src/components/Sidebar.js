'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ isOpen, onClose }) => {
    const [expandedMenus, setExpandedMenus] = useState({});
    const pathname = usePathname();
    const { user, editorProductsAccess, logout } = useAuth();
    const isEditor = user?.role === 'editor';
    const canAccessProducts = !isEditor || editorProductsAccess === 'open';

    // Close sidebar when route changes on mobile
    useEffect(() => {
        if (isOpen && typeof window !== 'undefined' && window.innerWidth < 1024) {
            onClose();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    const toggleMenu = (menuName) => {
        setExpandedMenus(prev => ({
            ...prev,
            [menuName]: !prev[menuName]
        }));
    };

    const menuItems = [
        {
            name: 'Home',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v6H8V5z" />
                </svg>
            ),
            href: '/dashboard',
            hasSubmenu: false
        },
        {
            name: 'Products',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Add Product', href: '/products/add' },
                { name: 'List Product', href: '/products/list' }
            ]
        },
        {
            name: 'Orders',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Place Order', href: '/orders/place' },
                { name: 'All Orders', href: '/orders/all' },
                { name: 'Accepted Orders', href: '/orders/accepted' },
                { name: 'Rejected Orders', href: '/orders/rejected' }
            ]
        },
        {
            name: 'Users',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'All Users', href: '/users/all' },
                { name: 'Add User', href: '/users/add' }
            ]
        },
        {
            name: 'Categories',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Add Category', href: '/categories/add' },
                { name: 'List Categories', href: '/categories/list' }
            ]
        },
        {
            name: 'Sliders',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Add Slider', href: '/sliders/add' },
                { name: 'List Sliders', href: '/sliders/list' }
            ]
        },
        {
            name: 'Videos',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14m-2 3H7a3 3 0 01-3-3V8a3 3 0 013-3h6a3 3 0 013 3v6a3 3 0 01-3 3z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Add Video', href: '/videos/add' },
                { name: 'List Videos', href: '/videos/list' }
            ]
        },
        {
            name: 'Trusted By Logos',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Add Logo', href: '/trusted-logos/add' },
                { name: 'List Logos', href: '/trusted-logos/list' }
            ]
        },
        {
            name: 'Policies',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            ),
            href: '/policies',
            hasSubmenu: false
        },
        {
            name: 'Contact Details',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            ),
            href: '/contact',
            hasSubmenu: false
        },
        {
            name: 'Leads & Inquiries',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
            ),
            href: '/leads',
            hasSubmenu: false
        },
        {
            name: 'Chatbot & Widgets',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
            ),
            href: '/widget-settings',
            hasSubmenu: false
        },
        {
            name: 'Head Office',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            ),
            href: '/head-office',
            hasSubmenu: false
        },
        {
            name: 'FAQ Management',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            href: '/faq',
            hasSubmenu: false
        },
        {
            name: 'About Us Management',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            href: '/about',
            hasSubmenu: false
        },
        {
            name: 'Visitors',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
            ),
            href: '/visitors',
            hasSubmenu: false
        },
        {
            name: 'Affiliates',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Directory', href: '/affiliate-directory' },
                { name: 'Commissions', href: '/affiliate-commissions' },
                { name: 'Payouts', href: '/affiliate-payouts' },
                { name: 'Settings', href: '/affiliate-settings' }
            ]
        },
        {
            name: 'Reviews',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.907c.961 0 1.36 1.246.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.773-.564-.374-1.81.588-1.81h4.907a1 1 0 00.95-.69l1.519-4.674z" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'Moderation Queue', href: '/reviews/moderation' },
                { name: 'All Reviews', href: '/reviews/all' },
                { name: 'Abuse Reports', href: '/reviews/reports' },
                { name: 'Analytics', href: '/reviews/analytics' },
                { name: 'Website Reviews', href: '/reviews/website' }
            ]
        },
        {
            name: 'Blog',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1M19 20a2 2 0 002-2V8a2 2 0 00-2-2h-5" />
                </svg>
            ),
            hasSubmenu: true,
            submenu: [
                { name: 'All Posts', href: '/blog/posts' },
                { name: 'Add Post', href: '/blog/posts/add' },
                { name: 'Categories', href: '/blog/categories' },
                { name: 'Tags', href: '/blog/tags' }
            ]
        },
        {
            name: 'Settings',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            ),
            href: '/settings',
            hasSubmenu: false
        }
    ];

    const isActive = (href) => {
        if (href === '/dashboard') {
            return pathname === '/dashboard';
        }
        return pathname.startsWith(href);
    };

    const isSubmenuActive = (submenu) => {
        return submenu.some(item => pathname === item.href);
    };

    const visibleMenuItems = menuItems.filter((item) => {
        if (!isEditor) return true;
        if (item.name === 'Home' || item.name === 'Blog') return true;
        if (item.name === 'Products') return canAccessProducts;
        return false;
    });

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={onClose}
                />
            )}
            
            {/* Sidebar */}
            <div className={`w-64 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 h-screen fixed left-0 top-0 z-50 flex flex-col shadow-2xl border-r border-slate-700/50 backdrop-blur-sm transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
                {/* Mobile Close Button */}
                <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-700/50">
                    <div>
                        <h1 className="text-white text-lg font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                            Cursive Letters
                        </h1>
                        {user?.role && (
                            <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full mt-1 ${
                                isEditor ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            }`}>
                                {user.role}
                            </span>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-300 hover:text-white p-2"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Logo/Brand */}
                <div className="p-6 border-b border-slate-700/50 flex-shrink-0 bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur-sm hidden lg:block">
                    <h1 className="text-white text-xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                        Cursive Letters Seller
                    </h1>
                    <div className="flex items-center gap-2 mt-1">
                        <p className="text-slate-400 text-xs">
                            {isEditor ? 'Editor Portal' : 'Admin Dashboard'}
                        </p>
                        {user?.role && (
                            <span className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full ${
                                isEditor ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            }`}>
                                {user.role}
                            </span>
                        )}
                    </div>
                </div>

            {/* Menu Items - Scrollable Container */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
                <nav className="mt-6">
                    <div className="px-4 mb-4">
                        <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3 px-2">
                            Menu
                        </h3>
                    </div>

                    <ul className="space-y-1.5 px-3 pb-4">
                        {visibleMenuItems.map((item) => (
                            <li key={item.name}>
                                {item.hasSubmenu ? (
                                    <div>
                                        <button
                                            onClick={() => toggleMenu(item.name)}
                                            className={`group w-full flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-all duration-300 relative overflow-hidden ${isSubmenuActive(item.submenu)
                                                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/30'
                                                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50 hover:shadow-md'
                                                }`}
                                        >
                                            <div className="flex items-center relative z-10">
                                                <span className={`mr-3 transition-transform duration-300 ${isSubmenuActive(item.submenu) ? 'scale-110' : 'group-hover:scale-110'}`}>
                                                    {item.icon}
                                                </span>
                                                <span className="relative">{item.name}</span>
                                            </div>
                                            <svg
                                                className={`w-4 h-4 transition-all duration-300 relative z-10 ${expandedMenus[item.name] ? 'rotate-180' : ''
                                                    } ${isSubmenuActive(item.submenu) ? 'text-white' : 'text-slate-400 group-hover:text-white'}`}
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                            {isSubmenuActive(item.submenu) && (
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-400 to-purple-400 rounded-r-full"></div>
                                            )}
                                        </button>

                                        {/* Submenu */}
                                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedMenus[item.name] ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                                            }`}>
                                            <ul className="mt-1.5 space-y-1 ml-4 pl-4 border-l-2 border-slate-700/50">
                                                {item.submenu.map((subItem) => (
                                                    <li key={subItem.name}>
                                                        <Link
                                                            href={subItem.href}
                                                            className={`group relative block px-4 py-2.5 text-sm rounded-lg transition-all duration-300 ${isActive(subItem.href)
                                                                    ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-white border-l-2 border-blue-400 shadow-md'
                                                                    : 'text-slate-400 hover:text-white hover:bg-slate-700/30 hover:translate-x-1'
                                                                }`}
                                                        >
                                                            <span className="relative z-10 flex items-center">
                                                                <span className={`w-1.5 h-1.5 rounded-full mr-3 transition-all duration-300 ${isActive(subItem.href)
                                                                        ? 'bg-blue-400 shadow-lg shadow-blue-400/50'
                                                                        : 'bg-slate-500 group-hover:bg-slate-300'
                                                                    }`}></span>
                                                                {subItem.name}
                                                            </span>
                                                            {isActive(subItem.href) && (
                                                                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-lg"></div>
                                                            )}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                ) : (
                                    <Link
                                        href={item.href}
                                        className={`group relative flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-300 overflow-hidden ${isActive(item.href)
                                                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/30'
                                                : 'text-slate-300 hover:text-white hover:bg-slate-700/50 hover:shadow-md'
                                            }`}
                                    >
                                        <span className={`mr-3 transition-transform duration-300 relative z-10 ${isActive(item.href) ? 'scale-110' : 'group-hover:scale-110'
                                            }`}>
                                            {item.icon}
                                        </span>
                                        <span className="relative z-10">{item.name}</span>
                                        {isActive(item.href) && (
                                            <>
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-400 to-purple-400 rounded-r-full"></div>
                                                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                            </>
                                        )}
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            {/* User Profile Section */}
            <div className="p-4 border-t border-slate-700/50 flex-shrink-0 bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur-sm">
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 transition-all duration-300">
                    <div className="flex items-center min-w-0 flex-1 mr-2">
                        <div className="relative flex-shrink-0">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30">
                                <span className="text-white text-sm font-bold uppercase">
                                    {user?.name?.[0] || user?.username?.[0] || (isEditor ? 'E' : 'A')}
                                </span>
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-slate-800 rounded-full"></div>
                        </div>
                        <div className="ml-3 min-w-0 flex-1">
                            <p className="text-white text-sm font-semibold truncate">
                                {user?.name || user?.username || (isEditor ? 'Editor' : 'Admin')}
                            </p>
                            <p className="text-slate-400 text-xs truncate">
                                {user?.emailID || (user?.role ? `Role: ${user.role}` : '')}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        title="Logout"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded-lg transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
        </>
    );
};

export default Sidebar;
