import { useState } from 'react';
import { BlogPost, GenderTarget } from '../types';
import { BLOG_POSTS } from '../data/blogData';
import { Clock, Calendar, ArrowRight, UserCheck, Sparkles, BookOpen } from 'lucide-react';
import BlogDetailModal from './BlogDetailModal';

interface BlogsViewProps {
  searchQuery?: string;
  onNavigateToProducts: (category?: string) => void;
}

export default function BlogsView({ searchQuery = '', onNavigateToProducts }: BlogsViewProps) {
  const [selectedGender, setSelectedGender] = useState<GenderTarget>('all');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  const filteredPosts = BLOG_POSTS.filter((post) => {
    const matchesGender = selectedGender === 'all' || post.targetGender === selectedGender || post.targetGender === 'unisex';
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q || (
      post.title.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q) ||
      post.category.toLowerCase().includes(q) ||
      (Array.isArray(post.content) ? post.content.some((p) => p.toLowerCase().includes(q)) : false)
    );
    return matchesGender && matchesSearch;
  });

  return (
    <div className="space-y-12 pb-16">
      {/* Journal Header Hero */}
      <section className="bg-gradient-to-b from-[#1F1917] via-[#2A221F] to-[#1F1917] text-white py-10 md:py-14 text-center relative overflow-hidden border-b border-amber-900/20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#A86454_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Beauty &amp; Grooming Journal
          </h1>
          <p className="text-stone-300 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Expert dermatologist guides, beard growth routines, glass skin secrets, and fragrance tips for both women and men.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Gender / Topic Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'all', label: 'All Articles' },
            { id: 'women', label: "Women's Beauty & Makeup" },
            { id: 'men', label: "Men's Grooming & Beard" },
            { id: 'unisex', label: 'Unisex Science & Fragrance' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedGender(tab.id as GenderTarget)}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-all ${
                selectedGender === tab.id
                  ? 'bg-[#1F1917] text-white shadow-sm'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Empty State when no articles match */}
        {filteredPosts.length === 0 && (
          <div className="text-center py-16 bg-white border border-stone-200 rounded-3xl p-8 space-y-3">
            <BookOpen className="w-12 h-12 text-stone-300 mx-auto" />
            <h3 className="text-base font-bold text-stone-800">No blog articles found</h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {searchQuery
                ? `No articles match "${searchQuery}". Try searching with a different keyword or topic.`
                : 'No articles available for the selected topic filter.'}
            </p>
          </div>
        )}

        {/* Featured Post Highlight (First Article) */}
        {filteredPosts.length > 0 && (
          <div
            onClick={() => setActivePost(filteredPosts[0])}
            className="group bg-[#FAF4F0] rounded-3xl overflow-hidden border border-[#E8DCD5] shadow-md hover:shadow-xl transition-all cursor-pointer grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-7 aspect-16/9 lg:aspect-auto overflow-hidden">
              <img
                src={filteredPosts[0].image}
                alt={filteredPosts[0].title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <span className="px-3 py-1 bg-[#A86454] text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                    {filteredPosts[0].category}
                  </span>
                  <span className="text-xs text-stone-500 font-medium">{filteredPosts[0].readTime}</span>
                </div>

                <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 group-hover:text-[#A86454] transition-colors leading-snug">
                  {filteredPosts[0].title}
                </h2>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-3">
                  {filteredPosts[0].excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <img
                    src={filteredPosts[0].author.avatar}
                    alt={filteredPosts[0].author.name}
                    className="w-8 h-8 rounded-full object-cover border border-stone-300"
                  />
                  <span className="text-xs font-bold text-stone-800">{filteredPosts[0].author.name}</span>
                </div>

                <div className="flex items-center text-xs font-bold text-[#A86454] group-hover:translate-x-1 transition-transform">
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Grid of Remaining Articles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.slice(1).map((post) => (
            <article
              key={post.id}
              onClick={() => setActivePost(post)}
              className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="aspect-16/10 overflow-hidden relative">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-stone-900/80 backdrop-blur-md text-amber-200 rounded-md text-[10px] font-bold uppercase tracking-wider">
                    {post.category}
                  </span>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>{post.date}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{post.readTime}</span>
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-bold text-stone-900 group-hover:text-[#A86454] transition-colors leading-snug line-clamp-2">
                    {post.title}
                  </h3>

                  <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">{post.excerpt}</p>
                </div>
              </div>

              <div className="p-5 pt-0 flex items-center justify-between border-t border-stone-100 mt-2">
                <span className="text-[11px] font-semibold text-stone-500">{post.author.name}</span>
                <span className="text-xs font-bold text-[#A86454] flex items-center group-hover:translate-x-1 transition-transform">
                  Read <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Full Modal Reader */}
      <BlogDetailModal
        post={activePost}
        onClose={() => setActivePost(null)}
        onNavigateToProducts={onNavigateToProducts}
      />
    </div>
  );
}
