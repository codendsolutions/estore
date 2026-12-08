"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/types/store";

export function FaqAccordion({
  title,
  items,
  primaryColor,
}: {
  title: string;
  items: FaqItem[];
  primaryColor: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h2
        className="text-center text-xl font-bold tracking-wide uppercase"
        style={{ color: primaryColor }}
      >
        <span className="sm:hidden">FAQ&apos;s</span>
        <span className="hidden sm:inline">{title}</span>
      </h2>
      <div
        className="mt-5 divide-y overflow-hidden rounded-2xl border bg-white"
        style={{ borderColor: "#e6decb" }}
      >
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-[#faf7f2]"
              >
                <span className="text-xs font-semibold text-slate-900 sm:text-sm">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#f0e9da] bg-[#faf7f2]/50 px-4 py-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
