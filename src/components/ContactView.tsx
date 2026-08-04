import { useState, FormEvent } from 'react';
import { Phone, Send, CheckCircle, MessageCircle } from 'lucide-react';

export default function ContactView() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Contact Header Hero */}
      <section className="bg-gradient-to-b from-[#1F1917] via-[#2A221F] to-[#1F1917] text-white py-10 md:py-14 text-center relative overflow-hidden border-b border-amber-900/20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#A86454_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Get In Touch
          </h1>
          <p className="text-stone-300 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Have questions about your order, cosmetic ingredients, or grooming advice? Send us a message or reach out directly to our team.
          </p>
        </div>
      </section>

      {/* Main Section: Contact Form */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FFFDF9] border border-stone-200 rounded-3xl p-6 sm:p-10 shadow-sm">
          {submitted ? (
            <div className="text-center py-12 space-y-4 animate-scale-in">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-300">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-stone-900">Message Received!</h3>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                Thank you for reaching out, <span className="font-bold text-stone-900">{formData.name}</span>. Our team will get back to you shortly.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setFormData({ name: '', phone: '', email: '', subject: '', message: '' });
                }}
                className="bg-[#1F1917] text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-emerald-700 transition-colors shadow-sm"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Heading & Integrated Quick Response Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200/80 gap-3">
                <div className="space-y-1">
                  <h3 className="font-serif text-2xl font-bold text-stone-900">Send an Inquiry</h3>
                  <p className="text-xs text-stone-500">Fill out your details below and our team will get back to you promptly.</p>
                </div>

                {/* Quick Response Badge & Icon-Only White Buttons */}
                <div className="flex items-center space-x-2 shrink-0">
                  <span className="px-3 py-1 bg-stone-800 text-white rounded-full text-xs font-bold uppercase tracking-wider">
                    Quick Response
                  </span>
                  <a
                    href="tel:+923001234567"
                    title="Call Us: +92 300 1234567"
                    className="w-9 h-9 bg-white text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border border-stone-200 rounded-full flex items-center justify-center shadow-xs transition-all hover:scale-105"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                  <a
                    href="https://wa.me/923001234567"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="WhatsApp Us: +92 300 1234567"
                    className="w-9 h-9 bg-white text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border border-stone-200 rounded-full flex items-center justify-center shadow-xs transition-all hover:scale-105"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g Nadeem Mughal"
                  className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                />
              </div>

              {/* Contact # & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Contact # *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="medzarpharma@gmail.com"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Subject *</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Enter message subject..."
                  className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                />
              </div>

              {/* Your Message */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Your message *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="How can we assist you today?"
                  className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl p-4 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
                />
              </div>

              {/* Submit Button in Green */}
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Inquiry</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

