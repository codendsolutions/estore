"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatPhoneValue,
  getCountryByCode,
  getPhoneValidationError,
  parsePhoneValue,
  PHONE_COUNTRIES,
  sanitizeNationalDigits,
} from "@/lib/phone";

export function PhoneNumberInput({
  value,
  onChange,
  required = false,
  disabled = false,
  defaultCountryCode = "+92",
  className = "",
  selectClassName = "",
  inputClassName = "",
  showHint = true,
  ariaLabel = "Phone number",
}: {
  value: string;
  onChange: (nextFormattedValue: string) => void;
  required?: boolean;
  disabled?: boolean;
  defaultCountryCode?: string;
  className?: string;
  selectClassName?: string;
  inputClassName?: string;
  showHint?: boolean;
  ariaLabel?: string;
}) {
  const initial = parsePhoneValue(value, defaultCountryCode);
  const [selectedDialCode, setSelectedDialCode] = useState(initial.country.code);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value) return;
    const parsed = parsePhoneValue(value, defaultCountryCode);
    setSelectedDialCode(parsed.country.code);
  }, [value, defaultCountryCode]);

  const activeCountry = getCountryByCode(selectedDialCode);
  const parsedCurrent = value
    ? parsePhoneValue(value, selectedDialCode)
    : { country: activeCountry, national: "" };
  const nationalDigits =
    parsedCurrent.country.code === activeCountry.code
      ? parsedCurrent.national
      : sanitizeNationalDigits(parsedCurrent.national, activeCountry);

  const validationMsg = getPhoneValidationError(activeCountry, nationalDigits, required);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.setCustomValidity(validationMsg);
    }
  }, [validationMsg]);

  const expectedLabel =
    activeCountry.minDigits === activeCountry.maxDigits
      ? `${activeCountry.minDigits} digits`
      : `${activeCountry.minDigits}-${activeCountry.maxDigits} digits`;

  return (
    <div className={`min-w-0 w-full ${className}`}>
      <div className="flex min-w-0 w-full items-stretch gap-2">
        <select
          aria-label="Country code"
          disabled={disabled}
          value={activeCountry.code}
          onChange={(e) => {
            const nextCountry = getCountryByCode(e.target.value);
            setSelectedDialCode(nextCountry.code);
            const nextDigits = sanitizeNationalDigits(nationalDigits, nextCountry);
            onChange(formatPhoneValue(nextCountry, nextDigits));
          }}
          className={
            selectClassName ||
            "shrink-0 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700 disabled:bg-slate-100"
          }
        >
          {PHONE_COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.iso} ({country.code})
            </option>
          ))}
        </select>

        <input
          ref={inputRef}
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="tel-national"
          aria-label={ariaLabel}
          required={required}
          disabled={disabled}
          maxLength={activeCountry.maxDigits}
          value={nationalDigits}
          onChange={(e) => {
            const cleaned = sanitizeNationalDigits(e.target.value, activeCountry);
            onChange(formatPhoneValue(activeCountry, cleaned));
          }}
          placeholder={activeCountry.example}
          className={
            inputClassName ||
            "min-w-0 flex-1 rounded-xl border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700 disabled:bg-slate-100"
          }
        />
      </div>
      {showHint && (
        <p className="mt-1 text-[10px] text-slate-500">
          {activeCountry.name} ({activeCountry.code}) · Enter {expectedLabel} (e.g.{" "}
          {activeCountry.example})
        </p>
      )}
    </div>
  );
}
