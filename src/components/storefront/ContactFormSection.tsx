"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import {
  getSocialPlatformLabel,
  resolveThemeSocialLinks,
  SocialPlatformIcon,
} from "@/components/storefront/SocialIcon";
import {
  getTextFieldClasses,
  renderInlineFormattedText,
  resolveSectionBackground,
} from "@/lib/text-style-utils";
import type { ContactFormBlockData, InquiryFormBlockData, TenantThemeSettings } from "@/types/store";

export function ContactFormSection({
  data,
  primaryColor,
  theme,
}: {
  data: ContactFormBlockData;
  primaryColor: string;
  accentColor?: string;
  theme?: TenantThemeSettings | null;
}) {
  if (data.showInfo === false) return null;
  const socialLinks = resolveThemeSocialLinks(theme);
  const styles = data.fieldStyles;
  const iconCls =
    data.iconSize === "sm"
      ? "h-3.5 w-3.5"
      : data.iconSize === "lg"
        ? "h-5 w-5"
        : "h-4 w-4";
  const resolvedBg = resolveSectionBackground(data.bgColor, "transparent");

  return (
    <section
      className="py-10"
      style={resolvedBg !== "transparent" ? { backgroundColor: resolvedBg } : undefined}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2
          className={getTextFieldClasses(styles?.heading, {
            size: "text-2xl",
            weight: "font-bold tracking-tight",
            align: "text-center",
          })}
          style={{ color: primaryColor }}
        >
          {renderInlineFormattedText(data.heading || "Get In Touch With Us")}
        </h2>

        <div className="mt-8 grid items-stretch gap-8 md:grid-cols-2">
          <div className="flex h-full flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <h3
                  className={getTextFieldClasses(styles?.subheading, {
                    size: "text-sm",
                    weight: "font-bold text-slate-900",
                  })}
                >
                  {renderInlineFormattedText(data.subheading || "We Are Here For You")}
                </h3>
                <p
                  className={`mt-1 leading-relaxed text-slate-500 ${getTextFieldClasses(
                    styles?.description,
                    { size: "text-xs", weight: "font-normal" }
                  )}`}
                >
                  {renderInlineFormattedText(
                    data.description ||
                      "For more info or inquiry about our products, please feel free to get in touch with us."
                  )}
                </p>
              </div>

              {data.extraLines && data.extraLines.length > 0 && (
                <div className="space-y-1">
                  {data.extraLines.map((line) => (
                    <p
                      key={line.id}
                      className={`leading-relaxed text-slate-600 ${getTextFieldClasses(line.style, {
                        size: "text-xs",
                        weight: "font-normal",
                      })}`}
                    >
                      {renderInlineFormattedText(line.text)}
                    </p>
                  ))}
                </div>
              )}

              <div className="space-y-3 text-xs text-slate-700">
                {data.address && (
                  <div className="flex items-start gap-2.5">
                    {data.addressIconUrl ? (
                      <img
                        src={data.addressIconUrl}
                        alt="Address icon"
                        className={`mt-0.5 shrink-0 object-contain ${iconCls}`}
                      />
                    ) : (
                      <MapPin className={`mt-0.5 shrink-0 text-rose-600 ${iconCls}`} />
                    )}
                    <span>
                      <strong className="text-slate-900">Address:</strong> {data.address}
                    </span>
                  </div>
                )}
                {data.phone && (
                  <div className="flex items-center gap-2.5">
                    {data.phoneIconUrl ? (
                      <img
                        src={data.phoneIconUrl}
                        alt="Phone icon"
                        className={`shrink-0 object-contain ${iconCls}`}
                      />
                    ) : (
                      <Phone className={`shrink-0 text-rose-600 ${iconCls}`} />
                    )}
                    <span>
                      <strong className="text-slate-900">Phone:</strong> {data.phone}
                    </span>
                  </div>
                )}
                {data.email && (
                  <div className="flex items-center gap-2.5">
                    {data.emailIconUrl ? (
                      <img
                        src={data.emailIconUrl}
                        alt="Email icon"
                        className={`shrink-0 object-contain ${iconCls}`}
                      />
                    ) : (
                      <Mail className={`shrink-0 text-rose-600 ${iconCls}`} />
                    )}
                    <span>
                      <strong className="text-slate-900">Email:</strong> {data.email}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2 md:justify-start">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={getSocialPlatformLabel(social.platform)}
                    title={getSocialPlatformLabel(social.platform)}
                    className="transition hover:opacity-75"
                    style={{ color: primaryColor }}
                  >
                    <SocialPlatformIcon platform={social.platform} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="h-full min-h-[220px] overflow-hidden rounded-xl border border-[#e6decb] bg-white/70 shadow-xs sm:min-h-[260px]">
            <iframe
              title="Location Map"
              src={
                data.mapEmbedUrl ||
                "https://www.google.com/maps?q=Lahore,Pakistan&output=embed"
              }
              className="h-full min-h-[220px] w-full border-0 sm:min-h-[260px]"
              loading="lazy"
            />
          </div>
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

  const resolvedBg = resolveSectionBackground(data.bgColor, "transparent");

  return (
    <section
      className="py-10"
      style={resolvedBg !== "transparent" ? { backgroundColor: resolvedBg } : undefined}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-[#e6decb] bg-white p-4 shadow-xs sm:p-8">
          <h3
            className={getTextFieldClasses(data.fieldStyles?.formHeading, {
              size: "text-xl",
              weight: "font-bold",
              align: "text-center",
            })}
            style={{ color: primaryColor }}
          >
            {renderInlineFormattedText(data.formHeading || "We Want To Hear From You")}
          </h3>
          {data.extraLines && data.extraLines.length > 0 && (
            <div className="mt-2 space-y-1">
              {data.extraLines.map((line) => (
                <p
                  key={line.id}
                  className={`text-slate-600 ${getTextFieldClasses(line.style, {
                    size: "text-xs sm:text-sm",
                    weight: "font-normal",
                    align: "text-center",
                  })}`}
                >
                  {renderInlineFormattedText(line.text)}
                </p>
              ))}
            </div>
          )}

        {sent && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-700">
            Thank you! Your message has been sent.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-600">
                {data.nameLabel || "Name"}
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
                {data.emailLabel || "Email *"}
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
                {data.subjectLabel || "Subject"}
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
              {data.messageLabel || "Message *"}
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
              {submitting ? "Sending..." : data.submitLabel || "Submit"}
            </button>
          </div>
        </form>
        </div>
      </div>
    </section>
  );
}
