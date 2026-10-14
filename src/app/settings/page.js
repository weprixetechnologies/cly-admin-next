'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';

const DISCOUNT_KEY = 'global_discount';
const EDITOR_ACCESS_KEY = 'editor_products_access';

export default function SettingsPage() {
    const { isAuthenticated, user, editorProductsAccess, setEditorProductsAccess } = useAuth();
    
    // Global discount state
    const [percentage, setPercentage] = useState(12);
    const [inputValue, setInputValue] = useState('12');
    const [discountLoading, setDiscountLoading] = useState(true);
    const [savingDiscount, setSavingDiscount] = useState(false);
    const [discountMessage, setDiscountMessage] = useState(null); // { type: 'success'|'error', text: string }

    // Editor products access state
    const [editorAccess, setEditorAccess] = useState('closed');
    const [accessLoading, setAccessLoading] = useState(true);
    const [savingAccess, setSavingAccess] = useState(false);
    const [accessMessage, setAccessMessage] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) return;
        fetchDiscountSetting();
        fetchEditorAccessSetting();
    }, [isAuthenticated]);

    const fetchDiscountSetting = async () => {
        try {
            setDiscountLoading(true);
            const res = await axiosInstance.get(`/settings/${DISCOUNT_KEY}`);
            if (res.data?.success) {
                const val = parseFloat(res.data.value);
                const clamped = isNaN(val) ? 12 : Math.min(90, Math.max(0, val));
                setPercentage(clamped);
                setInputValue(String(clamped));
            }
        } catch (err) {
            console.error('Failed to load discount setting:', err);
        } finally {
            setDiscountLoading(false);
        }
    };

    const fetchEditorAccessSetting = async () => {
        try {
            setAccessLoading(true);
            const res = await axiosInstance.get(`/settings/${EDITOR_ACCESS_KEY}`);
            if (res.data?.success) {
                const val = res.data.value === 'open' ? 'open' : 'closed';
                setEditorAccess(val);
                if (setEditorProductsAccess) setEditorProductsAccess(val);
            }
        } catch (err) {
            console.error('Failed to load editor access setting:', err);
        } finally {
            setAccessLoading(false);
        }
    };

    const handleSliderChange = (e) => {
        const val = Number(e.target.value);
        setPercentage(val);
        setInputValue(String(val));
    };

    const handleInputChange = (e) => {
        const raw = e.target.value;
        setInputValue(raw);
        const val = parseFloat(raw);
        if (!isNaN(val)) {
            setPercentage(Math.min(90, Math.max(0, val)));
        }
    };

    const handleInputBlur = () => {
        const val = parseFloat(inputValue);
        if (isNaN(val)) {
            setInputValue(String(percentage));
        } else {
            const clamped = Math.min(90, Math.max(0, val));
            setPercentage(clamped);
            setInputValue(String(clamped));
        }
    };

    const handleSaveDiscount = async () => {
        try {
            setSavingDiscount(true);
            setDiscountMessage(null);
            await axiosInstance.put(`/settings/${DISCOUNT_KEY}`, { value: percentage });
            setDiscountMessage({ type: 'success', text: `Global discount updated to ${percentage}% — all product cards will reflect this instantly.` });
        } catch (err) {
            setDiscountMessage({ type: 'error', text: 'Failed to save discount setting. Please try again.' });
        } finally {
            setSavingDiscount(false);
        }
    };

    const handleToggleEditorAccess = async () => {
        const newStatus = editorAccess === 'open' ? 'closed' : 'open';
        try {
            setSavingAccess(true);
            setAccessMessage(null);
            const res = await axiosInstance.put(`/settings/${EDITOR_ACCESS_KEY}`, { value: newStatus });
            if (res.data?.success) {
                setEditorAccess(newStatus);
                if (setEditorProductsAccess) setEditorProductsAccess(newStatus);
                setAccessMessage({
                    type: 'success',
                    text: newStatus === 'open'
                        ? 'Products options are now OPEN for Editors. Editors can view, add, edit, and delete products.'
                        : 'Products options are now CLOSED for Editors. Editors only have access to blogs.'
                });
            }
        } catch (err) {
            console.error('Failed to update editor access:', err);
            setAccessMessage({ type: 'error', text: 'Failed to update editor access setting. Please try again.' });
        } finally {
            setSavingAccess(false);
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Role guard: if editor somehow lands here, block view
    if (user?.role === 'editor') {
        return (
            <div className="p-8 max-w-xl mx-auto mt-12">
                <div className="bg-white rounded-xl shadow p-6 text-center border border-rose-200">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Access Restricted</h2>
                    <p className="text-gray-600 text-sm">Only superadmins have permission to configure site settings.</p>
                </div>
            </div>
        );
    }

    // Example prices for preview
    const examplePrice = 100;
    const exampleMRP = percentage > 0 && percentage < 100
        ? (examplePrice / (1 - percentage / 100)).toFixed(0)
        : examplePrice;

    return (
        <>
            <header className="bg-white shadow-sm border-b">
                <div className="px-6 py-4">
                    <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
                    <p className="text-sm text-gray-500 mt-1">Manage global site configuration and permissions</p>
                </div>
            </header>

            <main className="p-6 max-w-3xl space-y-6">

                {/* 1. EDITOR PRODUCTS ACCESS (SUPERADMIN CONTROL) */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    {/* Header */}
                    <div className="px-6 py-5 bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0 text-white shadow-md shadow-teal-500/20">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                        Editor Role: Products Access
                                        <span className="px-2 py-0.5 text-xs font-semibold bg-purple-100 text-purple-700 rounded-full">
                                            Superadmin Control
                                        </span>
                                    </h2>
                                    <p className="text-sm text-gray-500 mt-0.5">
                                        Configure whether users with the &apos;editor&apos; role have access to manage products.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="px-6 py-6">
                        {accessLoading ? (
                            <div className="flex items-center gap-3 py-4">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600"></div>
                                <span className="text-gray-500 text-sm">Loading editor access setting…</span>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {/* Current Status Card */}
                                <div className={`p-4 rounded-xl border flex items-center justify-between ${
                                    editorAccess === 'open' 
                                        ? 'bg-emerald-50/70 border-emerald-200' 
                                        : 'bg-slate-50 border-slate-200'
                                }`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                                            editorAccess === 'open' ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                                        }`}>
                                            {editorAccess === 'open' ? (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                            ) : (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                </svg>
                                            )}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    Current Status:
                                                </span>
                                                <span className={`inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider ${
                                                    editorAccess === 'open' 
                                                        ? 'bg-emerald-600 text-white' 
                                                        : 'bg-slate-600 text-white'
                                                }`}>
                                                    {editorAccess === 'open' ? 'OPEN (Enabled)' : 'CLOSED (Disabled)'}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-600 mt-1">
                                                {editorAccess === 'open' 
                                                    ? 'Editors CAN upload, edit, list, and delete products in the admin panel.' 
                                                    : 'Editors CANNOT access products. Product options are locked and hidden in their sidebar.'
                                                }
                                            </p>
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    <button
                                        onClick={handleToggleEditorAccess}
                                        disabled={savingAccess}
                                        className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                                            editorAccess === 'open'
                                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                        }`}
                                    >
                                        {savingAccess ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                Saving…
                                            </>
                                        ) : editorAccess === 'open' ? (
                                            <>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                </svg>
                                                Close Products for Editors
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                                </svg>
                                                Open Products for Editors
                                            </>
                                        )}
                                    </button>
                                </div>

                                {/* Permissions Summary Table */}
                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70 text-xs">
                                    <p className="font-semibold text-slate-700 mb-2 uppercase tracking-wider text-[11px]">
                                        Editor Role Access Summary:
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                                        <div className="flex items-center gap-2">
                                            <span className="text-emerald-500 font-bold">✓</span>
                                            <span><strong>Blogs:</strong> Upload, edit, delete (Always allowed)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={editorAccess === 'open' ? 'text-emerald-500 font-bold' : 'text-slate-400 font-bold'}>
                                                {editorAccess === 'open' ? '✓' : '✗'}
                                            </span>
                                            <span><strong>Products:</strong> Add, edit, list, delete ({editorAccess.toUpperCase()})</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-rose-500 font-bold">✗</span>
                                            <span><strong>Orders:</strong> Admin only (No access)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-rose-500 font-bold">✗</span>
                                            <span><strong>Settings & Users:</strong> Superadmin only (No access)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Feedback Message */}
                                {accessMessage && (
                                    <div className={`flex items-start gap-3 p-4 rounded-xl text-sm border ${
                                        accessMessage.type === 'success'
                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                            : 'bg-red-50 border-red-200 text-red-700'
                                    }`}>
                                        <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span>{accessMessage.text}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. GLOBAL DISCOUNT PERCENTAGE */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    {/* Card header */}
                    <div className="px-6 py-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 text-white shadow-md shadow-blue-500/20">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-800">Global Discount Percentage</h2>
                                <p className="text-sm text-gray-500">
                                    Applied site-wide to all product cards to calculate the MRP strikethrough.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Card body */}
                    <div className="px-6 py-6">
                        {discountLoading ? (
                            <div className="flex items-center gap-3 py-4">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                <span className="text-gray-500 text-sm">Loading current value…</span>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* Slider + Number Input Row */}
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <label className="text-sm font-medium text-gray-700">
                                            Discount Percentage
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="0"
                                                max="90"
                                                step="0.5"
                                                value={inputValue}
                                                onChange={handleInputChange}
                                                onBlur={handleInputBlur}
                                                className="w-20 text-center px-2 py-1.5 border border-gray-300 rounded-lg text-sm font-semibold text-blue-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                            />
                                            <span className="text-gray-600 font-semibold">%</span>
                                        </div>
                                    </div>

                                    {/* Slider */}
                                    <input
                                        type="range"
                                        min="0"
                                        max="90"
                                        step="0.5"
                                        value={percentage}
                                        onChange={handleSliderChange}
                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                    />
                                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                                        <span>0%</span>
                                        <span>45%</span>
                                        <span>90%</span>
                                    </div>
                                </div>

                                {/* Live Preview */}
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Live Preview</p>
                                    <div className="flex items-center gap-2">
                                        {percentage > 0 && (
                                            <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded">
                                                {Math.round(percentage)}% OFF
                                            </span>
                                        )}
                                        <span className="text-xl font-bold text-red-500">₹{examplePrice}</span>
                                        {percentage > 0 && (
                                            <span className="text-sm text-gray-400 line-through">₹{exampleMRP}</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2">
                                        For a product priced at <strong>₹{examplePrice}</strong> from Tally:
                                        sale price stays <strong>₹{examplePrice}</strong>, MRP shown as <strong>₹{exampleMRP}</strong>.
                                    </p>
                                </div>

                                {/* Info box */}
                                <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
                                    <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p>
                                        <strong>No product data is modified.</strong> This percentage is applied purely in the browser UI. The actual price in the cart and checkout remains the original Tally price.
                                    </p>
                                </div>

                                {/* Feedback message */}
                                {discountMessage && (
                                    <div className={`flex items-start gap-3 p-4 rounded-xl text-sm border ${discountMessage.type === 'success'
                                        ? 'bg-green-50 border-green-200 text-green-800'
                                        : 'bg-red-50 border-red-200 text-red-700'
                                        }`}>
                                        <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        {discountMessage.text}
                                    </div>
                                )}

                                {/* Save button */}
                                <div className="flex justify-end">
                                    <button
                                        onClick={handleSaveDiscount}
                                        disabled={savingDiscount}
                                        className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 shadow-sm"
                                    >
                                        {savingDiscount ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                Saving…
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                                Save Discount
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </>
    );
}
