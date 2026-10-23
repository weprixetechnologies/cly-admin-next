'use client';

import { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import {
    FaSlidersH,
    FaRobot,
    FaClipboardList,
    FaSave,
    FaPlus,
    FaTrashAlt,
    FaExternalLinkAlt,
    FaChevronRight,
    FaUndo,
    FaCheck,
    FaLink,
    FaEye
} from 'react-icons/fa';

export default function WidgetSettingsPage() {
    const [activeTab, setActiveTab] = useState('switches'); // 'switches' | 'flow' | 'preview'

    // Widget General Settings
    const [widgetSettings, setWidgetSettings] = useState({
        contact_form_enabled: true,
        chatbot_enabled: true,
        contact_button_label: 'Quick Inquiry',
        chatbot_button_label: 'Chat with Us',
        chatbot_title: 'CLY Assistant',
        chatbot_welcome_message: 'Hi there! 👋 Welcome to Cursive Letters. How can we help you today?',
        contact_form_title: 'Quick Inquiry',
        contact_form_subtitle: 'Leave your contact and requirements. We will get back to you promptly!',
        shake_interval_seconds: 6
    });

    // Chatbot Flow
    const [chatbotFlow, setChatbotFlow] = useState({
        initialStepId: 'start',
        steps: []
    });

    const [loading, setLoading] = useState(true);
    const [savingSettings, setSavingSettings] = useState(false);
    const [savingFlow, setSavingFlow] = useState(false);

    // Simulator State for Live Preview Tab
    const [simStepId, setSimStepId] = useState('start');
    const [simMessages, setSimMessages] = useState([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const res = await axiosInstance.get('/admin/widget/settings');
            if (res.data?.success && res.data?.data) {
                const d = res.data.data;
                setWidgetSettings({
                    contact_form_enabled: Boolean(d.contact_form_enabled),
                    chatbot_enabled: Boolean(d.chatbot_enabled),
                    contact_button_label: d.contact_button_label || 'Quick Inquiry',
                    chatbot_button_label: d.chatbot_button_label || 'Chat with Us',
                    chatbot_title: d.chatbot_title || 'CLY Assistant',
                    chatbot_welcome_message: d.chatbot_welcome_message || 'Hi there! 👋 Welcome to Cursive Letters. How can we help you today?',
                    contact_form_title: d.contact_form_title || 'Quick Inquiry',
                    contact_form_subtitle: d.contact_form_subtitle || 'Leave your contact and requirements. We will get back to you promptly!',
                    shake_interval_seconds: Number(d.shake_interval_seconds) || 6
                });

                if (d.chatbot_flow) {
                    setChatbotFlow(d.chatbot_flow);
                    setSimStepId(d.chatbot_flow.initialStepId || d.chatbot_flow.steps?.[0]?.id || 'start');
                    const firstStep = d.chatbot_flow.steps?.find(s => s.id === (d.chatbot_flow.initialStepId || 'start')) || d.chatbot_flow.steps?.[0];
                    if (firstStep) {
                        setSimMessages([{ sender: 'bot', text: firstStep.message }]);
                    }
                }
            }
        } catch (err) {
            console.error('Failed to fetch widget settings:', err);
            toast.error('Failed to load settings.');
        } finally {
            setLoading(false);
        }
    };

    // Save Widget General Settings
    const handleSaveSettings = async () => {
        try {
            setSavingSettings(true);
            const res = await axiosInstance.put('/admin/widget/settings', widgetSettings);
            if (res.data?.success) {
                toast.success('Widget settings saved successfully!');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save settings.');
        } finally {
            setSavingSettings(false);
        }
    };

    // Save Chatbot Flow
    const handleSaveFlow = async () => {
        try {
            setSavingFlow(true);
            const res = await axiosInstance.put('/admin/widget/chatbot-flow', { flow: chatbotFlow });
            if (res.data?.success) {
                toast.success('Chatbot decision tree saved successfully!');
                // Reset simulator
                resetSimulator(chatbotFlow);
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save chatbot flow.');
        } finally {
            setSavingFlow(false);
        }
    };

    // Step Operations
    const handleAddStep = () => {
        const newId = `step_${Date.now()}`;
        const newStep = {
            id: newId,
            message: 'How can we help you further?',
            options: [
                {
                    id: `opt_${Date.now()}`,
                    label: 'Browse Products',
                    action: 'link',
                    url: '/products',
                    openInNewTab: false
                }
            ]
        };
        setChatbotFlow(prev => ({
            ...prev,
            steps: [...prev.steps, newStep]
        }));
    };

    const handleDeleteStep = (stepId) => {
        if (chatbotFlow.steps.length <= 1) {
            toast.warn('At least one step is required in the chatbot flow.');
            return;
        }
        if (chatbotFlow.initialStepId === stepId) {
            toast.warn('You cannot delete the Initial Starting Step. Change the initial step first.');
            return;
        }
        setChatbotFlow(prev => ({
            ...prev,
            steps: prev.steps.filter(s => s.id !== stepId)
        }));
    };

    const handleUpdateStepMessage = (stepId, newMessage) => {
        setChatbotFlow(prev => ({
            ...prev,
            steps: prev.steps.map(s => s.id === stepId ? { ...s, message: newMessage } : s)
        }));
    };

    // Option Operations
    const handleAddOption = (stepId) => {
        const newOpt = {
            id: `opt_${Date.now()}`,
            label: 'New Choice Option',
            action: 'step',
            nextStepId: chatbotFlow.steps[0]?.id || 'start'
        };

        setChatbotFlow(prev => ({
            ...prev,
            steps: prev.steps.map(s => s.id === stepId ? { ...s, options: [...s.options, newOpt] } : s)
        }));
    };

    const handleUpdateOption = (stepId, optId, field, value) => {
        setChatbotFlow(prev => ({
            ...prev,
            steps: prev.steps.map(s => {
                if (s.id !== stepId) return s;
                return {
                    ...s,
                    options: s.options.map(opt => {
                        if (opt.id !== optId) return opt;
                        return { ...opt, [field]: value };
                    })
                };
            })
        }));
    };

    const handleDeleteOption = (stepId, optId) => {
        setChatbotFlow(prev => ({
            ...prev,
            steps: prev.steps.map(s => {
                if (s.id !== stepId) return s;
                return {
                    ...s,
                    options: s.options.filter(opt => opt.id !== optId)
                };
            })
        }));
    };

    // Simulator Handler
    const resetSimulator = (flowToUse = chatbotFlow) => {
        const initId = flowToUse.initialStepId || flowToUse.steps?.[0]?.id || 'start';
        setSimStepId(initId);
        const step = flowToUse.steps?.find(s => s.id === initId) || flowToUse.steps?.[0];
        setSimMessages(step ? [{ sender: 'bot', text: step.message }] : []);
    };

    const handleSimOptionClick = (option) => {
        setSimMessages(prev => [...prev, { sender: 'user', text: option.label }]);

        setTimeout(() => {
            if (option.action === 'contact_form') {
                setSimMessages(prev => [
                    ...prev,
                    { sender: 'bot', text: '📋 [Action: Opens Floating Contact Form directly for lead collection]' }
                ]);
                return;
            }

            if (option.action === 'link') {
                setSimMessages(prev => [
                    ...prev,
                    { sender: 'bot', text: `🔗 [Action: Opens Link -> "${option.url}" ${option.openInNewTab ? '(new tab)' : '(same tab)'}]` }
                ]);
                return;
            }

            const nextStep = chatbotFlow.steps.find(s => s.id === option.nextStepId);
            if (nextStep) {
                setSimStepId(nextStep.id);
                setSimMessages(prev => [...prev, { sender: 'bot', text: nextStep.message }]);
            } else {
                setSimMessages(prev => [...prev, { sender: 'bot', text: 'End of current flow.' }]);
            }
        }, 250);
    };

    const currentSimStep = chatbotFlow.steps.find(s => s.id === simStepId) || chatbotFlow.steps[0];

    if (loading) {
        return (
            <div className="p-12 text-center text-slate-500">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                <p className="text-sm">Loading widget and chatbot configuration...</p>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                        Floating Widgets & Chatbot Settings
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Control widget switches, labels, and configure the conditional decision-tree chatbot.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {activeTab === 'switches' && (
                        <button
                            onClick={handleSaveSettings}
                            disabled={savingSettings}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                        >
                            <FaSave />
                            <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
                        </button>
                    )}
                    {activeTab === 'flow' && (
                        <button
                            onClick={handleSaveFlow}
                            disabled={savingFlow}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                        >
                            <FaSave />
                            <span>{savingFlow ? 'Saving Flow...' : 'Save Chatbot Flow'}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 gap-4 text-sm font-medium">
                <button
                    onClick={() => setActiveTab('switches')}
                    className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                        activeTab === 'switches'
                            ? 'border-blue-600 text-blue-600 font-bold'
                            : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <FaSlidersH className="w-4 h-4" />
                    <span>Widget Switches & Labels</span>
                </button>

                <button
                    onClick={() => setActiveTab('flow')}
                    className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                        activeTab === 'flow'
                            ? 'border-blue-600 text-blue-600 font-bold'
                            : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <FaRobot className="w-4 h-4" />
                    <span>Chatbot Flow Builder ({chatbotFlow.steps.length} steps)</span>
                </button>

                <button
                    onClick={() => {
                        setActiveTab('preview');
                        resetSimulator();
                    }}
                    className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                        activeTab === 'preview'
                            ? 'border-blue-600 text-blue-600 font-bold'
                            : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <FaEye className="w-4 h-4" />
                    <span>Live Simulator Preview</span>
                </button>
            </div>

            {/* TAB 1: SWITCHES & LABELS */}
            {activeTab === 'switches' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Master Switches */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Visibility & Master Toggles</h2>
                            <p className="text-xs text-slate-500 mt-1">
                                Control which floating buttons are rendered at the bottom-right of the user website. You can turn on both, either one, or turn off both.
                            </p>
                        </div>

                        {/* Floating Contact Form Toggle */}
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg">
                                    <FaClipboardList />
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900 text-sm">Floating Contact Form</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Captures leads (Name, Phone, Address, Requirement) and shakes periodically.
                                    </p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={widgetSettings.contact_form_enabled}
                                    onChange={(e) =>
                                        setWidgetSettings(prev => ({
                                            ...prev,
                                            contact_form_enabled: e.target.checked
                                        }))
                                    }
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                            </label>
                        </div>

                        {/* Floating Chatbot Toggle */}
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0 text-lg">
                                    <FaRobot />
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900 text-sm">Floating Chatbot</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Interactive decision-tree assistant with conditional selectable button responses.
                                    </p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={widgetSettings.chatbot_enabled}
                                    onChange={(e) =>
                                        setWidgetSettings(prev => ({
                                            ...prev,
                                            chatbot_enabled: e.target.checked
                                        }))
                                    }
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>

                        {/* Shake Interval */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Contact Form Shake Interval (Seconds)
                            </label>
                            <input
                                type="number"
                                min={3}
                                max={30}
                                value={widgetSettings.shake_interval_seconds}
                                onChange={(e) =>
                                    setWidgetSettings(prev => ({
                                        ...prev,
                                        shake_interval_seconds: Number(e.target.value) || 6
                                    }))
                                }
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900"
                            />
                            <p className="text-[11px] text-slate-400 mt-1">
                                Controls the periodic gentle CSS shake frequency (executed completely on GPU with 0% CPU consumption).
                            </p>
                        </div>
                    </div>

                    {/* Titles and Tooltips */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                        <h2 className="text-lg font-bold text-slate-900">Button Labels & Headings</h2>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Contact Form Button Tooltip
                            </label>
                            <input
                                type="text"
                                value={widgetSettings.contact_button_label}
                                onChange={(e) => setWidgetSettings(prev => ({ ...prev, contact_button_label: e.target.value }))}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Chatbot Button Tooltip
                            </label>
                            <input
                                type="text"
                                value={widgetSettings.chatbot_button_label}
                                onChange={(e) => setWidgetSettings(prev => ({ ...prev, chatbot_button_label: e.target.value }))}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Chatbot Name / Modal Title
                            </label>
                            <input
                                type="text"
                                value={widgetSettings.chatbot_title}
                                onChange={(e) => setWidgetSettings(prev => ({ ...prev, chatbot_title: e.target.value }))}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Contact Form Subtitle
                            </label>
                            <textarea
                                rows={2}
                                value={widgetSettings.contact_form_subtitle}
                                onChange={(e) => setWidgetSettings(prev => ({ ...prev, contact_form_subtitle: e.target.value }))}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900 resize-none"
                            />
                        </div>

                        <div className="pt-2">
                            <button
                                onClick={handleSaveSettings}
                                disabled={savingSettings}
                                className="w-full py-2.5 bg-slate-900 hover:bg-black text-white text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                {savingSettings ? 'Saving...' : 'Save General Settings'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: CHATBOT FLOW BUILDER */}
            {activeTab === 'flow' && (
                <div className="space-y-6">
                    {/* Top control bar: Initial Step & Add Step */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                                Initial Starting Step:
                            </span>
                            <select
                                value={chatbotFlow.initialStepId}
                                onChange={(e) => setChatbotFlow(prev => ({ ...prev, initialStepId: e.target.value }))}
                                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer"
                            >
                                {chatbotFlow.steps.map(s => (
                                    <option key={s.id} value={s.id}>
                                        {s.id}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleAddStep}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                            >
                                <FaPlus className="w-3 h-3" />
                                <span>Add New Step</span>
                            </button>
                            <button
                                onClick={handleSaveFlow}
                                disabled={savingFlow}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                            >
                                <FaSave className="w-3 h-3" />
                                <span>Save Flow</span>
                            </button>
                        </div>
                    </div>

                    {/* Steps list */}
                    <div className="space-y-6">
                        {chatbotFlow.steps.map((step, stepIndex) => {
                            const isInitial = step.id === chatbotFlow.initialStepId;

                            return (
                                <div
                                    key={step.id}
                                    className={`bg-white rounded-2xl border p-5 md:p-6 shadow-xs transition-all ${
                                        isInitial ? 'border-indigo-300 ring-2 ring-indigo-50' : 'border-slate-200'
                                    }`}
                                >
                                    {/* Step Header */}
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                                                {stepIndex + 1}
                                            </span>
                                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                                                ID: {step.id}
                                            </span>
                                            {isInitial && (
                                                <span className="text-[11px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                                                    Initial Starting Step
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => handleDeleteStep(step.id)}
                                            title="Delete step"
                                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                        >
                                            <FaTrashAlt className="w-3.5 h-3.5" />
                                        </button>
                                    </div>

                                    {/* Bot Message Box */}
                                    <div className="mb-5">
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                            Bot Response Message
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={step.message}
                                            onChange={(e) => handleUpdateStepMessage(step.id, e.target.value)}
                                            placeholder="What does the assistant say at this step?"
                                            className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 text-slate-900 resize-none"
                                        />
                                    </div>

                                    {/* Selectable Buttons */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                Selectable Option Buttons ({step.options.length})
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleAddOption(step.id)}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                                            >
                                                <FaPlus className="w-2.5 h-2.5" />
                                                <span>Add Button Choice</span>
                                            </button>
                                        </div>

                                        <div className="space-y-2.5">
                                            {step.options.map((opt, optIndex) => (
                                                <div
                                                    key={opt.id || optIndex}
                                                    className="p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl flex flex-col md:flex-row md:items-center gap-3 text-xs"
                                                >
                                                    {/* Label */}
                                                    <div className="flex-1">
                                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                                            Button Label
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={opt.label}
                                                            onChange={(e) => handleUpdateOption(step.id, opt.id, 'label', e.target.value)}
                                                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                                                        />
                                                    </div>

                                                    {/* Action Type */}
                                                    <div className="w-full md:w-44">
                                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                                            Action Type
                                                        </label>
                                                        <select
                                                            value={opt.action}
                                                            onChange={(e) => handleUpdateOption(step.id, opt.id, 'action', e.target.value)}
                                                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium cursor-pointer"
                                                        >
                                                            <option value="step">Go to Step</option>
                                                            <option value="link">Open URL / Hyperlink</option>
                                                            <option value="contact_form">Open Contact Form</option>
                                                        </select>
                                                    </div>

                                                    {/* Target Config based on action */}
                                                    {opt.action === 'step' && (
                                                        <div className="w-full md:w-48">
                                                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                                                Target Step
                                                            </label>
                                                            <select
                                                                value={opt.nextStepId}
                                                                onChange={(e) => handleUpdateOption(step.id, opt.id, 'nextStepId', e.target.value)}
                                                                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium cursor-pointer"
                                                            >
                                                                {chatbotFlow.steps.map(s => (
                                                                    <option key={s.id} value={s.id}>
                                                                        {s.id} ({s.message.slice(0, 20)}...)
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}

                                                    {opt.action === 'link' && (
                                                        <div className="w-full md:w-56 space-y-1">
                                                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                                URL / Link
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={opt.url || ''}
                                                                placeholder="/products or https://..."
                                                                onChange={(e) => handleUpdateOption(step.id, opt.id, 'url', e.target.value)}
                                                                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                                                            />
                                                            <label className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-1 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(opt.openInNewTab)}
                                                                    onChange={(e) => handleUpdateOption(step.id, opt.id, 'openInNewTab', e.target.checked)}
                                                                    className="rounded text-blue-600 focus:ring-0"
                                                                />
                                                                <span>Open in new tab</span>
                                                            </label>
                                                        </div>
                                                    )}

                                                    {opt.action === 'contact_form' && (
                                                        <div className="w-full md:w-48 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                                                            ✓ Opens Lead Capture Form
                                                        </div>
                                                    )}

                                                    {/* Delete Option */}
                                                    <div className="flex items-end justify-end pt-2 md:pt-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteOption(step.id, opt.id)}
                                                            title="Delete button"
                                                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                                        >
                                                            <FaTrashAlt className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB 3: LIVE SIMULATOR PREVIEW */}
            {activeTab === 'preview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                            <h3 className="text-lg font-bold text-slate-900">Live Decision-Tree Simulator</h3>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Test your configured chatbot flow as the visitor will experience it. Click options on the phone preview on the right to navigate steps, trigger links, or open the contact form.
                            </p>

                            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-xs text-slate-500">
                                    Current Simulated Step: <strong className="text-slate-800">{simStepId}</strong>
                                </span>
                                <button
                                    onClick={() => resetSimulator()}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                >
                                    <FaUndo className="w-3 h-3" />
                                    <span>Restart Simulation</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Phone Mockup */}
                    <div className="flex justify-center">
                        <div className="w-[360px] h-[540px] bg-white rounded-3xl shadow-2xl border-4 border-slate-800 overflow-hidden flex flex-col">
                            {/* Simulator Header */}
                            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-3.5 flex items-center gap-3 shadow-md">
                                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs">
                                    <FaRobot />
                                </div>
                                <div>
                                    <h4 className="font-bold text-xs leading-tight">
                                        {widgetSettings.chatbot_title || 'CLY Assistant'}
                                    </h4>
                                    <p className="text-[10px] text-blue-200 mt-0.5">Live Mockup Preview</p>
                                </div>
                            </div>

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 text-xs">
                                {simMessages.map((msg, i) => (
                                    <div
                                        key={i}
                                        className={`flex items-start gap-2 ${
                                            msg.sender === 'user' ? 'justify-end' : 'justify-start'
                                        }`}
                                    >
                                        {msg.sender === 'bot' && (
                                            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-[10px]">
                                                <FaRobot />
                                            </div>
                                        )}
                                        <div
                                            className={`max-w-[82%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                                                msg.sender === 'user'
                                                    ? 'bg-blue-600 text-white rounded-br-none'
                                                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none shadow-xs'
                                            }`}
                                        >
                                            {msg.text}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Selectable Buttons Area */}
                            <div className="p-3 bg-white border-t border-slate-200 space-y-1.5">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                    Selectable Options:
                                </p>
                                {currentSimStep?.options?.map((opt) => (
                                    <button
                                        key={opt.id}
                                        onClick={() => handleSimOptionClick(opt)}
                                        className="w-full flex items-center justify-between text-left px-3 py-2 text-xs font-medium bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg border border-slate-200 hover:border-blue-300 transition-all cursor-pointer"
                                    >
                                        <span className="truncate">{opt.label}</span>
                                        <span className="text-slate-400">
                                            {opt.action === 'link' ? (
                                                <FaExternalLinkAlt className="w-2.5 h-2.5" />
                                            ) : (
                                                <FaChevronRight className="w-2.5 h-2.5" />
                                            )}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
