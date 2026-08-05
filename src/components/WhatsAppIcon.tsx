import React from 'react';

export default function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      {/* Outer subtle shadow white border ring */}
      <circle cx="50" cy="50" r="48" fill="#ffffff" opacity="0.9" />
      {/* WhatsApp Green Speech Circle */}
      <circle cx="50" cy="50" r="44" fill="#25D366" />
      {/* Speech tail */}
      <path d="M 22 75 L 30 63 C 25 57 23 49 24 41 C 26 27 38 16 53 16 C 70 16 84 30 84 47 C 84 64 70 78 53 78 C 45 78 38 75 33 71 Z" fill="#25D366" />
      {/* White Handset */}
      <path
        d="M 66 58 C 65 57 60 54 59 54 C 58 53 57 53 56 55 C 55 57 53 59 52 60 C 51 61 50 61 49 60 C 47 59 42 57 37 53 C 33 49 30 44 29 43 C 28 42 29 41 30 40 C 31 39 32 38 32 37 C 33 36 33 35 33 34 C 33 33 30 27 29 25 C 28 23 27 23 26 23 H 25 C 24 23 23 23 22 24 C 20 26 17 29 17 35 C 17 41 21 47 22 48 C 23 49 32 62 45 68 C 55 72 57 71 60 71 C 63 70 67 67 68 64 C 69 61 69 59 68 58 Z"
        fill="#ffffff"
      />
    </svg>
  );
}
