'use client';

import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import {
    FaUserCheck,
    FaPhoneAlt,
    FaWhatsapp,
    FaSearch,
    FaFilter,
    FaFileExcel,
    FaSync,
    FaTrashAlt,
    FaEye,
    FaSave,
    FaTimes,
    FaInbox,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt
} from 'react-icons/fa';

export default function LeadsPage() {
    const [leads, setLeads] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        new: 0,
        contacted: 0,
        in_progress: 0,
        converted: 0,
        closed: 0
    });
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    });

    // Filters
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sourceFilter, setSourceFilter] = useState('all');

    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);

    // Selected lead for details modal
    const [selectedLead, setSelectedLead] = useState(null);
    const [adminNotes, setAdminNotes] = useState('');
    const [savingNotes, setSavingNotes] = useState(false);

    // Lead to delete
    const [leadToDelete, setLeadToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchStats = async () => {
        try {
            setStatsLoading(true);
            const res = await axiosInstance.get('/admin/leads/stats');
            if (res.data?.success) {
                setStats(res.data.data);
            }
        } catch (err) {
            console.error('Failed to fetch lead stats:', err);
        } finally {
            setStatsLoading(false);
        }
    };

    const fetchLeads = useCallback(async (pageToLoad = 1) => {
        try {
            setLoading(true);
            const params = {
                page: pageToLoad,
                limit: pagination.limit,
                status: statusFilter,
                source: sourceFilter,
                search: search.trim() || undefined
            };

            const res = await axiosInstance.get('/admin/leads', { params });
            if (res.data?.success) {
                setLeads(res.data.data.leads || []);
                setPagination(res.data.data.pagination);
            }
        } catch (err) {
            console.error('Failed to fetch leads:', err);
            toast.error(err.response?.data?.message || 'Failed to load leads.');
        } finally {
            setLoading(false);
        }
    }, [pagination.limit, statusFilter, sourceFilter, search]);

    useEffect(() => {
        fetchStats();
    }, []);

    useEffect(() => {
        fetchLeads(1);
    }, [fetchLeads]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        fetchLeads(1);
    };

    const handleStatusChange = async (leadId, newStatus) => {
        try {
            const res = await axiosInstance.put(`/admin/leads/${leadId}`, { status: newStatus });
            if (res.data?.success) {
                toast.success('Status updated');
                // Update local list
                setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, status: newStatus } : l)));
                if (selectedLead && selectedLead.id === leadId) {
                    setSelectedLead(prev => ({ ...prev, status: newStatus }));
                }
                fetchStats();
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to update status.');
        }
    };

    const handleSaveNotes = async () => {
        if (!selectedLead) return;
        try {
            setSavingNotes(true);
            const res = await axiosInstance.put(`/admin/leads/${selectedLead.id}`, { notes: adminNotes });
            if (res.data?.success) {
                toast.success('Notes saved');
                setLeads(prev => prev.map(l => (l.id === selectedLead.id ? { ...l, notes: adminNotes } : l)));
                setSelectedLead(prev => ({ ...prev, notes: adminNotes }));
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save notes.');
        } finally {
            setSavingNotes(false);
        }
    };

    const handleDeleteLead = async () => {
        if (!leadToDelete) return;
        try {
            setDeleting(true);
            const res = await axiosInstance.delete(`/admin/leads/${leadToDelete.id}`);
            if (res.data?.success) {
                toast.success('Lead deleted');
                setLeads(prev => prev.filter(l => l.id !== leadToDelete.id));
                if (selectedLead?.id === leadToDelete.id) {
                    setSelectedLead(null);
                }
                setLeadToDelete(null);
                fetchStats();
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete lead.');
        } finally {
            setDeleting(false);
        }
    };

    const handleOpenDetails = (lead) => {
        setSelectedLead(lead);
        setAdminNotes(lead.notes || '');
    };

    const handleExportExcel = () => {
        if (leads.length === 0) {
            toast.warn('No leads available to export.');
            return;
        }

        const dataToExport = leads.map(l => ({
            'ID': l.id,
            'Date': new Date(l.created_at).toLocaleString('en-IN'),
            'Name': l.name,
            'Phone': l.phone,
            'Address': l.address || '—',
            'Requirement': l.requirement,
            'Source': l.source === 'floating_form' ? 'Floating Widget' : 'Contact Us Page',
            'Status': l.status.toUpperCase(),
            'Notes': l.notes || ''
        }));

        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Leads');
        XLSX.writeFile(wb, `cly_leads_${new Date().toISOString().slice(0, 10)}.xlsx`);
        toast.success('Leads exported to Excel.');
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'new':
                return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'contacted':
                return 'bg-amber-100 text-amber-800 border-amber-200';
            case 'in_progress':
                return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'converted':
                return 'bg-emerald-100 text-emerald-800 border-emerald-200';
            case 'closed':
                return 'bg-gray-100 text-gray-700 border-gray-200';
            default:
                return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const cleanPhoneForWhatsApp = (phone) => {
        const digits = phone.replace(/[^0-9]/g, '');
        if (digits.length === 10) return `91${digits}`;
        return digits;
    };

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                        Lead Inquiries
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Captured from the floating contact form and Contact Us page.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        onClick={() => {
                            fetchStats();
                            fetchLeads(pagination.page);
                        }}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
                    >
                        <FaSync className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                    </button>

                    <button
                        onClick={handleExportExcel}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                        <FaFileExcel className="w-4 h-4" />
                        <span>Export Excel</span>
                    </button>
                </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Leads</span>
                        <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center text-sm">
                            <FaInbox />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-slate-900 mt-2">
                        {statsLoading ? '...' : stats.total}
                    </p>
                </div>

                <div className="bg-white rounded-xl border border-blue-200/80 p-5 shadow-xs bg-gradient-to-br from-blue-50/50 to-white">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">New Inquiries</span>
                        <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-sm">
                            <FaUserCheck />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-blue-700 mt-2">
                        {statsLoading ? '...' : stats.new}
                    </p>
                </div>

                <div className="bg-white rounded-xl border border-purple-200/80 p-5 shadow-xs bg-gradient-to-br from-purple-50/50 to-white">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-purple-700 uppercase tracking-wider">In Progress</span>
                        <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-sm">
                            <FaClock />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-purple-700 mt-2">
                        {statsLoading ? '...' : (stats.contacted + stats.in_progress)}
                    </p>
                </div>

                <div className="bg-white rounded-xl border border-emerald-200/80 p-5 shadow-xs bg-gradient-to-br from-emerald-50/50 to-white">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Converted</span>
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm">
                            <FaCheckCircle />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-emerald-700 mt-2">
                        {statsLoading ? '...' : stats.converted}
                    </p>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            <FaSearch className="w-3.5 h-3.5" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, phone, or requirement..."
                            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
                            <FaFilter className="text-slate-400 w-3 h-3" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
                            >
                                <option value="all">All Statuses</option>
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="in_progress">In Progress</option>
                                <option value="converted">Converted</option>
                                <option value="closed">Closed</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
                            <span className="text-slate-400 text-xs">Source:</span>
                            <select
                                value={sourceFilter}
                                onChange={(e) => setSourceFilter(e.target.value)}
                                className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
                            >
                                <option value="all">All Sources</option>
                                <option value="floating_form">Floating Widget</option>
                                <option value="contact_page">Contact Us Page</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
                        >
                            Filter
                        </button>
                    </div>
                </form>
            </div>

            {/* Leads Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                                <th className="py-3.5 px-4">Date</th>
                                <th className="py-3.5 px-4">Customer</th>
                                <th className="py-3.5 px-4">Phone / WhatsApp</th>
                                <th className="py-3.5 px-4">Requirement</th>
                                <th className="py-3.5 px-4">Source</th>
                                <th className="py-3.5 px-4">Status</th>
                                <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-500">
                                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                                        <p className="text-xs">Loading lead inquiries...</p>
                                    </td>
                                </tr>
                            ) : leads.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-400">
                                        <FaInbox className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                                        <p className="font-medium text-slate-600">No leads found</p>
                                        <p className="text-xs text-slate-400 mt-1">Inquiries submitted via the floating form or contact page will appear here.</p>
                                    </td>
                                </tr>
                            ) : (
                                leads.map((lead) => (
                                    <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                                        {/* Date */}
                                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                                            {new Date(lead.created_at).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                            <span className="block text-[11px] text-slate-400">
                                                {new Date(lead.created_at).toLocaleTimeString('en-IN', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </span>
                                        </td>

                                        {/* Name */}
                                        <td className="py-3 px-4">
                                            <p className="font-semibold text-slate-900">{lead.name}</p>
                                            {lead.address && (
                                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate max-w-xs">
                                                    <FaMapMarkerAlt className="w-2.5 h-2.5 text-slate-400 flex-shrink-0" />
                                                    <span className="truncate">{lead.address}</span>
                                                </p>
                                            )}
                                        </td>

                                        {/* Phone */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <a
                                                    href={`tel:${lead.phone}`}
                                                    className="font-mono text-xs text-slate-800 hover:text-blue-600 transition-colors font-medium"
                                                >
                                                    {lead.phone}
                                                </a>
                                                <a
                                                    href={`https://wa.me/${cleanPhoneForWhatsApp(lead.phone)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title="Chat on WhatsApp"
                                                    className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-all text-xs"
                                                >
                                                    <FaWhatsapp />
                                                </a>
                                            </div>
                                        </td>

                                        {/* Requirement */}
                                        <td className="py-3 px-4 max-w-xs">
                                            <p className="text-xs text-slate-700 line-clamp-2" title={lead.requirement}>
                                                {lead.requirement}
                                            </p>
                                        </td>

                                        {/* Source */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md ${
                                                lead.source === 'floating_form'
                                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                                    : 'bg-teal-50 text-teal-700 border border-teal-200'
                                            }`}>
                                                {lead.source === 'floating_form' ? 'Floating Widget' : 'Contact Page'}
                                            </span>
                                        </td>

                                        {/* Status */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <select
                                                value={lead.status}
                                                onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                                                className={`text-xs font-semibold px-2.5 py-1 rounded-md border focus:outline-none cursor-pointer ${getStatusBadge(
                                                    lead.status
                                                )}`}
                                            >
                                                <option value="new">New</option>
                                                <option value="contacted">Contacted</option>
                                                <option value="in_progress">In Progress</option>
                                                <option value="converted">Converted</option>
                                                <option value="closed">Closed</option>
                                            </select>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3 px-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    onClick={() => handleOpenDetails(lead)}
                                                    title="View details & notes"
                                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                                >
                                                    <FaEye className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => setLeadToDelete(lead)}
                                                    title="Delete lead"
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                                >
                                                    <FaTrashAlt className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="px-4 py-3 bg-slate-50/60 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                        <span>
                            Showing page <span className="font-semibold">{pagination.page}</span> of{' '}
                            <span className="font-semibold">{pagination.totalPages}</span> ({pagination.total} total)
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => fetchLeads(pagination.page - 1)}
                                disabled={pagination.page <= 1}
                                className="px-3 py-1 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => fetchLeads(pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                                className="px-3 py-1 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* DETAILS & NOTES MODAL */}
            {selectedLead && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                            <div>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getStatusBadge(selectedLead.status)}`}>
                                    {selectedLead.status}
                                </span>
                                <h3 className="text-xl font-bold text-slate-900 mt-2">{selectedLead.name}</h3>
                                <p className="text-xs text-slate-500">
                                    Submitted on {new Date(selectedLead.created_at).toLocaleString('en-IN')}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedLead(null)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                                <FaTimes className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Contact details row */}
                        <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                            <div>
                                <span className="text-slate-400 font-medium block">Phone / WhatsApp:</span>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="font-semibold text-slate-900">{selectedLead.phone}</span>
                                    <a
                                        href={`https://wa.me/${cleanPhoneForWhatsApp(selectedLead.phone)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-emerald-600 hover:text-emerald-700"
                                    >
                                        <FaWhatsapp className="w-4 h-4" />
                                    </a>
                                    <a href={`tel:${selectedLead.phone}`} className="text-blue-600 hover:text-blue-700">
                                        <FaPhoneAlt className="w-3 h-3" />
                                    </a>
                                </div>
                            </div>
                            <div>
                                <span className="text-slate-400 font-medium block">Source:</span>
                                <span className="font-semibold text-slate-900 mt-1 inline-block">
                                    {selectedLead.source === 'floating_form' ? 'Floating Widget' : 'Contact Us Page'}
                                </span>
                            </div>
                            {selectedLead.address && (
                                <div className="col-span-2 pt-2 border-t border-slate-200/60">
                                    <span className="text-slate-400 font-medium block">Address / Location:</span>
                                    <span className="text-slate-800 mt-0.5 block">{selectedLead.address}</span>
                                </div>
                            )}
                        </div>

                        {/* Requirement description */}
                        <div>
                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                Requirement Details
                            </h4>
                            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                                {selectedLead.requirement}
                            </div>
                        </div>

                        {/* Admin Internal Notes */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    Internal Admin Notes
                                </h4>
                                <span className="text-[11px] text-slate-400">Only visible to administrators</span>
                            </div>
                            <textarea
                                rows={3}
                                value={adminNotes}
                                onChange={(e) => setAdminNotes(e.target.value)}
                                placeholder="Add follow-up details, quotation sent, customer requirements, call logs..."
                                className="w-full p-3 text-xs md:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all text-slate-900 resize-none"
                            />
                            <div className="mt-2 flex justify-end">
                                <button
                                    onClick={handleSaveNotes}
                                    disabled={savingNotes}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                    <FaSave className="w-3 h-3" />
                                    <span>{savingNotes ? 'Saving...' : 'Save Notes'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Change status inside modal */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-600">Update Status:</span>
                                <select
                                    value={selectedLead.status}
                                    onChange={(e) => handleStatusChange(selectedLead.id, e.target.value)}
                                    className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer"
                                >
                                    <option value="new">New</option>
                                    <option value="contacted">Contacted</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="converted">Converted</option>
                                    <option value="closed">Closed</option>
                                </select>
                            </div>

                            <button
                                onClick={() => setSelectedLead(null)}
                                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION MODAL */}
            {leadToDelete && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl border border-slate-200 space-y-4">
                        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl">
                            <FaTrashAlt />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Delete Lead Inquiry?</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Are you sure you want to delete inquiry from <span className="font-semibold text-slate-800">{leadToDelete.name}</span>? This action cannot be undone.
                        </p>
                        <div className="flex items-center justify-center gap-3 pt-2">
                            <button
                                onClick={() => setLeadToDelete(null)}
                                disabled={deleting}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteLead}
                                disabled={deleting}
                                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {deleting ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
