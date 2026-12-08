"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Quote, Star } from "lucide-react";
import type { Testimonial } from "@/types/store";

export function TestimonialsSection({
  tenantId,
  initialTestimonials,
  primaryColor = "#1d4332",
  accentColor = "#c5a869",
}: {
  tenantId: string;
  initialTestimonials: Testimonial[];
  primaryColor?: string;
  accentColor?: string;
}) {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialTestimonials);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (testimonials.length <= 1 || paused) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % testimonials.length);
    }, 3000);
    return () => clearInterval(t);
  }, [testimonials.length, paused]);

  useEffect(() => {
    setTestimonials(initialTestimonials);
  }, [initialTestimonials]);

  useEffect(() => {
    let active = true;
    const syncLatest = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/store/${tenantId}/testimonials`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { testimonials?: Testimonial[] };
        if (active && Array.isArray(json.testimonials)) {
          setTestimonials(json.testimonials);
        }
      } catch {
        // Keep SSR testimonials visible if network fails
      }
    };

    void syncLatest();
    const timer = window.setInterval(syncLatest, 15_000);
    window.addEventListener("focus", syncLatest);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncLatest);
    };
  }, [tenantId]);

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Customer Testimonials"
      className="border-b py-12"
      style={{ backgroundColor: "#faf7f2", borderColor: "#e6decb" }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <p
            className="text-[11px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: accentColor }}
          >
            Customer Voices
          </p>
          <h2
            className="font-editorial mt-1.5 text-2xl font-bold tracking-wide uppercase"
            style={{ color: primaryColor }}
          >
            Customer Testimonials
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Real feedback shared by our verified shoppers
          </p>
        </div>

        <div
          className="mt-8 overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: Math.min(3, testimonials.length) }).map((_, offset) => {
              const item = testimonials[(slideIdx + offset) % testimonials.length];
              return (
                <article
                  key={`${item.id}-${offset}`}
                  className="mx-auto flex min-h-[220px] w-full max-w-xs flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md"
                  style={{ borderColor: "#e6decb" }}
                >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < (item.rating || 5)
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 opacity-25" style={{ color: primaryColor }} />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#f0e9da] pt-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {item.customer_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate text-xs font-semibold text-slate-900">
                      <span className="truncate">{item.customer_name}</span>
                      <BadgeCheck
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: accentColor }}
                      />
                    </p>
                    {item.customer_location && (
                      <p className="truncate text-[11px] text-slate-500">
                        {item.customer_location}
                      </p>
                    )}
                  </div>
                </div>
                {item.product_title && (
                  <span
                    className="max-w-[140px] truncate rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: "#f2ece0", color: primaryColor }}
                    title={item.product_title}
                  >
                    {item.product_title}
                  </span>
                )}
              </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
