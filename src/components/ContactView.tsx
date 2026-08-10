import { useState, FormEvent } from 'react';
import { Send, CheckCircle } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import RedPhoneIcon from './RedPhoneIcon';
import { useToast } from '../context/ToastContext';

export default function ContactView() {
  const { showToast } = useToast();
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
    showToast({
      type: 'success',
      title: 'Message Sent! ✉️',
      message: `Thank you ${formData.name || 'customer'}, your message has been sent successfully.`,
    });
  };


  return (
    <div className="space-y-12 pb-16">
      {/* Contact Header Hero */}
      <section className="bg-[#211261] interlock-bg text-white py-12 md:py-16 text-center relative overflow-hidden border-b border-[#150B3F]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <h1 className="font-display font-light text-[#F8F6F2] text-3xl sm:text-5xl tracking-tight">
            Get In <span className="font-semibold text-white">Touch</span>
          </h1>
          <p className="text-[#F8F6F2]/75 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Have questions about your order, cosmetic ingredients, or grooming advice? Send us a message or reach out directly to our team.
          </p>
        </div>
      </section>

      {/* Main Section: Contact Form */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#E8DFD8] rounded-3xl p-6 sm:p-10 swatch-shadow">
          {submitted ? (
            <div className="text-center py-12 space-y-4 animate-scale-in">
              <div className="w-16 h-16 bg-[#EAF6D8] text-[#5B9915] rounded-full flex items-center justify-center mx-auto border border-[#78C21E]/30">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#211261]">Message Received!</h3>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                Thank you for reaching out, <span className="font-bold text-[#211261]">{formData.name}</span>. Our team will get back to you shortly.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setFormData({ name: '', phone: '', email: '', subject: '', message: '' });
                }}
                className="bg-[#211261] text-[#78C21E] px-6 py-2.5 rounded-full text-xs font-label font-bold uppercase tracking-wider hover:bg-[#150B3F] transition-colors shadow-sm cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Heading & Integrated Quick Response Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8DFD8] gap-3">
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-bold text-[#211261]">Send an Inquiry</h3>
                  <p className="text-xs text-stone-500">Fill out your details below and our team will get back to you promptly.</p>
                </div>

                {/* Quick Response Badge & Icon-Only White Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 bg-[#EAF6D8] text-[#5B9915] border border-[#78C21E]/30 rounded-full text-[11px] font-label font-bold uppercase tracking-wider">
                    Quick Response
                  </span>
                  <a
                    href="tel:03160047363"
                    title="Call Us: 03160047363"
                    className="w-8 h-8 bg-white border border-[#E8DFD8] rounded-full flex items-center justify-center shadow-xs transition-all hover:scale-105 shrink-0"
                  >
                    <RedPhoneIcon className="w-4 h-4" />
                  </a>
                  <a
                    href="https://wa.me/923160047363"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="WhatsApp Us: 03160047363"
                    className="w-8 h-8 bg-[#25D366] text-white hover:bg-[#20ba5a] rounded-full flex items-center justify-center shadow-xs transition-all hover:scale-105 shrink-0"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-white" />
                  </a>
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-label font-bold uppercase tracking-wider text-[#211261]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g Nadeem Mughal"
                  className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
                />
              </div>

              {/* Contact # & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-label font-bold uppercase tracking-wider text-[#211261]">Contact # *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-label font-bold uppercase tracking-wider text-[#211261]">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="medzarpharma@gmail.com"
                    className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <label className="text-xs font-label font-bold uppercase tracking-wider text-[#211261]">Subject *</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Enter message subject..."
                  className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
                />
              </div>

              {/* Your Message */}
              <div className="space-y-1">
                <label className="text-xs font-label font-bold uppercase tracking-wider text-[#211261]">Your message *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="How can we assist you today?"
                  className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-xl p-4 text-xs text-stone-900 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] hover:text-white py-3.5 rounded-xl font-label font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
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

