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
    const q = (searchQuery || '').trim().toLowerCase();
    const matchesSearch = !q || (
      (post.title || '').toLowerCase().includes(q) ||
      (post.excerpt || '').toLowerCase().includes(q) ||
      (post.category || '').toLowerCase().includes(q) ||
      (Array.isArray(post.content) ? post.content.some((p) => (p || '').toLowerCase().includes(q)) : false)
    );
    return matchesGender && matchesSearch;
  });

  return (
    <div className="space-y-12 pb-16">
      {/* Journal Header Hero */}
      <section className="bg-[#211261] interlock-bg text-white py-12 md:py-16 text-center relative overflow-hidden border-b border-[#150B3F]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <div className="inline-flex items-center space-x-2 font-label tracked uppercase text-[11px] text-[#78C21E] bg-[#78C21E]/10 border border-[#78C21E]/30 rounded-full px-4 py-1.5 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#78C21E]" />
            <span>Medzar Scientific Journal</span>
          </div>
          <h1 className="font-display font-light text-[#F8F6F2] text-3xl sm:text-5xl tracking-tight">
            Beauty &amp; Grooming <span className="font-semibold text-white">Journal</span>
          </h1>
          <p className="text-[#F8F6F2]/75 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Expert dermatologist guides, beard growth routines, glass skin secrets, and fragrance tips for both women and men.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Gender / Topic Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {[
            { id: 'all', label: 'All Articles' },
            { id: 'women', label: "Women's Beauty & Makeup" },
            { id: 'men', label: "Men's Grooming & Beard" },
            { id: 'unisex', label: 'Unisex Science & Fragrance' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedGender(tab.id as GenderTarget)}
              className={`px-5 py-2 rounded-full text-xs font-label font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                selectedGender === tab.id
                  ? 'bg-[#211261] text-[#78C21E] border-[#211261] shadow-sm'
                  : 'bg-white text-[#211261] border-[#E8DFD8] hover:border-[#78C21E] hover:text-[#5B9915]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Empty State when no articles match */}
        {filteredPosts.length === 0 && (
          <div className="text-center py-16 bg-white border border-[#E8DFD8] rounded-3xl swatch-shadow p-8 space-y-3">
            <BookOpen className="w-12 h-12 text-[#78C21E] mx-auto" />
            <h3 className="text-lg font-display text-[#211261] font-semibold">No blog articles found</h3>
            <p className="text-xs text-stone-600 max-w-sm mx-auto">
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
            className="group bg-white rounded-3xl overflow-hidden border border-[#E8DFD8] swatch-shadow hover:border-[#78C21E]/60 transition-all cursor-pointer grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-7 aspect-16/9 lg:aspect-auto overflow-hidden">
              <img
                src={filteredPosts[0].image}
                alt={filteredPosts[0].title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <span className="px-3 py-1 bg-[#78C21E] text-[#150B3F] rounded-full text-[10px] font-label font-bold uppercase tracking-wider">
                    {filteredPosts[0].category}
                  </span>
                  <span className="text-xs text-stone-500 font-medium">{filteredPosts[0].readTime}</span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#211261] group-hover:text-[#5B9915] transition-colors leading-snug">
                  {filteredPosts[0].title}
                </h2>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-3">
                  {filteredPosts[0].excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E8DFD8] flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <img
                    src={filteredPosts[0].author.avatar}
                    alt={filteredPosts[0].author.name}
                    className="w-8 h-8 rounded-full object-cover border border-[#E8DFD8]"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-xs font-bold text-[#211261]">{filteredPosts[0].author.name}</span>
                </div>

                <div className="flex items-center text-xs font-label font-bold text-[#5B9915] group-hover:translate-x-1 transition-transform">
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
              className="group bg-white rounded-2xl border border-[#E8DFD8] overflow-hidden swatch-shadow hover:border-[#78C21E]/60 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="aspect-16/10 overflow-hidden relative">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#211261]/85 backdrop-blur-md text-[#78C21E] rounded-md text-[10px] font-label font-bold uppercase tracking-wider border border-[#78C21E]/20">
                    {post.category}
                  </span>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 text-[#5B9915]" />
                      <span>{post.date}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-[#5B9915]" />
                      <span>{post.readTime}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#211261] group-hover:text-[#5B9915] transition-colors leading-snug line-clamp-2">
                    {post.title}
                  </h3>

                  <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">{post.excerpt}</p>
                </div>
              </div>

              <div className="p-5 pt-0 flex items-center justify-between border-t border-[#E8DFD8] mt-2">
                <span className="text-[11px] font-semibold text-stone-500">{post.author.name}</span>
                <span className="text-xs font-label font-bold text-[#5B9915] flex items-center group-hover:translate-x-1 transition-transform">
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
