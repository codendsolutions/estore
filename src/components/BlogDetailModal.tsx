import { BlogPost } from '../types';
import { X, Clock, Calendar, Tag, Share2, ArrowLeft, Sparkles } from 'lucide-react';

interface BlogDetailModalProps {
  post: BlogPost | null;
  onClose: () => void;
  onNavigateToProducts: (category?: string) => void;
}

export default function BlogDetailModal({ post, onClose, onNavigateToProducts }: BlogDetailModalProps) {
  if (!post) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-900/80 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="bg-[#FFFDF9] w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden border border-stone-200 my-8 relative flex flex-col max-h-[90vh]">
        {/* Sticky Header Bar */}
        <div className="sticky top-0 z-10 bg-[#FFFDF9]/95 backdrop-blur-md px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <button
            onClick={onClose}
            className="flex items-center space-x-2 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Journal</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-800 rounded-full hover:bg-stone-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Article Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Category & Tag */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-[#A86454] text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
              {post.category}
            </span>
            <span className="px-3 py-1 bg-stone-100 text-stone-700 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Target: {post.targetGender === 'men' ? "Men's Care" : post.targetGender === 'women' ? "Women's Beauty" : 'Unisex'}
            </span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2D2421] leading-tight">
            {post.title}
          </h1>

          {/* Author & Date metadata */}
          <div className="flex items-center justify-between pb-6 border-b border-stone-200 text-xs text-stone-500">
            <div className="flex items-center space-x-3">
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-10 h-10 rounded-full object-cover border border-stone-300"
              />
              <div>
                <h4 className="font-bold text-stone-900">{post.author.name}</h4>
                <p className="text-[11px] text-stone-500">{post.author.role}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-stone-400" />
                <span>{post.date}</span>
              </span>
              <span className="flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-stone-400" />
                <span>{post.readTime}</span>
              </span>
            </div>
          </div>

          {/* Main Cover Image */}
          <div className="rounded-2xl overflow-hidden shadow-lg border border-stone-200 aspect-16/9">
            <img src={post.image} alt={post.title} className="w-full h-full object-cover" />
          </div>

          {/* Article Paragraphs */}
          <div className="prose prose-stone max-w-none text-stone-800 text-sm sm:text-base leading-relaxed space-y-4">
            {(post.content ?? []).map((paragraph, index) => (
              <p key={index} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Related Tags */}
          <div className="pt-4 flex flex-wrap items-center gap-2 border-t border-stone-200">
            <Tag className="w-4 h-4 text-stone-400" />
            {(post.tags ?? []).map((tag, idx) => (
              <span key={idx} className="bg-stone-100 text-stone-600 text-xs px-2.5 py-1 rounded-md font-medium">
                #{tag}
              </span>
            ))}
          </div>

          {/* Product Callout Card */}
          <div className="bg-[#FAF4F0] p-6 rounded-2xl border border-[#E8DCD5] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start space-x-1 text-amber-600 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Recommended Formula</span>
              </div>
              <h4 className="font-serif font-bold text-stone-900 text-base">Explore Related Formulas in Store</h4>
              <p className="text-xs text-stone-600">Shop dermatologist-tested products featured in this journal.</p>
            </div>
            <button
              onClick={() => {
                onClose();
                onNavigateToProducts();
              }}
              className="bg-[#1F1917] hover:bg-[#3D3330] text-white px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 transition-all shadow-sm"
            >
              Shop Catalog Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
