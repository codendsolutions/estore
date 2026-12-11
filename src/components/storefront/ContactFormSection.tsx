"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import type { ContactFormBlockData, InquiryFormBlockData } from "@/types/store";

export function ContactFormSection({
  data,
  primaryColor,
}: {
  data: ContactFormBlockData;
  primaryColor: string;
}) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h2
        className="text-center text-2xl font-bold tracking-tight"
        style={{ color: primaryColor }}
      >
        {data.heading || "Get In Touch With Us"}
      </h2>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {data.subheading || "We Are Here For You"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {data.description ||
                "For more info or inquiry about our products, please feel free to get in touch with us."}
            </p>
          </div>

          <div className="space-y-3 text-xs text-slate-700">
            {data.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong className="text-slate-900">Address:</strong> {data.address}
                </span>
              </div>
            )}
            {data.phone && (
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong className="text-slate-900">Phone:</strong> {data.phone}
                </span>
              </div>
            )}
            {data.email && (
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong className="text-slate-900">Email:</strong> {data.email}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e6decb] bg-white shadow-xs">
          <iframe
            title="Location Map"
            src={
              data.mapEmbedUrl ||
              "https://www.google.com/maps?q=Lahore,Pakistan&output=embed"
            }
            className="h-56 w-full border-0"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}

export function InquiryFormSection({
  data,
  primaryColor,
}: {
  data: InquiryFormBlockData;
  primaryColor: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSent(false);
    try {
      await fetch("/api/admin/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSent(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } finally {
      setSubmitting(false);
    }
  }

  const showInfo = data.showInfo !== false;
  const showForm = data.showForm !== false;

  return (
    <section className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      {showInfo && (
      <div>
        <h2
          className="text-center text-2xl font-bold tracking-tight"
          style={{ color: primaryColor }}
        >
          {data.heading || "Get In Touch With Us"}
        </h2>

        <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {data.subheading || "We Are Here For You"}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {data.description ||
                  "For more info or inquiry about our products, please feel free to get in touch with us."}
              </p>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              {data.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong className="text-slate-900">Address:</strong> {data.address}
                  </span>
                </div>
              )}
              {data.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong className="text-slate-900">Phone:</strong> {data.phone}
                  </span>
                </div>
              )}
              {data.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong className="text-slate-900">Email:</strong> {data.email}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#e6decb] bg-white shadow-xs">
            <iframe
              title="Location Map"
              src={
                data.mapEmbedUrl ||
                "https://www.google.com/maps?q=Lahore,Pakistan&output=embed"
              }
              className="h-56 w-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>
      )}

      {showForm && (
      <div className="rounded-2xl border border-[#e6decb] bg-white p-6 shadow-xs sm:p-8">
        <h3
          className="text-center text-xl font-bold"
          style={{ color: primaryColor }}
        >
          {data.formHeading || "We Want To Hear From You"}
        </h3>

        {sent && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-700">
            Thank you! Your message has been sent.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-600">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs focus:border-slate-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-600">
                Email *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your Email id"
                className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs focus:border-slate-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-600">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs focus:border-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-600">
              Message *
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message here"
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="text-center">
            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: primaryColor }}
              className="inline-flex h-9 items-center justify-center rounded-md px-8 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
