'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import axios from '../../utils/axiosInstance';

export default function AdminCheckoutStep({
    selectedUser,
    cart,
    onBackToShop,
    onOrderPlaced,
}) {
    const [addresses, setAddresses] = useState([]);
    const [loadingAddresses, setLoadingAddresses] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState(null);
    const [isCreatingAddress, setIsCreatingAddress] = useState(false);
    const [savingAddress, setSavingAddress] = useState(false);

    const [newAddress, setNewAddress] = useState({
        name: selectedUser?.name || '',
        phone: selectedUser?.phoneNumber || '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false,
    });

    const [paymentMode, setPaymentMode] = useState('COD');
    const [couponCode, setCouponCode] = useState('');
    const [customerComment, setCustomerComment] = useState('');
    const [themeCategory, setThemeCategory] = useState('');
    const [placing, setPlacing] = useState(false);
    const [placeError, setPlaceError] = useState('');

    const loadAddresses = useCallback(async () => {
        if (!selectedUser?.uid) return;
        try {
            setLoadingAddresses(true);
            const { data } = await axios.get(`/addresses/admin/${selectedUser.uid}`);
            const list = data?.data || [];
            setAddresses(list);

            setSelectedAddress((prev) => {
                if (prev && list.some((a) => a.addressID === prev.addressID)) {
                    return list.find((a) => a.addressID === prev.addressID);
                }
                const def = list.find((a) => a.isDefault) || list[0] || null;
                return def;
            });

            if (list.length === 0) {
                setIsCreatingAddress(true);
            }
        } catch (error) {
            console.error('Error loading addresses:', error);
            toast.error('Failed to load customer addresses');
        } finally {
            setLoadingAddresses(false);
        }
    }, [selectedUser?.uid]);

    useEffect(() => {
        loadAddresses();
        setNewAddress((prev) => ({
            ...prev,
            name: selectedUser?.name || '',
            phone: selectedUser?.phoneNumber || '',
        }));
    }, [loadAddresses, selectedUser?.name, selectedUser?.phoneNumber]);

    const handleCreateAddress = async (e) => {
        e.preventDefault();
        if (
            !newAddress.name.trim() ||
            !newAddress.phone.trim() ||
            !newAddress.addressLine1.trim() ||
            !newAddress.city.trim() ||
            !newAddress.state.trim() ||
            !newAddress.pincode.trim()
        ) {
            toast.error('Please fill in all required address fields');
            return;
        }

        try {
            setSavingAddress(true);
            const { data } = await axios.post(`/addresses/admin/${selectedUser.uid}`, {
                ...newAddress,
                isDefault: addresses.length === 0 ? true : newAddress.isDefault,
            });

            if (data?.success && data?.data) {
                toast.success('Address saved');
                const created = data.data;
                setSelectedAddress(created);
                setIsCreatingAddress(false);
                setNewAddress({
                    name: selectedUser?.name || '',
                    phone: selectedUser?.phoneNumber || '',
                    addressLine1: '',
                    addressLine2: '',
                    city: '',
                    state: '',
                    pincode: '',
                    isDefault: false,
                });
                await loadAddresses();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save address');
        } finally {
            setSavingAddress(false);
        }
    };

    const handleSetDefault = async (addressID) => {
        try {
            await axios.put(`/addresses/admin/${selectedUser.uid}/${addressID}/set-default`);
            toast.success('Default address updated');
            await loadAddresses();
        } catch (error) {
            toast.error('Failed to update default address');
        }
    };

    const handleDeleteAddress = async (addressID) => {
        if (!confirm('Delete this address?')) return;
        try {
            await axios.delete(`/addresses/admin/${selectedUser.uid}/${addressID}`);
            toast.success('Address deleted');
            if (selectedAddress?.addressID === addressID) {
                setSelectedAddress(null);
            }
            await loadAddresses();
        } catch (error) {
            toast.error('Failed to delete address');
        }
    };

    const handlePlaceOrder = async () => {
        setPlaceError('');
        if (!cart || cart.length === 0) {
            setPlaceError('Cart is empty. Please add products first.');
            return;
        }
        if (!selectedAddress) {
            setPlaceError('Please select or create a delivery address.');
            toast.error('Please select or create a delivery address.');
            return;
        }

        try {
            setPlacing(true);
            const { data } = await axios.post(`/order/admin/${selectedUser.uid}/place-order`, {
                address: selectedAddress,
                paymentMode,
                couponCode: couponCode.trim() || null,
                customerComment: customerComment.trim() || null,
                themeCategory: themeCategory.trim() || null,
            });

            if (data?.success && data?.data?.orderID) {
                toast.success(`Order ${data.data.orderID} placed successfully!`);
                onOrderPlaced(data.data.orderID);
            } else {
                const msg = data?.message || 'Failed to place order';
                setPlaceError(msg);
                toast.error(msg);
            }
        } catch (error) {
            const msg = error.response?.data?.message || error.response?.data?.error || 'Failed to place order';
            setPlaceError(msg);
            toast.error(msg);
        } finally {
            setPlacing(false);
        }
    };

    const subtotal = cart.reduce(
        (sum, item) => sum + Number(item.productPrice || 0) * Number(item.units || 0),
        0
    );
    const totalUnits = cart.reduce((sum, item) => sum + Number(item.units || 0), 0);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Delivery Address, Payment Mode & Comments */}
            <div className="lg:col-span-8 space-y-5">
                {/* Delivery Address Section */}
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">Delivery Address</h2>
                            <p className="text-xs text-gray-500">
                                Select an existing address for {selectedUser.name} or add a new one.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                if (!isCreatingAddress) {
                                    setNewAddress({
                                        name: selectedUser?.name || '',
                                        phone: selectedUser?.phoneNumber || '',
                                        addressLine1: '',
                                        addressLine2: '',
                                        city: '',
                                        state: '',
                                        pincode: '',
                                        isDefault: addresses.length === 0,
                                    });
                                }
                                setIsCreatingAddress((prev) => !prev);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        >
                            {isCreatingAddress ? 'Cancel New Address' : '+ Add New Address'}
                        </button>
                    </div>

                    {isCreatingAddress && (
                        <form
                            onSubmit={handleCreateAddress}
                            className="mb-5 p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-4"
                        >
                            <h3 className="text-sm font-semibold text-gray-900">New Delivery Address</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="addr-name" className="block text-xs font-medium text-gray-700 mb-1">
                                        Full Name *
                                    </label>
                                    <input
                                        id="addr-name"
                                        type="text"
                                        required
                                        autoComplete="name"
                                        value={newAddress.name}
                                        onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="addr-phone" className="block text-xs font-medium text-gray-700 mb-1">
                                        Phone Number *
                                    </label>
                                    <input
                                        id="addr-phone"
                                        type="tel"
                                        required
                                        autoComplete="tel"
                                        value={newAddress.phone}
                                        onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="addr-line1" className="block text-xs font-medium text-gray-700 mb-1">
                                    Address Line 1 *
                                </label>
                                <input
                                    id="addr-line1"
                                    type="text"
                                    required
                                    autoComplete="address-line1"
                                    value={newAddress.addressLine1}
                                    onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                                    placeholder="Street address, building, house/shop number"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="addr-line2" className="block text-xs font-medium text-gray-700 mb-1">
                                    Address Line 2 (Optional)
                                </label>
                                <input
                                    id="addr-line2"
                                    type="text"
                                    autoComplete="address-line2"
                                    value={newAddress.addressLine2}
                                    onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                                    placeholder="Landmark, suite, floor, etc."
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label htmlFor="addr-city" className="block text-xs font-medium text-gray-700 mb-1">
                                        City *
                                    </label>
                                    <input
                                        id="addr-city"
                                        type="text"
                                        required
                                        autoComplete="address-level2"
                                        value={newAddress.city}
                                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="addr-state" className="block text-xs font-medium text-gray-700 mb-1">
                                        State *
                                    </label>
                                    <input
                                        id="addr-state"
                                        type="text"
                                        required
                                        autoComplete="address-level1"
                                        value={newAddress.state}
                                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="addr-pincode" className="block text-xs font-medium text-gray-700 mb-1">
                                        Pincode *
                                    </label>
                                    <input
                                        id="addr-pincode"
                                        type="text"
                                        required
                                        inputMode="numeric"
                                        autoComplete="postal-code"
                                        value={newAddress.pincode}
                                        onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={newAddress.isDefault}
                                    onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span>Set as default address</span>
                            </label>

                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={savingAddress}
                                    className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {savingAddress ? 'Saving...' : 'Save & Select Address'}
                                </button>
                                {addresses.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsCreatingAddress(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-white"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    )}

                    {loadingAddresses ? (
                        <div className="py-6 text-center text-sm text-gray-500">Loading addresses...</div>
                    ) : addresses.length === 0 ? (
                        <div className="py-6 text-center text-sm text-gray-500 border border-dashed border-gray-200 rounded-lg">
                            No saved addresses for this user yet. Fill out the form above to add one.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {addresses.map((addr) => {
                                const isSelected = selectedAddress?.addressID === addr.addressID;
                                return (
                                    <div
                                        key={addr.addressID}
                                        onClick={() => setSelectedAddress(addr)}
                                        className={`p-4 border rounded-xl cursor-pointer transition-all flex items-start justify-between gap-4 ${
                                            isSelected
                                                ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                                                : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-semibold text-gray-900">{addr.name}</span>
                                                {!!addr.isDefault && (
                                                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-700 rounded-full">
                                                        Default
                                                    </span>
                                                )}
                                                {isSelected && (
                                                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-700 rounded-full">
                                                        Selected
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-600">{addr.phone}</p>
                                            <p className="text-xs text-gray-700">
                                                {addr.addressLine1}
                                                {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                                            </p>
                                            <p className="text-xs text-gray-600">
                                                {addr.city}, {addr.state} - {addr.pincode}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {!addr.isDefault && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSetDefault(addr.addressID);
                                                    }}
                                                    className="text-xs text-blue-600 hover:underline"
                                                >
                                                    Set Default
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteAddress(addr.addressID);
                                                }}
                                                className="text-xs text-red-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Payment Method */}
                <fieldset className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-3">
                    <legend className="text-lg font-bold text-gray-900 px-1">Payment Method</legend>
                    <label
                        className={`flex items-start gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors ${
                            paymentMode === 'COD'
                                ? 'border-blue-600 bg-blue-50/50'
                                : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                        <input
                            type="radio"
                            name="paymentMode"
                            value="COD"
                            checked={paymentMode === 'COD'}
                            onChange={(e) => setPaymentMode(e.target.value)}
                            className="mt-1 h-4 w-4 text-blue-600"
                        />
                        <div>
                            <div className="text-sm font-semibold text-gray-900">
                                Advance Payment (COD / Standard Flow)
                            </div>
                            <p className="text-xs text-gray-500">
                                Payment recorded during order approval (same as storefront checkout).
                            </p>
                        </div>
                    </label>

                    <label
                        className={`flex items-start gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors ${
                            paymentMode === 'PREPAID'
                                ? 'border-blue-600 bg-blue-50/50'
                                : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                        <input
                            type="radio"
                            name="paymentMode"
                            value="PREPAID"
                            checked={paymentMode === 'PREPAID'}
                            onChange={(e) => setPaymentMode(e.target.value)}
                            className="mt-1 h-4 w-4 text-blue-600"
                        />
                        <div>
                            <div className="text-sm font-semibold text-gray-900">Prepaid</div>
                            <p className="text-xs text-gray-500">
                                Mark order payment mode as Prepaid.
                            </p>
                        </div>
                    </label>
                </fieldset>

                {/* Order Comments & Theme */}
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="order-theme" className="block text-sm font-semibold text-gray-800 mb-1">
                                Theme Category (Optional)
                            </label>
                            <input
                                id="order-theme"
                                type="text"
                                maxLength={100}
                                value={themeCategory}
                                onChange={(e) => setThemeCategory(e.target.value)}
                                placeholder="e.g., Birthday, Wedding, Corporate"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label htmlFor="order-coupon" className="block text-sm font-semibold text-gray-800 mb-1">
                                Coupon Code (Optional)
                            </label>
                            <input
                                id="order-coupon"
                                type="text"
                                maxLength={50}
                                value={couponCode}
                                onChange={(e) => setCouponCode(e.target.value)}
                                placeholder="Optional coupon code"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="order-comments" className="block text-sm font-semibold text-gray-800 mb-1">
                            Order Comments (Optional)
                        </label>
                        <textarea
                            id="order-comments"
                            rows={3}
                            maxLength={500}
                            value={customerComment}
                            onChange={(e) => setCustomerComment(e.target.value)}
                            placeholder="Add any special instructions or comments for this order..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <p className="text-xs text-gray-400 mt-1">{customerComment.length}/500 characters</p>
                    </div>
                </div>
            </div>

            {/* Right: Order Summary & Submit */}
            <aside className="lg:col-span-4 bg-white border border-gray-200 rounded-xl shadow-sm p-5 lg:sticky lg:top-6 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <h2 className="text-base font-bold text-gray-900">Order Summary</h2>
                    <button
                        type="button"
                        onClick={onBackToShop}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                        ← Edit Cart
                    </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                    {cart.map((item) => (
                        <div key={item.productID} className="flex justify-between gap-2 py-1 border-b border-gray-50">
                            <div className="min-w-0">
                                <p className="font-medium text-gray-800 truncate">{item.productName}</p>
                                <p className="text-gray-500">
                                    {item.units} × ₹{Number(item.productPrice || 0).toFixed(2)}
                                </p>
                            </div>
                            <span className="font-semibold text-gray-900 flex-shrink-0">
                                ₹{(Number(item.productPrice || 0) * Number(item.units || 0)).toFixed(2)}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="space-y-2 text-sm border-t border-gray-200 pt-3">
                    <div className="flex justify-between text-gray-600">
                        <span>Items ({cart.length})</span>
                        <span>Units: {totalUnits}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                        <span>Payment Mode</span>
                        <span className="font-medium text-gray-800">{paymentMode}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-gray-900 pt-1">
                        <span>Total</span>
                        <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                </div>

                {selectedAddress && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                        <p className="font-semibold">Delivering to: {selectedAddress.name}</p>
                        <p className="truncate">
                            {selectedAddress.addressLine1}, {selectedAddress.city} - {selectedAddress.pincode}
                        </p>
                    </div>
                )}

                {placeError && (
                    <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                        {placeError}
                    </div>
                )}

                <button
                    type="button"
                    disabled={placing || !cart.length}
                    onClick={handlePlaceOrder}
                    className="w-full py-3 px-4 rounded-lg bg-[#FFC107] hover:bg-[#e6ad00] text-gray-900 font-bold text-sm transition-colors shadow-sm disabled:opacity-60"
                >
                    {placing ? 'Placing Order...' : 'Place Order Now'}
                </button>
                <p className="text-[11px] text-gray-500 text-center">
                    After placement, you will be taken straight to the Order Details page to continue the standard order flow.
                </p>
            </aside>
        </div>
    );
}
