'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import axios from '../../utils/axiosInstance';

export default function UserSelectionStep({ selectedUser, onSelectUser }) {
    const [mode, setMode] = useState('existing'); // 'existing' | 'create'
    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Create user form state
    const [formData, setFormData] = useState({
        name: '',
        emailID: '',
        phoneNumber: '',
        gstin: '',
        password: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoadingUsers(true);
            const { data } = await axios.get('/admin/users/all');
            if (data?.success) {
                setUsers(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
            toast.error('Failed to load users list');
        } finally {
            setLoadingUsers(false);
        }
    };

    const filteredUsers = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return users.filter((u) => {
            if (statusFilter !== 'all' && u.approval_status !== statusFilter) {
                return false;
            }
            if (!term) return true;
            return (
                (u.name || '').toLowerCase().includes(term) ||
                (u.emailID || '').toLowerCase().includes(term) ||
                (u.username || '').toLowerCase().includes(term) ||
                (u.phoneNumber || '').toLowerCase().includes(term) ||
                (u.gstin || '').toLowerCase().includes(term) ||
                (u.uid || '').toLowerCase().includes(term)
            );
        });
    }, [users, searchTerm, statusFilter]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (createError) setCreateError('');
    };

    const generateRandomPassword = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
        let pass = '';
        for (let i = 0; i < 8; i++) {
            pass += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        setFormData((prev) => ({ ...prev, password: pass }));
        setShowPassword(true);
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setCreateError('');

        const name = formData.name.trim();
        const emailID = formData.emailID.trim();
        const rawDigits = formData.phoneNumber.replace(/\D/g, '');
        const phoneNumber =
            rawDigits.length === 12 && rawDigits.startsWith('91')
                ? rawDigits.slice(2)
                : rawDigits;
        const password = formData.password;

        if (!name || !emailID || !phoneNumber || !password) {
            setCreateError('Name, email, phone number, and password are required.');
            return;
        }
        if (!/^\d{10}$/.test(phoneNumber)) {
            setCreateError('Please enter a valid 10-digit phone number.');
            return;
        }
        if (password.length < 6) {
            setCreateError('Password must be at least 6 characters long.');
            return;
        }

        try {
            setCreating(true);
            const { data } = await axios.post('/admin/users', {
                name,
                emailID,
                phoneNumber,
                gstin: formData.gstin.trim() || null,
                password,
                role: 'user',
                status: 'active',
            });

            if (data?.success && data?.data) {
                toast.success(`User "${data.data.name}" created!`);
                setUsers((prev) => [data.data, ...prev]);
                onSelectUser(data.data);
            } else {
                setCreateError(data?.message || 'Failed to create user.');
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Failed to create user.';
            setCreateError(msg);
            toast.error(msg);
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Mode Tabs */}
            <div className="border-b border-gray-200 bg-gray-50/70 px-6 pt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex gap-2" role="tablist" aria-label="User selection mode">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'existing'}
                        onClick={() => setMode('existing')}
                        className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
                            mode === 'existing'
                                ? 'border-blue-600 text-blue-700 bg-white'
                                : 'border-transparent text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Select Existing User
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'create'}
                        onClick={() => setMode('create')}
                        className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
                            mode === 'create'
                                ? 'border-blue-600 text-blue-700 bg-white'
                                : 'border-transparent text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        + Create New User
                    </button>
                </div>
                {selectedUser && (
                    <div className="pb-2 text-xs text-emerald-700 font-medium">
                        Currently selected: <span className="font-bold">{selectedUser.name}</span>
                    </div>
                )}
            </div>

            {mode === 'existing' ? (
                <div className="p-6">
                    <search>
                        <div className="flex flex-col sm:flex-row gap-3 mb-5">
                            <div className="flex-1">
                                <label htmlFor="user-search-input" className="sr-only">
                                    Search users
                                </label>
                                <input
                                    id="user-search-input"
                                    type="search"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search by name, phone, email, username, GSTIN, or UID..."
                                    autoCorrect="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <select
                                aria-label="Filter by approval status"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="all">All Users ({users.length})</option>
                                <option value="approved">Approved Only</option>
                                <option value="pending">Pending</option>
                            </select>
                            <button
                                type="button"
                                onClick={fetchUsers}
                                className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Refresh
                            </button>
                        </div>
                    </search>

                    {loadingUsers ? (
                        <div className="py-12 text-center text-sm text-gray-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
                            Loading users...
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="py-12 text-center border border-dashed border-gray-200 rounded-lg">
                            <p className="text-gray-600 font-medium mb-2">No matching users found</p>
                            <p className="text-xs text-gray-500 mb-4">
                                Try another search term or create a new user account directly.
                            </p>
                            <button
                                type="button"
                                onClick={() => setMode('create')}
                                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                            >
                                + Create New User
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                            {filteredUsers.slice(0, 60).map((u) => {
                                const isSelected = selectedUser?.uid === u.uid;
                                return (
                                    <div
                                        key={u.uid}
                                        className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                                            isSelected
                                                ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                                                : 'border-gray-200 hover:border-blue-300 hover:shadow-sm bg-white'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center flex-shrink-0 uppercase text-sm">
                                                {(u.name || u.username || 'U')[0]}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="text-sm font-semibold text-gray-900 truncate">
                                                        {u.name || 'Unnamed User'}
                                                    </h3>
                                                    <span
                                                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                                            u.approval_status === 'approved'
                                                                ? 'bg-emerald-100 text-emerald-700'
                                                                : u.approval_status === 'rejected'
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-amber-100 text-amber-700'
                                                        }`}
                                                    >
                                                        {u.approval_status || 'approved'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-600 truncate mt-0.5">{u.phoneNumber || 'No phone'}</p>
                                                <p className="text-xs text-gray-500 truncate">{u.emailID}</p>
                                                {u.gstin && (
                                                    <p className="text-[11px] text-gray-500 mt-0.5">GSTIN: {u.gstin}</p>
                                                )}
                                                <p className="text-[11px] font-mono text-gray-400 mt-0.5 truncate">
                                                    {u.uid}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => onSelectUser(u)}
                                            className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                                                isSelected
                                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                    : 'bg-slate-900 text-white hover:bg-blue-600'
                                            }`}
                                        >
                                            {isSelected ? 'Continue to Shop →' : 'Select User & Open Shop →'}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {filteredUsers.length > 60 && (
                        <p className="text-xs text-gray-500 mt-3 text-center">
                            Showing first 60 of {filteredUsers.length} matching users. Refine your search to narrow results.
                        </p>
                    )}
                </div>
            ) : (
                <form onSubmit={handleCreateUser} className="p-6 max-w-2xl space-y-5">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Create Customer Account</h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Creates an approved user account (OTP skipped) and immediately opens the Shop page for this customer.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="create-name" className="block text-sm font-medium text-gray-700 mb-1">
                                Full Name <span aria-hidden="true" className="text-red-500">*</span>
                            </label>
                            <input
                                id="create-name"
                                name="name"
                                type="text"
                                required
                                autoComplete="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                placeholder="e.g. Rahul Sharma"
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label htmlFor="create-phone" className="block text-sm font-medium text-gray-700 mb-1">
                                Phone Number (10 digits) <span aria-hidden="true" className="text-red-500">*</span>
                            </label>
                            <input
                                id="create-phone"
                                name="phoneNumber"
                                type="tel"
                                inputMode="numeric"
                                required
                                autoComplete="tel"
                                value={formData.phoneNumber}
                                onChange={handleInputChange}
                                placeholder="9876543210"
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label htmlFor="create-email" className="block text-sm font-medium text-gray-700 mb-1">
                                Email Address <span aria-hidden="true" className="text-red-500">*</span>
                            </label>
                            <input
                                id="create-email"
                                name="emailID"
                                type="email"
                                required
                                autoComplete="email"
                                autoCorrect="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                value={formData.emailID}
                                onChange={handleInputChange}
                                placeholder="customer@example.com"
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label htmlFor="create-gstin" className="block text-sm font-medium text-gray-700 mb-1">
                                GSTIN (Optional)
                            </label>
                            <input
                                id="create-gstin"
                                name="gstin"
                                type="text"
                                autoCorrect="off"
                                autoCapitalize="characters"
                                value={formData.gstin}
                                onChange={handleInputChange}
                                placeholder="22AAAAA0000A1Z5"
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label htmlFor="create-password" className="block text-sm font-medium text-gray-700">
                                Account Password (min 6 chars) <span aria-hidden="true" className="text-red-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={generateRandomPassword}
                                className="text-xs font-medium text-blue-600 hover:text-blue-800"
                            >
                                Auto-generate password
                            </button>
                        </div>
                        <div className="relative">
                            <input
                                id="create-password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                autoComplete="new-password"
                                value={formData.password}
                                onChange={handleInputChange}
                                placeholder="Enter or auto-generate password"
                                className="w-full px-3 py-2.5 pr-20 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="button"
                                aria-pressed={showPassword}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500 hover:text-gray-800"
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>
                        </div>
                    </div>

                    {createError && (
                        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                            {createError}
                        </div>
                    )}

                    <div className="flex items-center gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={creating}
                            className="px-6 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
                        >
                            {creating ? 'Creating User...' : 'Create User & Open Shop →'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('existing')}
                            className="px-4 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
