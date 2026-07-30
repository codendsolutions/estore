import { useState, useEffect, FormEvent } from 'react';
import { BlogPost, Product, GenderTarget } from '../../types';
import { Plus, Trash2, Edit, X } from 'lucide-react';

interface BlogTabProps {
  products: Product[];
}

type BlogFormState = {
  id?: string;
  title: string;
  slug: string;
  category: string;
  targetGender: GenderTarget;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  date: string;
  readTime: string;
  image: string;
  excerpt: string;
  content: string[];
  tags: string;
  relatedProductSku: string;
};

const emptyForm: BlogFormState = {
  title: '',
  slug: '',
  category: '',
  targetGender: 'unisex',
  authorName: '',
  authorRole: '',
  authorAvatar: '',
  date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  readTime: '5 min read',
  image: '',
  excerpt: '',
  content: [''],
  tags: '',
  relatedProductSku: '',
};

export default function BlogTab({ products }: BlogTabProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<BlogFormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/blog');
      if (res.ok) setPosts(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const openCreateModal = () => {
    setForm(emptyForm);
    setSlugTouched(false);
    setShowModal(true);
  };

  const openEditModal = (p: BlogPost) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category,
      targetGender: p.targetGender,
      authorName: p.author.name,
      authorRole: p.author.role,
      authorAvatar: p.author.avatar,
      date: p.date,
      readTime: p.readTime,
      image: p.image,
      excerpt: p.excerpt,
      content: p.content.length > 0 ? p.content : [''],
      tags: p.tags.join(', '),
      relatedProductSku: p.relatedProductSku || '',
    });
    setSlugTouched(true);
    setShowModal(true);
  };

  const handleTitleChange = (title: string) => {
    setForm((f) => ({
      ...f,
      title,
      slug: slugTouched ? f.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      slug: form.slug,
      category: form.category,
      targetGender: form.targetGender,
      author: { name: form.authorName, role: form.authorRole, avatar: form.authorAvatar },
      date: form.date,
      readTime: form.readTime,
      image: form.image,
      excerpt: form.excerpt,
      content: form.content.filter((c) => c.trim().length > 0),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      relatedProductSku: form.relatedProductSku || undefined,
    };

    const url = form.id ? `/api/blog/${form.id}` : '/api/blog';
    const method = form.id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowModal(false);
      fetchPosts();
    }
  };

  const handleDelete = async (p: BlogPost) => {
    if (!confirm(`Delete blog post "${p.title}"?`)) return;
    await fetch(`/api/blog/${p.id}`, { method: 'DELETE' });
    fetchPosts();
  };

  const updateParagraph = (idx: number, value: string) => {
    setForm((f) => ({ ...f, content: f.content.map((c, i) => (i === idx ? value : c)) }));
  };

  const addParagraph = () => setForm((f) => ({ ...f, content: [...f.content, ''] }));
  const removeParagraph = (idx: number) => setForm((f) => ({ ...f, content: f.content.filter((_, i) => i !== idx) }));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-stone-200 uppercase tracking-wider">Blog Posts ({posts.length})</h3>
        <button
          onClick={openCreateModal}
          className="bg-amber-500 hover:bg-amber-400 text-stone-950 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Post</span>
        </button>
      </div>

      {loading ? (
        <p className="text-stone-500 text-xs">Loading posts...</p>
      ) : (
        <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-300">
              <thead className="bg-stone-950 text-stone-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Audience</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800">
                {posts.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-800/50 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-white font-serif">{p.title}</p>
                      <p className="text-[10px] text-stone-500">/{p.slug}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-stone-800 text-stone-300 px-2.5 py-1 rounded-md text-[10px] font-semibold">{p.category}</span>
                    </td>
                    <td className="py-3 px-4 capitalize">{p.targetGender}</td>
                    <td className="py-3 px-4 text-stone-400">{p.date}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEditModal(p)} className="p-1.5 text-stone-500 hover:text-amber-400" title="Edit"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(p)} className="p-1.5 text-stone-500 hover:text-rose-400" title="Delete"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">{form.id ? 'Edit Blog Post' : 'New Blog Post'}</h3>
              <button onClick={() => setShowModal(false)} className="text-stone-500 hover:text-white"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Title *</label>
                <input required value={form.title} onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-white" />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Slug (URL) *</label>
                <input required value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }); }}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-amber-300 font-mono" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Category *</label>
                  <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Skincare Science"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
                </div>
                <div>
                  <label className="block text-stone-400 mb-1">Audience (Filter Chip)</label>
                  <select value={form.targetGender} onChange={(e) => setForm({ ...form, targetGender: e.target.value as GenderTarget })}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200">
                    <option value="women">Women</option>
                    <option value="men">Men</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <input value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} placeholder="Author name"
                  className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
                <input value={form.authorRole} onChange={(e) => setForm({ ...form, authorRole: e.target.value })} placeholder="Author role"
                  className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
                <input value={form.authorAvatar} onChange={(e) => setForm({ ...form, authorAvatar: e.target.value })} placeholder="Author avatar URL"
                  className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200 text-[11px]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} placeholder="Date (e.g. July 30, 2026)"
                  className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
                <input value={form.readTime} onChange={(e) => setForm({ ...form, readTime: e.target.value })} placeholder="Read time (e.g. 5 min read)"
                  className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Cover Image URL</label>
                <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-300 text-[11px]" />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Excerpt</label>
                <textarea rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200" />
              </div>

              <div className="border-t border-stone-800 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-stone-400">Article Paragraphs</label>
                  <button type="button" onClick={addParagraph} className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold">
                    <Plus className="w-3.5 h-3.5" /> Add Paragraph
                  </button>
                </div>
                {form.content.map((para, idx) => (
                  <div key={idx} className="flex gap-2">
                    <textarea rows={2} value={para} onChange={(e) => updateParagraph(idx, e.target.value)}
                      className="flex-1 bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
                    <button type="button" onClick={() => removeParagraph(idx)} className="text-stone-500 hover:text-rose-400"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Tags (comma-separated)</label>
                <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Skincare, Hydration, Niacinamide"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200" />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Related Product</label>
                <select value={form.relatedProductSku} onChange={(e) => setForm({ ...form, relatedProductSku: e.target.value })}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200">
                  <option value="">— None —</option>
                  {products.map((p) => <option key={p.id} value={p.sku}>{p.title} ({p.sku})</option>)}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-stone-400 hover:text-white">Cancel</button>
                <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl">
                  {form.id ? 'Save Changes' : 'Publish Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
