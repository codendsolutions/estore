import type { ReactNode } from "react";
import type { TextFieldStyle } from "@/types/store";

export function getTextFieldClasses(
  style: TextFieldStyle | undefined,
  defaults: { size: string; weight: string; align?: string }
): string {
  const sizeMap: Record<NonNullable<TextFieldStyle["size"]>, string> = {
    sm: "text-xs sm:text-sm",
    base: "text-sm sm:text-base",
    lg: "text-lg sm:text-xl",
    xl: "text-2xl sm:text-4xl",
  };
  const alignMap: Record<NonNullable<TextFieldStyle["align"]>, string> = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };
  const fontMap: Record<NonNullable<TextFieldStyle["fontFamily"]>, string> = {
    default: "",
    sans: "font-sans",
    serif: "font-serif",
    mono: "font-mono",
  };
  const sizeCls = style?.size ? sizeMap[style.size] : defaults.size;
  const weightCls =
    style?.bold === true ? "font-bold" : style?.bold === false ? "font-normal" : defaults.weight;
  const italicCls = style?.italic ? "italic" : "";
  const fontCls = style?.fontFamily ? fontMap[style.fontFamily] : "";
  const alignCls = style?.align ? alignMap[style.align] : defaults.align || "";
  return `${sizeCls} ${weightCls} ${italicCls} ${fontCls} ${alignCls}`.trim();
}

export function renderInlineFormattedText(text: string): ReactNode {
  if (!text || !text.includes("**")) return text;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function resolveSectionBackground(bgColor: string | undefined, fallback: string): string {
  if (!bgColor) return fallback;
  if (bgColor === "transparent") return "transparent";
  return bgColor;
}
