'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import axios from '../../../utils/axiosInstance';
import { useAuth } from '../../../contexts/AuthContext';
import UserSelectionStep from '../../../components/order-place/UserSelectionStep';
import AdminShopStep from '../../../components/order-place/AdminShopStep';
import AdminCheckoutStep from '../../../components/order-place/AdminCheckoutStep';

const STEPS = [
    { id: 1, label: 'Create / Select User' },
    { id: 2, label: 'Shop & Add to Cart' },
    { id: 3, label: 'Address & Place Order' },
];

function PlaceOrderContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isAuthenticated } = useAuth();

    const [step, setStep] = useState(1);
    const [selectedUser, setSelectedUser] = useState(null);
    const [cart, setCart] = useState([]);
    const [cartLoading, setCartLoading] = useState(false);

    const refreshCart = useCallback(async (uidOverride, preloadedItems = null) => {
        const uid = uidOverride || selectedUser?.uid;
        if (!uid) return;
        if (Array.isArray(preloadedItems)) {
            setCart(preloadedItems);
            return;
        }
        try {
            setCartLoading(true);
            const { data } = await axios.get(`/cart/admin/${uid}`);
            if (data?.success) {
                setCart(data.data?.items || []);
            }
        } catch (error) {
            console.error('Error loading customer cart:', error);
        } finally {
            setCartLoading(false);
        }
    }, [selectedUser?.uid]);

    // Support ?uid=<userUid> deep link (e.g. from All Users table)
    useEffect(() => {
        const initialUid = searchParams.get('uid');
        if (!initialUid || selectedUser?.uid === initialUid) return;

        axios
            .get(`/admin/users/${encodeURIComponent(initialUid)}`)
            .then(({ data }) => {
                if (data?.success && data?.data) {
                    setSelectedUser(data.data);
                    setStep(2);
                    refreshCart(data.data.uid);
                }
            })
            .catch((err) => {
                console.error('Failed to preselect user:', err);
                toast.error('Could not load requested user');
            });
    }, [searchParams, selectedUser?.uid, refreshCart]);

    const handleSelectUser = async (user) => {
        setSelectedUser(user);
        setStep(2);
        await refreshCart(user.uid);
    };

    const handleRefreshCartFromShop = async (preloadedItems) => {
        await refreshCart(selectedUser?.uid, preloadedItems);
    };

    const handleOrderPlaced = (orderID) => {
        router.push(`/orders/view/${orderID}`);
    };

    if (!isAuthenticated) {
        return null;
    }

    const cartSubtotal = cart.reduce(
        (sum, item) => sum + Number(item.productPrice || 0) * Number(item.units || 0),
        0
    );

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Page Header */}
            <header className="bg-white shadow-sm border-b">
                <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                            Place Order (Admin Assisted)
                        </h1>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Create or select a customer, shop products directly, add to cart, and place their order.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.push('/orders/all')}
                        className="px-3.5 py-2 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50"
                    >
                        ← Back to All Orders
                    </button>
                </div>

                {/* Stepper */}
                <nav aria-label="Order placement progress" className="px-4 sm:px-6 pb-4">
                    <ol className="flex flex-wrap items-center gap-2 sm:gap-4">
                        {STEPS.map((s, idx) => {
                            const isActive = step === s.id;
                            const isCompleted = step > s.id;
                            const canClick =
                                s.id === 1 ||
                                (s.id === 2 && !!selectedUser) ||
                                (s.id === 3 && !!selectedUser && cart.length > 0);

                            return (
                                <li key={s.id} className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={!canClick}
                                        aria-current={isActive ? 'step' : undefined}
                                        onClick={() => canClick && setStep(s.id)}
                                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                                            isActive
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : isCompleted
                                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                : 'bg-gray-100 text-gray-500'
                                        } disabled:opacity-60 disabled:cursor-not-allowed`}
                                    >
                                        <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-bold">
                                            {isCompleted ? '✓' : s.id}
                                        </span>
                                        <span>{s.label}</span>
                                    </button>
                                    {idx < STEPS.length - 1 && (
                                        <span className="text-gray-300 hidden sm:inline">→</span>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </nav>
            </header>

            <main className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto">
                {/* Active Selected Customer Banner */}
                {selectedUser && step > 1 && (
                    <div className="bg-white border border-blue-200 rounded-xl shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center uppercase text-sm flex-shrink-0">
                                {(selectedUser.name || selectedUser.username || 'U')[0]}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-bold text-gray-900 truncate">
                                        {selectedUser.name}
                                    </span>
                                    <span className="text-xs text-gray-500 font-mono">
                                        ({selectedUser.uid})
                                    </span>
                                </div>
                                <p className="text-xs text-gray-600 truncate">
                                    {selectedUser.phoneNumber} • {selectedUser.emailID}
                                    {selectedUser.gstin ? ` • GSTIN: ${selectedUser.gstin}` : ''}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="text-right hidden sm:block">
                                <p className="text-xs text-gray-500">Cart Summary</p>
                                <p className="text-sm font-bold text-gray-900">
                                    {cart.length} items • ₹{cartSubtotal.toFixed(2)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="px-3 py-1.5 text-xs font-semibold border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                            >
                                Switch User
                            </button>
                        </div>
                    </div>
                )}

                {step === 1 && (
                    <UserSelectionStep
                        selectedUser={selectedUser}
                        onSelectUser={handleSelectUser}
                    />
                )}

                {step === 2 && selectedUser && (
                    <AdminShopStep
                        selectedUser={selectedUser}
                        cart={cart}
                        cartLoading={cartLoading}
                        onRefreshCart={handleRefreshCartFromShop}
                        onProceedToCheckout={() => {
                            if (cart.length === 0) {
                                toast.error('Please add at least one product to cart first');
                                return;
                            }
                            setStep(3);
                        }}
                    />
                )}

                {step === 3 && selectedUser && (
                    <AdminCheckoutStep
                        selectedUser={selectedUser}
                        cart={cart}
                        onBackToShop={() => setStep(2)}
                        onOrderPlaced={handleOrderPlaced}
                    />
                )}
            </main>
        </div>
    );
}

export default function PlaceOrderPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-white flex items-center justify-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                </div>
            }
        >
            <PlaceOrderContent />
        </Suspense>
    );
}
