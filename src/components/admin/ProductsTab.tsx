import { useState, FormEvent, ChangeEvent } from 'react';
import { Product, Category, ProductVariant, GenderTarget } from '../../types';
import { Plus, Search, Trash2, Edit, X, Tags, Upload, Loader2 } from 'lucide-react';

interface ProductsTabProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => void;
}

type ProductFormState = {
  id?: string;
  title: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  stockQuantity: string;
  lowStockThreshold: string;
  sku: string;
  description: string;
  image: string;
  targetGender: GenderTarget | '';
  shadeOrVariantType: string;
  isBestSeller: boolean;
  isFeatured: boolean;
  seoTitle: string;
  seoDescription: string;
  variants: ProductVariant[];
};

const emptyForm: ProductFormState = {
  title: '',
  categoryId: '',
  price: '',
  compareAtPrice: '',
  costPrice: '',
  stockQuantity: '20',
  lowStockThreshold: '5',
  sku: '',
  description: '',
  image: '',
  targetGender: '',
  shadeOrVariantType: '',
  isBestSeller: false,
  isFeatured: false,
  seoTitle: '',
  seoDescription: '',
  variants: [],
};

export default function ProductsTab({ products, categories, onRefresh }: ProductsTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const filteredProducts = products.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openCreateModal = () => {
    setForm({ ...emptyForm, categoryId: categories[0]?.id || '' });
    setShowProductModal(true);
  };

  const openEditModal = (p: Product) => {
    setForm({
      id: p.id,
      title: p.title,
      categoryId: p.categoryId,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      costPrice: p.costPrice ? String(p.costPrice) : '',
      stockQuantity: String(p.stockQuantity),
      lowStockThreshold: String(p.lowStockThreshold),
      sku: p.sku,
      description: p.description,
      image: p.image,
      targetGender: p.targetGender || '',
      shadeOrVariantType: p.shadeOrVariantType || '',
      isBestSeller: !!p.isBestSeller,
      isFeatured: !!p.isFeatured,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      variants: p.variants || [],
    });
    setShowProductModal(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm((f) => ({ ...f, image: data.url }));
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === form.categoryId);
    const payload = {
      title: form.title,
      categoryId: form.categoryId,
      categoryName: cat?.name,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      costPrice: form.costPrice ? Number(form.costPrice) : undefined,
      stockQuantity: Number(form.stockQuantity),
      lowStockThreshold: Number(form.lowStockThreshold),
      sku: form.sku || undefined,
      description: form.description,
      image: form.image || undefined,
      targetGender: form.targetGender || undefined,
      shadeOrVariantType: form.shadeOrVariantType || undefined,
      isBestSeller: form.isBestSeller,
      isFeatured: form.isFeatured,
      seoTitle: form.seoTitle || undefined,
      seoDescription: form.seoDescription || undefined,
      variants: form.variants.length > 0 ? form.variants : undefined,
    };

    const url = form.id ? `/api/products/${form.id}` : '/api/products';
    const method = form.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowProductModal(false);
      onRefresh();
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Remove product "${p.title}"?`)) return;
    await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
    onRefresh();
  };

  const handleUpdateStock = async (productId: string, newStockVal: number) => {
    await fetch(`/api/products/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockQuantity: newStockVal }),
    });
    onRefresh();
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newCategoryName.trim() }),
    });
    setNewCategoryName('');
    onRefresh();
  };

  const handleRenameCategory = async (id: string, name: string) => {
    await fetch(`/api/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    onRefresh();
  };

  const handleDeleteCategory = async (c: Category) => {
    setCategoryError(null);
    if (!confirm(`Delete category "${c.name}"?`)) return;
    const res = await fetch(`/api/categories/${c.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json();
      setCategoryError(data.error || 'Failed to delete category');
      return;
    }
    onRefresh();
  };

  const addVariant = () => {
    setForm((f) => ({ ...f, variants: [...f.variants, { id: `v-${Date.now()}`, name: '', hexColor: '', stock: 0 }] }));
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setForm((f) => ({ ...f, variants: f.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)) }));
  };

  const removeVariant = (idx: number) => {
    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by title, SKU, or category..."
            className="w-full bg-stone-900 border border-stone-800 rounded-xl py-2 pl-10 pr-4 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCategoryModal(true)}
            className="bg-stone-800 hover:bg-stone-700 text-stone-200 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Tags className="w-4 h-4" />
            <span>Categories</span>
          </button>
          <button
            onClick={openCreateModal}
            className="bg-amber-500 hover:bg-amber-400 text-stone-950 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-300">
            <thead className="bg-stone-950 text-stone-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-3 px-4">Item &amp; Image</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-stone-800/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.title} className="w-10 h-10 rounded-lg object-cover border border-stone-700" referrerPolicy="no-referrer" />
                      <div>
                        <p className="font-semibold text-white font-serif">{p.title}</p>
                        <p className="text-[10px] text-stone-500">{p.variants?.length || 0} variants{p.isBestSeller ? ' · Best Seller' : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-amber-300 font-semibold">{p.sku}</td>
                  <td className="py-3 px-4">
                    <span className="bg-stone-800 text-stone-300 px-2.5 py-1 rounded-md text-[10px] font-semibold">{p.categoryName}</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-white">
                    Rs. {p.price.toLocaleString()}
                    {p.compareAtPrice && p.compareAtPrice > p.price && (
                      <span className="ml-1.5 text-[10px] text-stone-500 line-through font-normal">Rs. {p.compareAtPrice.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={p.stockQuantity}
                        onChange={(e) => handleUpdateStock(p.id, Number(e.target.value))}
                        className="w-16 bg-stone-950 border border-stone-700 text-center rounded-lg py-1 font-bold text-amber-400 focus:outline-none focus:border-amber-400 text-xs"
                      />
                      {p.stockQuantity <= p.lowStockThreshold && (
                        <span className="text-[10px] text-rose-400 font-bold bg-rose-950/60 px-2 py-0.5 rounded">Low</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEditModal(p)} className="p-1.5 text-stone-500 hover:text-amber-400 transition-colors" title="Edit product">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteProduct(p)} className="p-1.5 text-stone-500 hover:text-rose-400 transition-colors" title="Delete product">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create / Edit Product */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">{form.id ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setShowProductModal(false)} className="text-stone-500 hover:text-white"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Product Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-white" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Category *</label>
                  <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">SKU</label>
                  <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Auto-generated if blank"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-amber-300 font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Price (Rs.) *</label>
                  <input required type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-white font-bold" />
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">Compare-At Price</label>
                  <input type="number" value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-300" />
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">Cost Price</label>
                  <input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-300" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Stock</label>
                  <input type="number" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-amber-400 font-bold" />
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">Low Stock Threshold</label>
                  <input type="number" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-300" />
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">Target Gender</label>
                  <select value={form.targetGender} onChange={(e) => setForm({ ...form, targetGender: e.target.value as GenderTarget })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200">
                    <option value="">—</option>
                    <option value="women">Women</option>
                    <option value="men">Men</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200" />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Product Image</label>
                <div className="flex items-center gap-3">
                  {form.image ? (
                    <img src={form.image} alt="Product preview" className="w-14 h-14 rounded-lg object-cover border border-stone-700 shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-stone-950 border border-stone-800 shrink-0" />
                  )}
                  <label className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold cursor-pointer transition-colors ${
                    uploadingImage ? 'bg-stone-800 text-stone-500 cursor-wait' : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                  }`}>
                    {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{uploadingImage ? 'Uploading...' : form.image ? 'Replace Image' : 'Upload Image'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" disabled={uploadingImage} onChange={handleImageUpload} />
                  </label>
                </div>
                {uploadError && <p className="text-rose-400 mt-1.5">{uploadError}</p>}
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="flex items-center gap-2 text-stone-300">
                  <input type="checkbox" checked={form.isBestSeller} onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })} />
                  Best Seller
                </label>
                <label className="flex items-center gap-2 text-stone-300">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
                  Featured
                </label>
              </div>

              {/* Variants Editor */}
              <div className="border-t border-stone-800 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-stone-400">Variants ({form.shadeOrVariantType || 'e.g. Shade / Size'})</label>
                  <button type="button" onClick={addVariant} className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold">
                    <Plus className="w-3.5 h-3.5" /> Add Variant
                  </button>
                </div>
                <input value={form.shadeOrVariantType} onChange={(e) => setForm({ ...form, shadeOrVariantType: e.target.value })}
                  placeholder="Variant type label (e.g. Shade, Size)"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-300" />
                {form.variants.map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                    <input value={v.name} onChange={(e) => updateVariant(idx, { name: e.target.value })} placeholder="Name"
                      className="col-span-5 bg-stone-950 border border-stone-800 rounded-lg px-2.5 py-1.5 text-stone-200" />
                    <input value={v.hexColor || ''} onChange={(e) => updateVariant(idx, { hexColor: e.target.value })} placeholder="#hex"
                      className="col-span-3 bg-stone-950 border border-stone-800 rounded-lg px-2.5 py-1.5 text-stone-200 font-mono" />
                    <input type="number" value={v.stock} onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })} placeholder="Stock"
                      className="col-span-3 bg-stone-950 border border-stone-800 rounded-lg px-2.5 py-1.5 text-amber-400" />
                    <button type="button" onClick={() => removeVariant(idx)} className="col-span-1 text-stone-500 hover:text-rose-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* SEO Fields */}
              <div className="border-t border-stone-800 pt-3 space-y-2">
                <label className="block text-stone-400">SEO Title</label>
                <input value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200" />
                <label className="block text-stone-400">SEO Description</label>
                <textarea rows={2} value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200" />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 text-stone-400 hover:text-white">Cancel</button>
                <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl">
                  {form.id ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manage Categories */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">Manage Categories</h3>
              <button onClick={() => setShowCategoryModal(false)} className="text-stone-500 hover:text-white"><X className="w-4 h-4" /></button>
            </div>

            {categoryError && (
              <div className="bg-rose-950/60 border border-rose-800 text-rose-300 text-xs p-2.5 rounded-lg">{categoryError}</div>
            )}

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center gap-2 bg-stone-950 border border-stone-800 rounded-xl px-3 py-2">
                  <input
                    defaultValue={c.name}
                    onBlur={(e) => e.target.value !== c.name && handleRenameCategory(c.id, e.target.value)}
                    className="flex-1 bg-transparent text-stone-200 text-xs focus:outline-none"
                  />
                  <span className="text-[10px] text-stone-500">{c.itemCount} items</span>
                  <button onClick={() => handleDeleteCategory(c)} className="text-stone-500 hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="flex gap-2 pt-2 border-t border-stone-800">
              <input value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="New category name"
                className="flex-1 bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-200" />
              <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-4 py-2 rounded-xl text-xs">Add</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
