import { useState, FormEvent } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle, PackageCheck, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';

export default function ContactView() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    orderNumber: '',
    topic: 'order_inquiry',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const faqs = [
    {
      q: 'How do I track my order with my Software Order Number?',
      a: 'When you place an order on Velvet & Vow, our backend inventory software instantly assigns a unique order code (e.g. INV-2026-8942). Simply click "Track Order" in the top navigation bar or footer, paste your order number or email, and view real-time warehouse packing and courier status updates.',
    },
    {
      q: 'Are your cosmetics suitable for both sensitive male and female skin?',
      a: 'Yes! All formulas are 100% dermatologist tested, non-comedogenic, and paraben-free. We formulate specific products tailored for men (such as our Charcoal oil-control face wash and Rosemary beard oil) as well as soothing serums and velvet cosmetics for women.',
    },
    {
      q: 'What are your delivery times across Pakistan and international shipping?',
      a: 'Standard courier delivery (via TCS / Leopards) takes 2 to 4 business days nationwide. Free express shipping applies on all orders above Rs. 3,500.',
    },
    {
      q: 'Can external inventory software or ERP tools sync with this catalog?',
      a: 'Yes, our store features a live REST API endpoint (/api/inventory/sync). External POS or inventory software can push real-time stock deductions and price updates directly into our database.',
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Contact Header Hero */}
      <section className="bg-[#1F1917] text-white py-14 md:py-20 text-center relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <span className="inline-block px-3.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold uppercase tracking-widest">
            24/7 Dedicated Assistance
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-white">Get In Touch With Our Concierge</h1>
          <p className="text-stone-300 text-xs sm:text-sm max-w-lg mx-auto leading-relaxed">
            Have a question about your order, cosmetic ingredients, or men's grooming advice? Our team is standing by to help.
          </p>
        </div>
      </section>

      {/* Main Grid: Contact Form & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Contact Form */}
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-stone-200 rounded-3xl p-6 sm:p-10 shadow-md">
          {submitted ? (
            <div className="text-center py-12 space-y-4 animate-scale-in">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-300">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-stone-900">Message Received!</h3>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
                Thank you for reaching out, <span className="font-bold text-stone-900">{formData.name}</span>. A cosmetic consultant will respond to <span className="font-mono text-stone-800">{formData.email}</span> within 2 hours.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setFormData({ name: '', email: '', phone: '', orderNumber: '', topic: 'order_inquiry', message: '' });
                }}
                className="bg-[#1F1917] text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-stone-800 transition-colors"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <h3 className="font-serif text-2xl font-bold text-stone-900">Send an Inquiry</h3>
                <p className="text-xs text-stone-500">Fill out your details below and our team will get back to you swiftly.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. name@example.com"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Software Order No. (Optional)</label>
                  <input
                    type="text"
                    value={formData.orderNumber}
                    onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                    placeholder="e.g. INV-2026-8942"
                    className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Inquiry Topic</label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                >
                  <option value="order_inquiry">Order Status &amp; Courier Tracking</option>
                  <option value="skincare_advice">Skincare &amp; Men's Grooming Advice</option>
                  <option value="shade_match">Complexion Shade Matching</option>
                  <option value="wholesale">Wholesale &amp; Inventory Software ERP API Integration</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Your Message *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="How can we assist you today?"
                  className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl p-4 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#A86454] hover:bg-[#8F5244] text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Inquiry</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Contact Information & Flagships */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#FAF4F0] border border-[#E8DCD5] rounded-3xl p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-bold text-stone-900">Direct Contact Details</h3>

            <div className="space-y-4 text-xs text-stone-700">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-stone-200 text-[#A86454] rounded-lg shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-bold text-stone-900">Email Customer Support</h5>
                  <p className="font-mono text-stone-600 mt-0.5">support@velvetandvow.com</p>
                  <p className="text-[11px] text-stone-400">Response within 2 hours guaranteed</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="p-2 bg-stone-200 text-[#A86454] rounded-lg shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-bold text-stone-900">Phone &amp; WhatsApp Live Line</h5>
                  <p className="font-mono text-stone-600 mt-0.5">+92 300 1234567 / +92 51 9876543</p>
                  <p className="text-[11px] text-stone-400">Mon - Sat: 9:00 AM - 9:00 PM PST</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="p-2 bg-stone-200 text-[#A86454] rounded-lg shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-bold text-stone-900">Flagship Boutique &amp; Office</h5>
                  <p className="text-stone-600 mt-0.5">Plot 14, Sector F-7 Markaz, Islamabad</p>
                  <p className="text-stone-600">Gulberg Galleria, Main Boulevard, Lahore</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#1F1917] text-white rounded-3xl p-6 sm:p-8 space-y-3 border border-stone-800">
            <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
              <PackageCheck className="w-4 h-4" />
              <span>Have an Order Number?</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              If you already have a software order code (e.g. INV-2026-8942), you don't need to wait for email response. Use our instant live order tracker to check live courier and warehouse status.
            </p>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#A86454]">Instant Answers</span>
          <h2 className="font-serif text-3xl font-extrabold text-[#2D2421]">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-white border border-stone-200 rounded-2xl overflow-hidden transition-all shadow-xs"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full text-left p-4 sm:p-5 font-serif font-bold text-sm sm:text-base text-stone-900 flex items-center justify-between hover:text-[#A86454] transition-colors"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp className="w-5 h-5 text-[#A86454] shrink-0" /> : <ChevronDown className="w-5 h-5 text-stone-400 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-0 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 mt-1">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
