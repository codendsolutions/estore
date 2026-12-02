export interface PhoneCountrySpec {
  code: string;
  iso: string;
  name: string;
  minDigits: number;
  maxDigits: number;
  stripLeadingZero?: boolean;
  example: string;
}

export const PHONE_COUNTRIES: PhoneCountrySpec[] = [
  {
    code: "+92",
    iso: "PK",
    name: "Pakistan",
    minDigits: 10,
    maxDigits: 10,
    stripLeadingZero: true,
    example: "3001234567",
  },
  {
    code: "+971",
    iso: "AE",
    name: "UAE",
    minDigits: 9,
    maxDigits: 9,
    stripLeadingZero: true,
    example: "501234567",
  },
  {
    code: "+966",
    iso: "SA",
    name: "Saudi Arabia",
    minDigits: 9,
    maxDigits: 9,
    stripLeadingZero: true,
    example: "501234567",
  },
  {
    code: "+44",
    iso: "GB",
    name: "United Kingdom",
    minDigits: 10,
    maxDigits: 10,
    stripLeadingZero: true,
    example: "7700900123",
  },
  {
    code: "+1",
    iso: "US",
    name: "USA / Canada",
    minDigits: 10,
    maxDigits: 10,
    stripLeadingZero: false,
    example: "2015550123",
  },
  {
    code: "+91",
    iso: "IN",
    name: "India",
    minDigits: 10,
    maxDigits: 10,
    stripLeadingZero: true,
    example: "9876543210",
  },
  {
    code: "+61",
    iso: "AU",
    name: "Australia",
    minDigits: 9,
    maxDigits: 9,
    stripLeadingZero: true,
    example: "412345678",
  },
  {
    code: "+49",
    iso: "DE",
    name: "Germany",
    minDigits: 10,
    maxDigits: 11,
    stripLeadingZero: true,
    example: "15123456789",
  },
  {
    code: "+33",
    iso: "FR",
    name: "France",
    minDigits: 9,
    maxDigits: 9,
    stripLeadingZero: true,
    example: "612345678",
  },
  {
    code: "+90",
    iso: "TR",
    name: "Turkey",
    minDigits: 10,
    maxDigits: 10,
    stripLeadingZero: true,
    example: "5012345678",
  },
  {
    code: "+60",
    iso: "MY",
    name: "Malaysia",
    minDigits: 9,
    maxDigits: 10,
    stripLeadingZero: true,
    example: "123456789",
  },
];

const SORTED_COUNTRIES_BY_PREFIX = [...PHONE_COUNTRIES].sort(
  (a, b) => b.code.length - a.code.length
);

export function getCountryByCode(dialCode?: string | null): PhoneCountrySpec {
  if (dialCode) {
    const found = PHONE_COUNTRIES.find((c) => c.code === dialCode);
    if (found) return found;
  }
  return PHONE_COUNTRIES[0];
}

export function sanitizeNationalDigits(
  input: string,
  country: PhoneCountrySpec
): string {
  let digits = input.replace(/\D/g, "");
  const codeDigits = country.code.slice(1);
  if (digits.startsWith(codeDigits) && digits.length > country.maxDigits) {
    digits = digits.slice(codeDigits.length);
  }
  if (country.stripLeadingZero && digits.startsWith("0")) {
    digits = digits.replace(/^0+/, "");
  }
  return digits.slice(0, country.maxDigits);
}

export function parsePhoneValue(
  raw: string | null | undefined,
  defaultDialCode = "+92"
): { country: PhoneCountrySpec; national: string } {
  const cleaned = (raw || "").trim();
  if (!cleaned) {
    return {
      country: getCountryByCode(defaultDialCode),
      national: "",
    };
  }

  if (cleaned.startsWith("+")) {
    const compact = `+${cleaned.slice(1).replace(/\D/g, "")}`;
    for (const spec of SORTED_COUNTRIES_BY_PREFIX) {
      if (compact.startsWith(spec.code)) {
        const rest = compact.slice(spec.code.length);
        return {
          country: spec,
          national: sanitizeNationalDigits(rest, spec),
        };
      }
    }
  }

  const digitsOnly = cleaned.replace(/\D/g, "");
  for (const spec of SORTED_COUNTRIES_BY_PREFIX) {
    const codeDigits = spec.code.slice(1);
    if (digitsOnly.startsWith(codeDigits) && digitsOnly.length > spec.maxDigits) {
      return {
        country: spec,
        national: sanitizeNationalDigits(digitsOnly.slice(codeDigits.length), spec),
      };
    }
  }

  const fallback = getCountryByCode(defaultDialCode);
  return {
    country: fallback,
    national: sanitizeNationalDigits(digitsOnly, fallback),
  };
}

export function formatPhoneValue(
  country: PhoneCountrySpec,
  nationalDigits: string
): string {
  const sanitized = sanitizeNationalDigits(nationalDigits, country);
  if (!sanitized) return "";
  return `${country.code} ${sanitized}`;
}

export function getPhoneValidationError(
  country: PhoneCountrySpec,
  nationalDigits: string,
  required = true
): string {
  const digits = nationalDigits.replace(/\D/g, "");
  if (!digits) {
    return required ? `Please enter a valid ${country.name} phone number.` : "";
  }
  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    const expected =
      country.minDigits === country.maxDigits
        ? `${country.minDigits}`
        : `${country.minDigits}-${country.maxDigits}`;
    return `${country.name} (${country.code}) number must be ${expected} digits (without leading 0).`;
  }
  return "";
}

export function normalizeDigitsForComparison(phone: string): string {
  const parsed = parsePhoneValue(phone);
  return parsed.national
    ? `${parsed.country.code.slice(1)}${parsed.national}`
    : phone.replace(/\D/g, "");
}
