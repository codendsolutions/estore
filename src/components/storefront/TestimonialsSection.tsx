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
            Testimonials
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: Math.min(3, testimonials.length) }).map((_, offset) => {
              const item = testimonials[(slideIdx + offset) % testimonials.length];
              return (
                <article
                  key={`${item.id}-${offset}`}
                  className={`mx-auto min-h-[180px] w-full max-w-[260px] flex-col items-center justify-between rounded-3xl border p-4 text-center shadow-sm transition hover:shadow-md sm:min-h-[220px] sm:max-w-xs sm:p-6 ${
                    offset === 0 ? "flex" : "hidden sm:flex"
                  }`}
                  style={{ backgroundColor: "#f6f2ea", borderColor: "#e6decb" }}
                >
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center justify-center gap-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                        style={{ backgroundColor: accentColor }}
                      >
                        {item.customer_name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {item.customer_name}
                      </span>
                    </div>
                    {item.customer_location && (
                      <p className="text-[11px] font-medium text-slate-500">
                        {item.customer_location}
                      </p>
                    )}
                    {item.product_title && (
                      <span
                        className="mt-0.5 max-w-[200px] truncate rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: "#e9e3d8", color: primaryColor }}
                      >
                        {item.product_title}
                      </span>
                    )}
                  </div>

                  <div className="my-2.5 flex items-center justify-center gap-1">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < (item.rating || 5)
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>

                  <p className="line-clamp-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
                    {item.quote}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
