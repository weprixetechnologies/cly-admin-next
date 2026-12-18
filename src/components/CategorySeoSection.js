'use client';

export function validateAndNormalizeCategorySchema(schemaMarkup) {
    const trimmed = (schemaMarkup || '').trim();
    if (!trimmed) {
        return { valid: true, value: '' };
    }
    const scriptMatch = trimmed.match(/^<script[^>]*>([\s\S]*?)<\/script>$/i);
    const jsonCandidate = scriptMatch ? scriptMatch[1].trim() : trimmed;
    try {
        JSON.parse(jsonCandidate);
        return { valid: true, value: jsonCandidate };
    } catch (e) {
        return {
            valid: false,
            error: 'Schema Markup must be valid JSON-LD (or wrapped in a single <script type="application/ld+json"> tag).'
        };
    }
}

export default function CategorySeoSection({ formData, onChange, categoryID = '' }) {
    const slugOrId = formData.slug || categoryID || 'category-slug';

    return (
        <div id="seo-settings" className="pt-6 border-t border-gray-200 space-y-5">
            <div>
                <h3 className="text-lg font-medium text-gray-900">SEO Settings</h3>
                <p className="text-xs text-gray-500 mt-1">
                    These fields dynamically update the &lt;head&gt; metadata, canonical link, Open Graph tags, and JSON-LD schema on the category page.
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
                        onChange={onChange}
                        maxLength={255}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                        placeholder={`${formData.categoryName || 'Category Name'} | Cursive Letters Ly`}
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
                        onChange={onChange}
                        maxLength={500}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                        placeholder={`https://cursiveletters.in/categories/${slugOrId}`}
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
                    onChange={onChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                    placeholder="Enter SEO meta description for this category"
                />
            </div>

            <div>
                <label htmlFor="og_code" className="block text-sm font-medium text-slate-700 mb-2">
                    Open Graph Code
                </label>
                <textarea
                    id="og_code"
                    name="og_code"
                    value={formData.og_code}
                    onChange={onChange}
                    rows={5}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                    placeholder={'<meta property="og:type" content="website" />\n<meta property="og:title" content="..." />\n<meta property="og:description" content="..." />\n<meta property="og:image" content="https://..." />'}
                />
                <p className="text-xs text-gray-500 mt-1">
                    Paste Open Graph &lt;meta property=&quot;og:...&quot;&gt; tags or a JSON object with title, description, url, type, image, siteName.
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
                    onChange={onChange}
                    rows={7}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs focus:ring-2 focus:ring-blue-500 text-black focus:border-transparent outline-none"
                    placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "CollectionPage",\n  "name": "..."\n}'}
                />
                <p className="text-xs text-gray-500 mt-1">
                    Enter valid JSON-LD (or paste a &lt;script type=&quot;application/ld+json&quot;&gt;...&lt;/script&gt; block). Leave blank to auto-generate CollectionPage schema.
                </p>
            </div>
        </div>
    );
}
