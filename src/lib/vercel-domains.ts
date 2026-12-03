import type {
  DomainVerificationRecord,
  VercelDomainDnsInstruction,
  VercelDomainStatusResponse,
} from "@/types/store";

export interface NormalizedDomainPair {
  input: string;
  rootDomain: string;
  customDomain: string;
  wwwDomain?: string;
  variants: string[];
  isApexPair: boolean;
}

export function cleanDomainHost(rawDomain: string): string {
  return rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "");
}

export function normalizeCustomDomainPair(rawDomain: string): NormalizedDomainPair {
  const cleaned = cleanDomainHost(rawDomain);
  if (
    !cleaned ||
    !cleaned.includes(".") ||
    cleaned.includes("..") ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(cleaned)
  ) {
    throw new Error("Please enter a valid domain name (e.g. www.abc.com or abc.com).");
  }

  const withoutWww = cleaned.startsWith("www.") ? cleaned.slice(4) : cleaned;
  const labels = withoutWww.split(".");
  const isApexOrWww = cleaned.startsWith("www.") || labels.length <= 2;

  if (isApexOrWww) {
    const rootDomain = withoutWww;
    const wwwDomain = `www.${withoutWww}`;
    return {
      input: cleaned,
      rootDomain,
      customDomain: wwwDomain,
      wwwDomain,
      variants: [rootDomain, wwwDomain],
      isApexPair: true,
    };
  }

  return {
    input: cleaned,
    rootDomain: cleaned,
    customDomain: cleaned,
    variants: [cleaned],
    isApexPair: false,
  };
}

function getVercelConfig() {
  const token = process.env.VERCEL_AUTH_TOKEN?.trim();
  const projectId = process.env.VERCEL_PROJECT_ID?.trim();
  const teamId = process.env.VERCEL_TEAM_ID?.trim();
  const configured = Boolean(
    token &&
      projectId &&
      !token.includes("your-vercel-api-token") &&
      !projectId.includes("your_vercel_project_id")
  );
  return { token, projectId, teamId, configured };
}

export function buildDnsInstructions(
  domain: string,
  verification?: DomainVerificationRecord[]
): VercelDomainDnsInstruction[] {
  const clean = cleanDomainHost(domain);
  const withoutWww = clean.startsWith("www.") ? clean.slice(4) : clean;
  const parts = withoutWww.split(".");
  const isApexOrWww = clean.startsWith("www.") || parts.length <= 2;
  const subdomainPart = isApexOrWww ? "www" : parts.slice(0, -2).join(".");

  const instructions: VercelDomainDnsInstruction[] = [
    {
      type: "A",
      name: "@",
      value: "76.76.21.21",
      purpose: `Root domain (${withoutWww}) routing to Vercel Edge Network`,
    },
    {
      type: "CNAME",
      name: subdomainPart || "www",
      value: "cname.vercel-dns.com",
      purpose: `${isApexOrWww ? `www.${withoutWww}` : clean} routing & automatic SSL certificate`,
    },
  ];

  if (verification && verification.length > 0) {
    const seen = new Set<string>();
    for (const v of verification) {
      if (v.type && v.value) {
        const key = `${v.type}:${v.domain}:${v.value}`;
        if (seen.has(key)) continue;
        seen.add(key);
        instructions.push({
          type: v.type.toUpperCase() === "TXT" ? "TXT" : "CNAME",
          name: v.domain || "_vercel",
          value: v.value,
          purpose: v.reason || "Domain ownership verification",
        });
      }
    }
  }

  return instructions;
}

function buildVercelUrl(path: string, teamId?: string): string {
  const url = new URL(`https://api.vercel.com${path}`);
  if (teamId && !teamId.includes("your_vercel_team_id")) {
    url.searchParams.set("teamId", teamId);
  }
  return url.toString();
}

async function inspectSingleVercelDomain(
  domain: string,
  token: string,
  projectId: string,
  teamId: string | undefined,
  fallbackVerification?: DomainVerificationRecord[]
) {
  const [verifyRes, configRes] = await Promise.all([
    fetch(buildVercelUrl(`/v9/projects/${projectId}/domains/${domain}/verify`, teamId), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),
    fetch(buildVercelUrl(`/v6/domains/${domain}/config`, teamId), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),
  ]);

  const verifyJson = (await verifyRes.json()) as {
    verified?: boolean;
    verification?: DomainVerificationRecord[];
  };
  const configJson = (await configRes.json()) as {
    misconfigured?: boolean;
  };

  const verified = Boolean(verifyJson.verified);
  const misconfigured = Boolean(configJson.misconfigured);
  const sslStatus: "active" | "pending" | "unconfigured" =
    verified && !misconfigured ? "active" : "pending";

  return {
    domain,
    verified,
    misconfigured,
    sslStatus,
    verification: verifyJson.verification ?? fallbackVerification ?? [],
  };
}

