'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import axios from '../../utils/axiosInstance';

const PLACEHOLDER_IMG = 'https://picsum.photos/270/280';

const roundUpToMinQty = (qty, minQty) => {
    const min = Math.max(1, parseInt(minQty, 10) || 1);
    const parsed = parseInt(qty, 10);
    if (!parsed || parsed <= 0) return min;
    return Math.ceil(parsed / min) * min;
};

export default function AdminShopStep({
    selectedUser,
    cart,
    cartLoading,
    onRefreshCart,
    onProceedToCheckout,
}) {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [discountPct, setDiscountPct] = useState(12);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [totalProducts, setTotalProducts] = useState(0);

    // Filters
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryID, setCategoryID] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [inStockOnly, setInStockOnly] = useState(false);

    // Per-product quantity inputs & loading states
    const [qtyDrafts, setQtyDrafts] = useState({});
    const [addingIds, setAddingIds] = useState(new Set());
    const [updatingCartIds, setUpdatingCartIds] = useState(new Set());
    const [cartQtyDrafts, setCartQtyDrafts] = useState({});
    const [clearingCart, setClearingCart] = useState(false);

    const limit = 24;

    useEffect(() => {
        const loadMeta = async () => {
            try {
                const [catRes, discRes] = await Promise.allSettled([
                    axios.get('/products/categories/list'),
                    axios.get('/settings/global_discount'),
                ]);
                if (catRes.status === 'fulfilled' && catRes.value.data?.success) {
                    setCategories(catRes.value.data.data || []);
                }
                if (discRes.status === 'fulfilled') {
                    const val = parseFloat(discRes.value.data?.value);
                    if (!isNaN(val)) setDiscountPct(val);
                }
            } catch (err) {
                console.error('Error loading shop metadata:', err);
            }
        };
        loadMeta();
    }, []);

    const fetchProducts = useCallback(
        async (targetPage = 1, append = false) => {
            try {
                setLoadingProducts(true);
                const params = new URLSearchParams({
                    page: String(targetPage),
                    limit: String(limit),
                    status: 'active',
                    outOfStock: inStockOnly ? 'false' : 'true',
                });
                if (searchQuery) params.set('search', searchQuery);
                if (categoryID) params.set('categoryID', categoryID);
                if (minPrice) params.set('minPrice', minPrice);
                if (maxPrice) params.set('maxPrice', maxPrice);

                const { data } = await axios.get(`/products/list?${params.toString()}`);
                const items = data?.data?.products || [];
                const total = data?.data?.pagination?.total;

                setProducts((prev) => {
                    const next = append ? [...prev, ...items] : items;
                    if (typeof total === 'number') {
                        setTotalProducts(total);
                        setHasMore(next.length < total);
                    } else {
                        setHasMore(items.length === limit);
                    }
                    return next;
                });
                setPage(targetPage);
            } catch (error) {
                console.error('Error loading shop products:', error);
                toast.error('Failed to load products');
            } finally {
                setLoadingProducts(false);
            }
        },
        [searchQuery, categoryID, minPrice, maxPrice, inStockOnly]
    );

    useEffect(() => {
        fetchProducts(1, false);
    }, [fetchProducts]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setSearchQuery(searchInput.trim());
    };

    const handleClearFilters = () => {
        setSearchInput('');
        setSearchQuery('');
        setCategoryID('');
        setMinPrice('');
        setMaxPrice('');
        setInStockOnly(false);
    };

    const getProductQty = (product) => {
        const minQty = product.minQty || 1;
        const draft = qtyDrafts[product.productID];
        if (draft === undefined || draft === '') return minQty;
        return draft;
    };

    const handleAddToCart = async (product) => {
        if ((product.inventory || 0) <= 0) {
            toast.error('This product is currently out of stock.');
            return;
        }

        const minQty = product.minQty || 1;
        const rawQty = getProductQty(product);
        const finalQty = roundUpToMinQty(rawQty, minQty);

        if (parseInt(rawQty, 10) !== finalQty) {
            toast.info(`Quantity rounded up to ${finalQty} (Min order: ${minQty})`);
            setQtyDrafts((prev) => ({ ...prev, [product.productID]: finalQty }));
        }

        setAddingIds((prev) => new Set(prev).add(product.productID));
        try {
            const { data } = await axios.post(`/cart/admin/${selectedUser.uid}/add`, {
                productID: product.productID,
                productName: product.seoName || product.productName,
                featuredImage: product.featuredImages || PLACEHOLDER_IMG,
                boxQty: 0,
                units: finalQty,
                productPrice: Number(product.productPrice || 0),
            });

            if (data?.success) {
                toast.success(`Added ${finalQty} × ${product.seoName || product.productName} to cart`);
                await onRefreshCart(data.data?.items);
            } else {
                toast.error(data?.message || 'Failed to add to cart');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add to cart');
        } finally {
            setAddingIds((prev) => {
                const next = new Set(prev);
                next.delete(product.productID);
                return next;
            });
        }
    };

    const handleUpdateCartQty = async (item, newUnits) => {
        const minQty = item.minQty || 1;
        const finalQty = newUnits <= 0 ? 0 : roundUpToMinQty(newUnits, minQty);
        if (newUnits > 0 && parseInt(newUnits, 10) !== finalQty) {
            toast.info(`Quantity rounded up to ${finalQty} (Min: ${minQty})`);
        }

        setUpdatingCartIds((prev) => new Set(prev).add(item.productID));
        try {
            const { data } = await axios.put(
                `/cart/admin/${selectedUser.uid}/item/${item.productID}`,
                { units: finalQty }
            );
            if (data?.success) {
                toast.success(finalQty === 0 ? 'Item removed from cart' : 'Cart updated');
                setCartQtyDrafts((prev) => {
                    const next = { ...prev };
                    delete next[item.productID];
                    return next;
                });
                await onRefreshCart(data.data?.items);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update cart item');
        } finally {
            setUpdatingCartIds((prev) => {
                const next = new Set(prev);
                next.delete(item.productID);
                return next;
            });
        }
    };

    const handleRemoveCartItem = async (productID) => {
        setUpdatingCartIds((prev) => new Set(prev).add(productID));
        try {
            const { data } = await axios.delete(
                `/cart/admin/${selectedUser.uid}/item/${productID}`
            );
            if (data?.success) {
                toast.success('Item removed');
                await onRefreshCart(data.data?.items);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to remove item');
        } finally {
            setUpdatingCartIds((prev) => {
                const next = new Set(prev);
                next.delete(productID);
                return next;
            });
        }
    };

    const handleClearCart = async () => {
        if (!cart.length || !confirm(`Clear all items from ${selectedUser.name}'s cart?`)) return;
        try {
            setClearingCart(true);
            await axios.delete(`/cart/admin/${selectedUser.uid}/clear`);
            toast.success('Cart cleared');
            await onRefreshCart([]);
        } catch (error) {
            toast.error('Failed to clear cart');
        } finally {
            setClearingCart(false);
        }
    };

    const cartSubtotal = cart.reduce(
        (sum, item) => sum + Number(item.productPrice || 0) * Number(item.units || 0),
        0
    );
    const totalUnits = cart.reduce((sum, item) => sum + Number(item.units || 0), 0);

    const cartQtyByProductId = {};
    cart.forEach((item) => {
        cartQtyByProductId[item.productID] = item.units || 0;
    });

    return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left / Center: Shop Catalog */}
            <div className="xl:col-span-8 space-y-4">
                {/* Filter Bar */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-3">
                    <search>
                        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search products by name, SKU, or category..."
                                aria-label="Search products"
                                className="flex-1 px-3.5 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                className="px-4 py-2 bg-[#004aad] text-white text-sm font-semibold rounded-lg hover:bg-[#003882] transition-colors"
                            >
                                Search
                            </button>
                            {(searchQuery || categoryID || minPrice || maxPrice || inStockOnly) && (
                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                    className="px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
                                >
                                    Clear
                                </button>
                            )}
                        </form>
                    </search>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                        <div className="sm:col-span-2">
                            <label htmlFor="shop-category" className="block text-xs font-medium text-gray-600 mb-1">
                                Category
                            </label>
                            <select
                                id="shop-category"
                                value={categoryID}
                                onChange={(e) => setCategoryID(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">All Categories</option>
                                {categories.map((cat) => (
                                    <option key={cat.categoryID} value={cat.categoryID}>
                                        {cat.categoryName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="shop-min-price" className="block text-xs font-medium text-gray-600 mb-1">
                                Min Price (₹)
                            </label>
                            <input
                                id="shop-min-price"
                                type="number"
                                min="0"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label htmlFor="shop-max-price" className="block text-xs font-medium text-gray-600 mb-1">
                                Max Price (₹)
                            </label>
                            <input
                                id="shop-max-price"
                                type="number"
                                min="0"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                placeholder="Any"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-600">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={inStockOnly}
                                onChange={(e) => setInStockOnly(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span>Hide out-of-stock products</span>
                        </label>
                        <span>
                            Showing <span className="font-semibold text-gray-900">{products.length}</span>
                            {totalProducts ? ` of ${totalProducts}` : ''} active products
                        </span>
                    </div>
                </div>

                {/* Product Grid */}
                {loadingProducts && products.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-sm text-gray-500">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
                        Loading shop catalog...
                    </div>
                ) : products.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                        <p className="text-gray-700 font-medium mb-2">No products found</p>
                        <p className="text-xs text-gray-500 mb-4">Try clearing your search or price filters.</p>
                        <button
                            type="button"
                            onClick={handleClearFilters}
                            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {products.map((product) => {
                                const salePrice = Number(product.productPrice || 0);
                                const mrp =
                                    salePrice > 0 && discountPct > 0 && discountPct < 100
                                        ? salePrice / (1 - discountPct / 100)
                                        : 0;
                                const minQty = product.minQty || 1;
                                const isOutOfStock = (product.inventory || 0) <= 0;
                                const isAdding = addingIds.has(product.productID);
                                const inCartUnits = cartQtyByProductId[product.productID] || 0;
                                const displayName = product.seoName || product.productName;

                                return (
                                    <div
                                        key={product.productID}
                                        className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow flex flex-col overflow-hidden"
                                    >
                                        <div className="relative w-full aspect-square bg-gray-100">
                                            <img
                                                src={product.featuredImages || PLACEHOLDER_IMG}
                                                alt={displayName}
                                                loading="lazy"
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.src = PLACEHOLDER_IMG;
                                                }}
                                            />
                                            <div
                                                className={`absolute top-2 left-2 px-2 py-1 rounded text-[10px] font-bold shadow-sm ${
                                                    isOutOfStock
                                                        ? 'bg-gray-800 text-white'
                                                        : 'bg-[#ff4d4f] text-white'
                                                }`}
                                            >
                                                {isOutOfStock ? 'Out of Stock' : `${Math.round(discountPct)}% OFF`}
                                            </div>
                                            {inCartUnits > 0 && (
                                                <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm">
                                                    In Cart: {inCartUnits}
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-3.5 flex-1 flex flex-col">
                                            <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug mb-1">
                                                {displayName}
                                            </h3>
                                            <div className="text-[11px] text-gray-500 flex items-center justify-between gap-2 mb-2">
                                                <span className="truncate">SKU: {product.sku || '—'}</span>
                                                <span className="flex-shrink-0">Stock: {product.inventory || 0}</span>
                                            </div>

                                            <div className="mt-auto pt-1">
                                                <div className="flex items-baseline gap-2 mb-1">
                                                    <span className="text-lg font-bold text-[#EF233C]">
                                                        ₹{salePrice.toFixed(0)}
                                                    </span>
                                                    {discountPct > 0 && mrp > 0 && (
                                                        <span className="text-xs text-gray-400 line-through">
                                                            ₹{mrp.toFixed(0)}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-gray-500 mb-3">
                                                    Min. Order: {minQty} {minQty === 1 ? 'Pc' : 'Pcs'}
                                                    {product.boxQty ? ` • Box: ${product.boxQty}` : ''}
                                                </p>

                                                <div className="flex items-center gap-2">
                                                    <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                                                        <button
                                                            type="button"
                                                            aria-label="Decrease quantity"
                                                            onClick={() => {
                                                                const cur = parseInt(getProductQty(product), 10) || minQty;
                                                                const next = Math.max(minQty, cur - minQty);
                                                                setQtyDrafts((prev) => ({
                                                                    ...prev,
                                                                    [product.productID]: next,
                                                                }));
                                                            }}
                                                            className="px-2 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-100"
                                                        >
                                                            -
                                                        </button>
                                                        <input
                                                            type="number"
                                                            min={minQty}
                                                            step={minQty}
                                                            aria-label={`Quantity for ${displayName}`}
                                                            value={getProductQty(product)}
                                                            onChange={(e) =>
                                                                setQtyDrafts((prev) => ({
                                                                    ...prev,
                                                                    [product.productID]: e.target.value,
                                                                }))
                                                            }
                                                            className="w-14 text-center text-xs font-semibold text-gray-900 py-1.5 focus:outline-none"
                                                        />
                                                        <button
                                                            type="button"
                                                            aria-label="Increase quantity"
                                                            onClick={() => {
                                                                const cur = parseInt(getProductQty(product), 10) || minQty;
                                                                const next = cur + minQty;
                                                                setQtyDrafts((prev) => ({
                                                                    ...prev,
                                                                    [product.productID]: next,
                                                                }));
                                                            }}
                                                            className="px-2 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-100"
                                                        >
                                                            +
                                                        </button>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={isAdding || isOutOfStock}
                                                        onClick={() => handleAddToCart(product)}
                                                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                                                            isOutOfStock
                                                                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                                                : 'bg-[#004aad] text-white hover:bg-[#003882]'
                                                        } disabled:opacity-70`}
                                                    >
                                                        {isAdding
                                                            ? 'Adding...'
                                                            : isOutOfStock
                                                            ? 'Out of Stock'
                                                            : inCartUnits > 0
                                                            ? 'Add More'
                                                            : 'Add to Cart'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {hasMore && (
                            <div className="pt-4 flex justify-center">
                                <button
                                    type="button"
                                    disabled={loadingProducts}
                                    onClick={() => fetchProducts(page + 1, true)}
                                    className="px-6 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
                                >
                                    {loadingProducts ? 'Loading...' : 'Load More Products'}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Right: Live User Cart Panel */}
            <aside className="xl:col-span-4 bg-white rounded-xl shadow-sm border border-gray-200 p-4 xl:sticky xl:top-6 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div>
                        <h2 className="text-base font-bold text-gray-900">
                            Customer Cart ({cart.length})
                        </h2>
                        <p className="text-xs text-gray-500">
                            For <span className="font-medium text-gray-700">{selectedUser.name}</span>
                        </p>
                    </div>
                    {cart.length > 0 && (
                        <button
                            type="button"
                            disabled={clearingCart}
                            onClick={handleClearCart}
                            className="text-xs text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
                        >
                            {clearingCart ? 'Clearing...' : 'Clear Cart'}
                        </button>
                    )}
                </div>

                {cartLoading ? (
                    <div className="py-8 text-center text-sm text-gray-500">Loading cart...</div>
                ) : cart.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-gray-200 rounded-lg">
                        <p className="text-sm font-medium text-gray-600">Cart is empty</p>
                        <p className="text-xs text-gray-400 mt-1">
                            Add products from the shop on the left to continue.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                            {cart.map((item) => {
                                const minQty = item.minQty || 1;
                                const isUpdating = updatingCartIds.has(item.productID);
                                const draftVal = cartQtyDrafts[item.productID];
                                const lineTotal = Number(item.productPrice || 0) * Number(item.units || 0);

                                return (
                                    <div
                                        key={item.productID}
                                        className="border border-gray-200 rounded-lg p-3 relative bg-gray-50/40"
                                    >
                                        <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() => handleRemoveCartItem(item.productID)}
                                            aria-label={`Remove ${item.productName}`}
                                            className="absolute top-2 right-2 w-6 h-6 rounded-full border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-300 flex items-center justify-center text-xs bg-white"
                                        >
                                            ✕
                                        </button>

                                        <div className="flex gap-3 pr-6">
                                            <img
                                                src={item.featuredImage || PLACEHOLDER_IMG}
                                                alt={item.productName}
                                                className="w-14 h-14 rounded-md object-cover flex-shrink-0 border border-gray-200"
                                                onError={(e) => {
                                                    e.currentTarget.src = PLACEHOLDER_IMG;
                                                }}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-semibold text-gray-900 line-clamp-2">
                                                    {item.productName}
                                                </p>
                                                <div className="flex items-center justify-between mt-1">
                                                    <span className="text-xs text-gray-600">
                                                        ₹{Number(item.productPrice || 0).toFixed(2)} × {item.units}
                                                    </span>
                                                    <span className="text-xs font-bold text-gray-900">
                                                        ₹{lineTotal.toFixed(2)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-2">
                                                    <input
                                                        type="number"
                                                        min={minQty}
                                                        step={minQty}
                                                        disabled={isUpdating}
                                                        value={draftVal !== undefined ? draftVal : ''}
                                                        onChange={(e) =>
                                                            setCartQtyDrafts((prev) => ({
                                                                ...prev,
                                                                [item.productID]: e.target.value,
                                                            }))
                                                        }
                                                        placeholder={`Qty (${item.units})`}
                                                        className="w-24 px-2 py-1 text-xs border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                    />
                                                    <button
                                                        type="button"
                                                        disabled={isUpdating || !draftVal}
                                                        onClick={() => handleUpdateCartQty(item, draftVal)}
                                                        className="px-2.5 py-1 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                                    >
                                                        {isUpdating ? '...' : 'Update'}
                                                    </button>
                                                    <span className="text-[10px] text-gray-500">Min: {minQty}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="border-t border-gray-200 pt-3 space-y-2 text-sm">
                            <div className="flex justify-between text-gray-600">
                                <span>Items ({cart.length})</span>
                                <span>Total Units: {totalUnits}</span>
                            </div>
                            <div className="flex justify-between font-bold text-base text-gray-900">
                                <span>Subtotal</span>
                                <span>₹{cartSubtotal.toFixed(2)}</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onProceedToCheckout}
                            className="w-full py-3 px-4 rounded-lg bg-[#FFC107] hover:bg-[#e6ad00] text-gray-900 font-bold text-sm transition-colors shadow-sm"
                        >
                            Proceed to Address &amp; Place Order →
                        </button>
                    </>
                )}
            </aside>
        </div>
    );
}
