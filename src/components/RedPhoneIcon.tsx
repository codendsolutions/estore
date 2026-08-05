import React from 'react';

export default function RedPhoneIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      {/* Red outer circle ring */}
      <circle cx="50" cy="50" r="44" fill="none" stroke="#D03028" strokeWidth="8" />
      {/* Classic Red Landline Receiver Handset tilted left matching attached reference image */}
      <path
        d="M 68 57 C 66 54 60 48 56 46 C 53 45 50 47 48 49 C 46 51 44 53 41 51 C 36 48 31 43 28 38 C 26 35 28 33 30 31 C 32 29 34 26 33 23 C 31 19 25 13 22 11 C 19 9 17 10 15 12 C 12 15 10 19 11 25 C 13 34 20 46 31 56 C 42 67 54 74 63 76 C 69 77 73 75 76 72 C 78 70 79 68 77 65 Z"
        fill="#D03028"
      />
    </svg>
  );
}
