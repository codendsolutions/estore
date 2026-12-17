"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  getTextFieldClasses,
  renderInlineFormattedText,
  resolveSectionBackground,
} from "@/lib/text-style-utils";
import type { ExtraTextLine, FaqItem, TextFieldStyle } from "@/types/store";

export function FaqAccordion({
  title,
  items,
  primaryColor,
  bgColor,
  fieldStyles,
  extraLines,
}: {
  title: string;
  items: FaqItem[];
  primaryColor: string;
  bgColor?: string;
  fieldStyles?: Record<string, TextFieldStyle>;
  extraLines?: ExtraTextLine[];
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const resolvedBg = resolveSectionBackground(bgColor, "transparent");

  return (
    <section
      className="py-10"
      style={resolvedBg !== "transparent" ? { backgroundColor: resolvedBg } : undefined}
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2
          className={`tracking-wide uppercase ${getTextFieldClasses(fieldStyles?.title, {
            size: "text-xl",
            weight: "font-bold",
            align: "text-center",
          })}`}
          style={{ color: primaryColor }}
        >
          <span className="sm:hidden">FAQ&apos;s</span>
          <span className="hidden sm:inline">{renderInlineFormattedText(title)}</span>
        </h2>
        {extraLines && extraLines.length > 0 && (
          <div className="mt-2 space-y-1">
            {extraLines.map((line) => (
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
      </div>
    </section>
  );
}
