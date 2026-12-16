'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../../contexts/AuthContext';
import axiosInstance from '../../../../utils/axiosInstance';

export default function EditProduct() {
    const [formData, setFormData] = useState({
        productName: '',
        productPrice: '',
        sku: '',
        description: '',
        boxQty: '',
        minQty: '1',
        categoryID: '',
        categoryName: '',
        themeCategory: '',
        inventory: '0',
        status: 'active',
        isFeatured: false,
        seoName: '',
        slug: '',
        meta_title: '',
        meta_description: '',
        canonical_url: '',
        og_code: '',
        schema_markup: ''
    });
    const [featuredImage, setFeaturedImage] = useState(null);
    const [galleryImages, setGalleryImages] = useState([]);
    const [existingImages, setExistingImages] = useState({
        featured: '',
        gallery: []
    });
    const [imagesToRemove, setImagesToRemove] = useState([]);
    const [categories, setCategories] = useState([]);
    const [originalCategoryID, setOriginalCategoryID] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const params = useParams();
    const productID = params.productID;

    // Media validation limits
    const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
    const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100MB for MP4

    useEffect(() => {
        if (isAuthenticated && productID) {
            loadProduct();
            loadCategories();
        }
    }, [isAuthenticated, productID]);

    const loadProduct = async () => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/products/${productID}`);

            if (response.data.success) {
                const product = response.data.data;
                setFormData({
                    productName: product.productName || '',
                    productPrice: product.productPrice || '',
                    sku: product.sku || '',
                    description: product.description || '',
                    boxQty: product.boxQty || '',
                    minQty: product.minQty || '1',
                    categoryID: product.categoryID || '',
                    categoryName: product.categoryName || '',
                    themeCategory: product.themeCategory || '',
                    inventory: product.inventory || '0',
                    status: product.status || 'active',
                    isFeatured: product.isFeatured === 1 || product.isFeatured === true,
                    seoName: product.seoName || '',
                    slug: product.slug || '',
                    meta_title: product.meta_title || '',
                    meta_description: product.meta_description || '',
                    canonical_url: product.canonical_url || '',
                    og_code: product.og_code || '',
                    schema_markup: product.schema_markup || ''
                });

                // Store original category ID for count updates
                setOriginalCategoryID(product.categoryID || '');

                setExistingImages({
                    featured: product.featuredImages || '',
                    gallery: product.galleryImages || []
                });
            } else {
                setError(response.data.message || 'Failed to load product');
            }
        } catch (error) {
            setError('Failed to load product');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const response = await axiosInstance.get('/products/categories/list');
            if (response.data.success) {
                setCategories(response.data.data);
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
        setError('');
        setSuccess('');
    };

    const handleFeaturedImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFeaturedImage(file);
        }
    };

    const handleGalleryImagesChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        setError('');
        setSuccess('');

        const validNewFiles = [];
        for (const file of files) {
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type === 'video/mp4';

            if (!isImage && !isVideo) {
                setError('Only images and MP4 videos are allowed for gallery media.');
                continue;
            }

            if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
                setError('One or more images are larger than 5MB.');
                continue;
            }

            if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
                setError('One or more videos are larger than 100MB.');
                continue;
            }

            validNewFiles.push(file);
        }

        if (validNewFiles.length === 0) {
            // Clear the input so selecting the same file again will retrigger onChange
            e.target.value = '';
            return;
        }

        setGalleryImages(prev => {
            const existingCount = existingImages.gallery.length;
            const previousNewFiles = prev;

            const merged = [...previousNewFiles];
            const seen = new Set(previousNewFiles.map(f => `${f.name}-${f.size}-${f.lastModified}`));

            for (const file of validNewFiles) {
                const key = `${file.name}-${file.size}-${file.lastModified}`;
                if (!seen.has(key)) {
                    merged.push(file);
                    seen.add(key);
                }
            }

            const allowedTotal = 5;
            const allowedNew = Math.max(0, allowedTotal - existingCount);
            if (merged.length > allowedNew) {
                setError(`You can add ${allowedNew} more media item(s) (max ${allowedTotal} total).`);
                return merged.slice(0, allowedNew);
            }

            return merged;
        });

        // Clear the input so selecting the same file again will retrigger onChange
        e.target.value = '';
    };

    const removeExistingGalleryImage = (index) => {
        const imageToRemove = existingImages.gallery[index];
        setImagesToRemove(prev => [...prev, imageToRemove]);
        setExistingImages(prev => ({
            ...prev,
            gallery: prev.gallery.filter((_, i) => i !== index)
        }));
    };

    const removeNewGalleryImage = (index) => {
        setGalleryImages(prev => prev.filter((_, i) => i !== index));
    };

    // Bunny.net configuration
    const storageZone = 'cly-bunny';
    const storageRegion = 'storage.bunnycdn.com';
    const pullZoneUrl = 'https://cly-pull-bunny.b-cdn.net';
    const apiKey = '22cfd8b3-8021-40a3-b100a9d48bc0-7dc3-4654'; // ⚠️ Dev only

    // Generate random 5-digit alphanumeric string
    const generateRandomAlphanumeric = () => {
        const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let result = '';
        for (let i = 0; i < 5; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    };

    // Upload a single file to BunnyCDN
    const uploadToBunny = async (file) => {
        // Extract filename and extension
        const originalName = file.name;
        const lastDotIndex = originalName.lastIndexOf('.');
        const nameWithoutExt = lastDotIndex > 0 ? originalName.substring(0, lastDotIndex) : originalName;
        const extension = lastDotIndex > 0 ? originalName.substring(lastDotIndex) : '';

        // Generate random 5-digit alphanumeric and append to filename
        const randomSuffix = generateRandomAlphanumeric();
        const newFileName = `${nameWithoutExt}_${randomSuffix}${extension}`;

        const fileName = encodeURIComponent(newFileName);

        // Store videos under a dedicated /videos/ prefix, keep images at root
        const isVideo = file.type === 'video/mp4';
        const objectKey = isVideo ? `videos/${fileName}` : fileName;

        const uploadUrl = `https://${storageRegion}/${storageZone}/${objectKey}`;
        const publicUrl = `${pullZoneUrl}/${objectKey}`;

        const res = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
                AccessKey: apiKey,
                'Content-Type': file.type,
            },
            body: file,
        });

        if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
        return { imgUrl: publicUrl, imgAlt: newFileName };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            // Validate required fields
            if (!formData.productName || !formData.productPrice || !formData.sku) {
                setError('Product name, price, and SKU are required');
                return;
            }

            // Validate Schema Markup JSON-LD if provided
            let normalizedSchema = formData.schema_markup.trim();
            if (normalizedSchema) {
                const scriptMatch = normalizedSchema.match(/^<script[^>]*>([\s\S]*?)<\/script>$/i);
                const jsonCandidate = scriptMatch ? scriptMatch[1].trim() : normalizedSchema;
                try {
                    JSON.parse(jsonCandidate);
                    normalizedSchema = jsonCandidate;
                } catch (e) {
                    setError('Schema Markup must be valid JSON-LD (or wrapped in a single <script type="application/ld+json"> tag).');
                    return;
                }
            }

            // Handle image uploads
            let featuredImageUrl = existingImages.featured;
            let galleryImageUrls = [...existingImages.gallery]; // Keep existing images

            // Upload new featured image if selected
            if (featuredImage) {
                const featuredResult = await uploadToBunny(featuredImage);
                featuredImageUrl = featuredResult.imgUrl;
            }

            // Upload new gallery images if selected and add to existing ones
            if (galleryImages.length > 0) {
                const galleryPromises = galleryImages.map(file => uploadToBunny(file));
                const galleryResults = await Promise.all(galleryPromises);
                const newGalleryUrls = galleryResults.map(result => result.imgUrl);
                galleryImageUrls = [...galleryImageUrls, ...newGalleryUrls]; // Combine existing and new
            }

            // Prepare product data for API
            const productData = {
                productName: formData.productName,
                productPrice: formData.productPrice,
                sku: formData.sku,
                description: formData.description,
                boxQty: formData.boxQty,
                minQty: formData.minQty,
                categoryID: formData.categoryID,
                categoryName: formData.categoryName,
                themeCategory: formData.themeCategory || null,
                inventory: formData.inventory,
                status: formData.status,
                isFeatured: formData.isFeatured,
                seoName: formData.seoName,
                featuredImages: featuredImageUrl,
                galleryImages: galleryImageUrls,
                meta_title: formData.meta_title,
                meta_description: formData.meta_description,
                canonical_url: formData.canonical_url,
                og_code: formData.og_code,
                schema_markup: normalizedSchema
            };

            const response = await axiosInstance.put(`/products/${productID}`, productData);

            if (response.data.success) {
                setSuccess('Product updated successfully!');
                setTimeout(() => {
                    router.push(`/products/list`);
                }, 2000);
            } else {
                setError(response.data.message || 'Failed to update product');
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Failed to update product');
        } finally {
            setIsLoading(false);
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

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading product...</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <header className="bg-white shadow-sm border-b">
                <div className="px-6 py-4">
                    <h1 className="text-2xl font-bold text-gray-800">Edit Product</h1>
                </div>
            </header>

            <main className="p-6">
                <div className="bg-white rounded-lg shadow">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h2 className="text-lg font-medium text-gray-900">Product Information</h2>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        {/* Basic Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="productName" className="block text-sm font-medium text-slate-700 mb-2">
                                    Product Name *
                                </label>
                                <input
                                    type="text"
                                    id="productName"
                                    name="productName"
                                    value={formData.productName}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="Enter product name"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="seoName" className="block text-sm font-medium text-slate-700 mb-2">
                                    SEO Name
                                </label>
                                <input
                                    type="text"
                                    id="seoName"
                                    name="seoName"
                                    value={formData.seoName}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="Enter SEO name (optional)"
                                />
                            </div>

                            <div>
                                <label htmlFor="productPrice" className="block text-sm font-medium text-slate-700 mb-2">
                                    Price *
                                </label>
                                <input
                                    type="number"
                                    id="productPrice"
                                    name="productPrice"
                                    value={formData.productPrice}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="0.00"
                                    step="0.01"
                                    min="0"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="sku" className="block text-sm font-medium text-slate-700 mb-2">
                                    SKU
                                </label>
                                <input
                                    type="text"
                                    id="sku"
                                    name="sku"
                                    value={formData.sku}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="Enter SKU"
                                />
                            </div>

                            <div>
                                <label htmlFor="status" className="block text-sm font-medium text-slate-700 mb-2">
                                    Status
                                </label>
                                <select
                                    id="status"
                                    name="status"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>
                        </div>

                        {/* Featured Product */}
                        <div>
                            <label className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="isFeatured"
                                    name="isFeatured"
                                    checked={formData.isFeatured}
                                    onChange={handleInputChange}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <span className="text-sm font-medium text-slate-700">Featured Product</span>
                            </label>
                            <p className="text-xs text-gray-500 mt-1 ml-6">
                                Featured products will be displayed in the Featured Products section on the homepage
                            </p>
                        </div>

                        {/* Description */}
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-2">
                                Description
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={4}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                placeholder="Enter product description"
                            />
                        </div>

                        {/* Quantity Information */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                                <label htmlFor="boxQty" className="block text-sm font-medium text-slate-700 mb-2">
                                    Box Quantity
                                </label>
                                <input
                                    type="number"
                                    id="boxQty"
                                    name="boxQty"
                                    value={formData.boxQty}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="0"
                                    min="0"
                                />
                            </div>


                            <div>
                                <label htmlFor="minQty" className="block text-sm font-medium text-slate-700 mb-2">
                                    Minimum Quantity
                                </label>
                                <input
                                    type="number"
                                    id="minQty"
                                    name="minQty"
                                    value={formData.minQty}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="1"
                                    min="1"
                                />
                            </div>
                        </div>

                        {/* Category and Inventory */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="categoryID" className="block text-sm font-medium text-slate-700 mb-2">
                                    Category
                                </label>
                                <select
                                    id="categoryID"
                                    name="categoryID"
                                    value={formData.categoryID}
                                    onChange={(e) => {
                                        const selectedCategory = categories.find(cat => cat.categoryID === e.target.value);
                                        setFormData(prev => ({
                                            ...prev,
                                            categoryID: e.target.value,
                                            categoryName: selectedCategory ? selectedCategory.categoryName : ''
                                        }));
                                    }}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                >
                                    <option value="">Select a category</option>
                                    {categories.map(category => (
                                        <option key={category.categoryID} value={category.categoryID}>
                                            {category.categoryName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="inventory" className="block text-sm font-medium text-slate-700 mb-2">
                                    Inventory
                                </label>
                                <input
                                    type="number"
                                    id="inventory"
                                    name="inventory"
                                    value={formData.inventory}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="0"
                                    min="0"
                                />
                            </div>
                        </div>

                        {/* Theme Category */}
                        <div>
                            <label htmlFor="themeCategory" className="block text-sm font-medium text-slate-700 mb-2">
                                Theme Category (Optional)
                            </label>
                            <input
                                type="text"
                                id="themeCategory"
                                name="themeCategory"
                                value={formData.themeCategory}
                                onChange={handleInputChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                placeholder="e.g., Birthday, Wedding, Corporate, etc."
                                maxLength={100}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Specify a theme category for this product (optional)
                            </p>
                        </div>

                        {/* Image Upload */}
                        <div className="space-y-4">
                            {/* Featured Image */}
                            <div>
                                <label htmlFor="featuredImage" className="block text-sm font-medium text-slate-700 mb-2">
                                    Featured Image
                                </label>
                                {existingImages.featured && (
                                    <div className="mb-2">
                                        <p className="text-sm text-gray-600 mb-2">Current featured image:</p>
                                        <img
                                            src={existingImages.featured}
                                            alt="Current featured"
                                            className="h-20 w-20 object-cover rounded-md"
                                        />
                                    </div>
                                )}
                                <input
                                    type="file"
                                    id="featuredImage"
                                    accept="image/*"
                                    onChange={handleFeaturedImageChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                />
                                {featuredImage && (
                                    <p className="text-sm text-green-600 mt-1">New image selected: {featuredImage.name}</p>
                                )}
                            </div>

                            {/* Gallery Images */}
                            <div>
                                <label htmlFor="galleryImages" className="block text-sm font-medium text-slate-700 mb-2">
                                    Gallery Images
                                </label>

                                {/* Existing Gallery Images */}
                                {existingImages.gallery.length > 0 && (
                                    <div className="mb-4">
                                        <p className="text-sm text-gray-600 mb-2">Current gallery images:</p>
                                        <div className="grid grid-cols-4 gap-2">
                                            {existingImages.gallery.map((image, index) => (
                                                <div key={index} className="relative group">
                                                    <img
                                                        src={image}
                                                        alt={`Gallery ${index + 1}`}
                                                        className="h-20 w-20 object-cover rounded-md border"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeExistingGalleryImage(index)}
                                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* New Gallery Images */}
                                {galleryImages.length > 0 && (
                                    <div className="mb-4">
                                        <p className="text-sm text-green-600 mb-2">New images to add:</p>
                                        <div className="grid grid-cols-4 gap-2">
                                            {galleryImages.map((file, index) => (
                                                <div key={index} className="relative group">
                                                    <img
                                                        src={URL.createObjectURL(file)}
                                                        alt={file.name}
                                                        className="h-20 w-20 object-cover rounded-md border"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeNewGalleryImage(index)}
                                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Add More Images Button */}
                                <div>
                                    <input
                                        type="file"
                                        id="galleryImages"
                                        multiple
                                        accept="image/*,video/mp4"
                                        onChange={handleGalleryImagesChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Add more media (images or MP4 videos, max 5 total)
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Dedicated SEO Section */}
                        <div className="pt-6 border-t border-gray-200 space-y-5">
                            <div>
                                <h3 className="text-lg font-medium text-gray-900">SEO Settings</h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    These fields dynamically update the &lt;head&gt; metadata, canonical link, Open Graph tags, and JSON-LD schema on the product page.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="meta_title" className="block text-sm font-medium text-slate-700 mb-2">
                                        Meta Title
                                    </label>
                                    <input
                                        type="text"
                                        id="meta_title"
                                        name="meta_title"
                                        value={formData.meta_title}
                                        onChange={handleInputChange}
                                        maxLength={255}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                        placeholder={`${formData.productName || 'Product Name'} | Cursive Letters Ly`}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="canonical_url" className="block text-sm font-medium text-slate-700 mb-2">
                                        Canonical Tag / URL
                                    </label>
                                    <input
                                        type="text"
                                        id="canonical_url"
                                        name="canonical_url"
                                        value={formData.canonical_url}
                                        onChange={handleInputChange}
                                        maxLength={500}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                        placeholder={`https://cursiveletters.in/products/${formData.slug || productID}`}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Enter the canonical URL (or paste a &lt;link rel=&quot;canonical&quot; href=&quot;...&quot;&gt; tag).
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="meta_description" className="block text-sm font-medium text-slate-700 mb-2">
                                    Meta Description
                                </label>
                                <textarea
                                    id="meta_description"
                                    name="meta_description"
                                    value={formData.meta_description}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder="Enter SEO meta description for this product"
                                />
                            </div>

                            <div>
                                <label htmlFor="og_code" className="block text-sm font-medium text-slate-700 mb-2">
                                    Open-graph code
                                </label>
                                <textarea
                                    id="og_code"
                                    name="og_code"
                                    value={formData.og_code}
                                    onChange={handleInputChange}
                                    rows={5}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder={'<meta property="og:type" content="website" />\n<meta property="og:title" content="..." />\n<meta property="og:description" content="..." />\n<meta property="og:image" content="https://..." />'}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Paste Open Graph &lt;meta property=&quot;og:...&quot;&gt; tags or a JSON object with title, description, url, type, image, siteName. (Unsupported og:type values like &quot;product&quot; automatically fall back to &quot;website&quot; for Next.js compatibility.)
                                </p>
                            </div>

                            <div>
                                <label htmlFor="schema_markup" className="block text-sm font-medium text-slate-700 mb-2">
                                    Schema Markup (JSON-LD)
                                </label>
                                <textarea
                                    id="schema_markup"
                                    name="schema_markup"
                                    value={formData.schema_markup}
                                    onChange={handleInputChange}
                                    rows={7}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                                    placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "Product",\n  "name": "..."\n}'}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Enter valid JSON-LD (or paste a &lt;script type=&quot;application/ld+json&quot;&gt;...&lt;/script&gt; block). Leave blank to auto-generate Product schema.
                                </p>
                            </div>
                        </div>

                        {/* Error and Success Messages */}
                        {error && (
                            <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-md">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="text-green-600 text-sm text-center bg-green-50 p-3 rounded-md">
                                {success}
                            </div>
                        )}

                        {/* Submit Button */}
                        <div className="flex justify-between items-center mt-6">
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        const res = await axiosInstance.put(`/products/${productID}/regenerate-slug`);
                                        if (res.data.success) {
                                            setSuccess('Slug regenerated successfully: ' + res.data.slug);
                                        } else {
                                            setError('Failed to regenerate slug: ' + res.data.message);
                                        }
                                    } catch (err) {
                                        setError('Failed to regenerate slug');
                                    }
                                }}
                                className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 focus:ring-2 focus:ring-yellow-500 text-black focus:border-transparent transition-colors"
                            >
                                Regenerate Slug
                            </button>
                            <div className="flex space-x-4">
                                <button
                                    type="button"
                                    onClick={() => router.push('/products/list')}
                                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent disabled:bg-blue-400"
                                >
                                    {isLoading ? 'Updating Product...' : 'Update Product'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </main>
        </>
    );
}