export async function addCustomDomainToVercel(
  rawDomain: string
): Promise<VercelDomainStatusResponse> {
  const pair = normalizeCustomDomainPair(rawDomain);
  const { token, projectId, teamId, configured } = getVercelConfig();

  if (!configured || !token || !projectId) {
    return {
      domain: pair.customDomain,
      rootDomain: pair.rootDomain,
      wwwDomain: pair.wwwDomain,
      variants: pair.variants.map((d) => ({
        domain: d,
        verified: false,
        sslStatus: "pending",
        misconfigured: false,
      })),
      configured: false,
      verified: false,
      sslStatus: "pending",
      misconfigured: false,
      vercelConfigured: false,
      dnsInstructions: buildDnsInstructions(pair.customDomain),
      message: `Vercel API credentials (VERCEL_AUTH_TOKEN, VERCEL_PROJECT_ID) are not configured yet. Both ${pair.variants.join(" & ")} are saved with DNS instructions ready.`,
    };
  }

  const verificationMap = new Map<string, DomainVerificationRecord[]>();

  for (const hostVariant of pair.variants) {
    const addRes = await fetch(buildVercelUrl(`/v10/projects/${projectId}/domains`, teamId), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: hostVariant }),
    });

    const addJson = (await addRes.json()) as {
      verification?: DomainVerificationRecord[];
      error?: { code?: string; message?: string };
    };

    if (!addRes.ok && addJson.error?.code !== "domain_already_in_use") {
      throw new Error(
        addJson.error?.message || `Vercel API error for ${hostVariant} (${addRes.status})`
      );
    }
    if (addJson.verification?.length) {
      verificationMap.set(hostVariant, addJson.verification);
    }
  }

  return inspectVercelDomainStatus(pair.customDomain, verificationMap.get(pair.customDomain));
}

export async function inspectVercelDomainStatus(
  rawDomain: string,
  fallbackVerification?: DomainVerificationRecord[]
): Promise<VercelDomainStatusResponse> {
  const pair = normalizeCustomDomainPair(rawDomain);
  const { token, projectId, teamId, configured } = getVercelConfig();

  if (!configured || !token || !projectId) {
    return {
      domain: pair.customDomain,
      rootDomain: pair.rootDomain,
      wwwDomain: pair.wwwDomain,
      variants: pair.variants.map((d) => ({
        domain: d,
        verified: false,
        sslStatus: "pending",
        misconfigured: false,
      })),
      configured: false,
      verified: false,
      sslStatus: "pending",
      misconfigured: false,
      vercelConfigured: false,
      dnsInstructions: buildDnsInstructions(pair.customDomain, fallbackVerification),
      message:
        "Running without live Vercel API credentials. Point DNS using the records below and set VERCEL_AUTH_TOKEN + VERCEL_PROJECT_ID in production.",
    };
  }

  const results = await Promise.all(
    pair.variants.map((variant) =>
      inspectSingleVercelDomain(
        variant,
        token,
        projectId,
        teamId,
        variant === pair.customDomain ? fallbackVerification : undefined
      )
    )
  );

  const primary = results.find((r) => r.domain === pair.customDomain) ?? results[0];
  const allVerified = results.every((r) => r.verified && !r.misconfigured);
  const anyMisconfigured = results.some((r) => r.misconfigured);
  const combinedVerification = results.flatMap((r) => r.verification);

  const verified = Boolean(primary?.verified);
  const sslStatus: VercelDomainStatusResponse["sslStatus"] = allVerified
    ? "active"
    : verified && !primary?.misconfigured
      ? "active"
      : "pending";

  return {
    domain: pair.customDomain,
    rootDomain: pair.rootDomain,
    wwwDomain: pair.wwwDomain,
    variants: results.map((r) => ({
      domain: r.domain,
      verified: r.verified,
      sslStatus: r.sslStatus,
      misconfigured: r.misconfigured,
    })),
    configured: allVerified || (verified && !anyMisconfigured),
    verified,
    sslStatus,
    misconfigured: anyMisconfigured,
    vercelConfigured: true,
    verification: combinedVerification,
    dnsInstructions: buildDnsInstructions(pair.customDomain, combinedVerification),
    message:
      sslStatus === "active"
        ? `DNS verified and SSL active for ${pair.variants.join(" & ")} on Vercel.`
        : `Registered ${pair.variants.join(" & ")} on Vercel. Waiting for DNS propagation to provision SSL.`,
  };
}

export async function removeCustomDomainFromVercel(rawDomain: string): Promise<void> {
  const cleaned = cleanDomainHost(rawDomain);
  const { token, projectId, teamId, configured } = getVercelConfig();
  if (!configured || !token || !projectId || !cleaned) return;

  let variants = [cleaned];
  try {
    variants = normalizeCustomDomainPair(cleaned).variants;
  } catch {
    variants = [cleaned];
  }

  await Promise.all(
    variants.map((domain) =>
      fetch(buildVercelUrl(`/v9/projects/${projectId}/domains/${domain}`, teamId), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined)
    )
  );
}
