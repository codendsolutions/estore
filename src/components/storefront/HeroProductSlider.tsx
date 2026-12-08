"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/types/store";

export function HeroProductSlider({
  products,
  basePath,
  fallbackImageUrl,
  fallbackAlt,
}: {
  products: Product[];
  basePath: string;
  fallbackImageUrl: string;
  fallbackAlt: string;
}) {
  const slides = products
    .filter((p) => p.is_active && (p.images?.[0] || p.image_url))
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      imageUrl: p.images?.[0] || p.image_url,
    }));

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl shadow-sm">
        <img
          src={fallbackImageUrl}
          alt={fallbackAlt}
          className="aspect-[4/3] w-full object-cover"
        />
      </div>
    );
  }

  const current = slides[index % slides.length];

  function prevSlide(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function nextSlide(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <div
      className="group relative overflow-hidden rounded-2xl shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Link href={`${basePath}/products/${current.slug}`} className="block">
        <img
          src={current.imageUrl}
          alt={current.title}
          className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent px-4 py-3">
          <p className="truncate text-xs font-semibold tracking-wide text-white sm:text-sm">
            {current.title}
          </p>
        </div>
      </Link>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous product"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-slate-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next product"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-slate-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
            {slides.slice(0, 8).map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`View ${s.title}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === index % slides.length ? "w-4 bg-white" : "w-1.5 bg-white/55"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
