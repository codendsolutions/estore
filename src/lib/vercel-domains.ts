import type {
  DomainVerificationRecord,
  VercelDomainDnsInstruction,
  VercelDomainStatusResponse,
} from "@/types/store";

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
  const clean = domain.trim().toLowerCase();
  const parts = clean.split(".");
  const isApex = parts.length <= 2;
  const subdomainPart = isApex ? "@" : parts.slice(0, -2).join(".");

  const instructions: VercelDomainDnsInstruction[] = isApex
    ? [
        {
          type: "A",
          name: "@",
          value: "76.76.21.21",
          purpose: "Apex/root domain routing to Vercel Edge Network",
        },
        {
          type: "CNAME",
          name: "www",
          value: "cname.vercel-dns.com",
          purpose: "Optional www subdomain alias",
        },
      ]
    : [
        {
          type: "CNAME",
          name: subdomainPart || "www",
          value: "cname.vercel-dns.com",
          purpose: "Subdomain routing & automatic SSL provisioning",
        },
        {
          type: "A",
          name: "@",
          value: "76.76.21.21",
          purpose: "Apex fallback A record (if root domain is also used)",
        },
      ];

  if (verification && verification.length > 0) {
    for (const v of verification) {
      if (v.type && v.value) {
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

export async function addCustomDomainToVercel(
  rawDomain: string
): Promise<VercelDomainStatusResponse> {
  const domain = rawDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const { token, projectId, teamId, configured } = getVercelConfig();

  if (!configured || !token || !projectId) {
    return {
      domain,
      configured: false,
      verified: false,
      sslStatus: "pending",
      misconfigured: false,
      vercelConfigured: false,
      dnsInstructions: buildDnsInstructions(domain),
      message:
        "Vercel API credentials (VERCEL_AUTH_TOKEN, VERCEL_PROJECT_ID) are not configured yet. Domain saved locally with DNS instructions ready.",
    };
  }

  const addRes = await fetch(buildVercelUrl(`/v10/projects/${projectId}/domains`, teamId), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: domain }),
  });

  const addJson = (await addRes.json()) as {
    verified?: boolean;
    verification?: DomainVerificationRecord[];
    error?: { code?: string; message?: string };
  };

  if (!addRes.ok && addJson.error?.code !== "domain_already_in_use") {
    throw new Error(addJson.error?.message || `Vercel API error (${addRes.status})`);
  }

  return inspectVercelDomainStatus(domain, addJson.verification);
}

export async function inspectVercelDomainStatus(
  rawDomain: string,
  fallbackVerification?: DomainVerificationRecord[]
): Promise<VercelDomainStatusResponse> {
  const domain = rawDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const { token, projectId, teamId, configured } = getVercelConfig();

  if (!configured || !token || !projectId) {
    return {
      domain,
      configured: false,
      verified: false,
      sslStatus: "pending",
      misconfigured: false,
      vercelConfigured: false,
      dnsInstructions: buildDnsInstructions(domain, fallbackVerification),
      message:
        "Running without live Vercel API credentials. Point DNS using the records below and set VERCEL_AUTH_TOKEN + VERCEL_PROJECT_ID in production.",
    };
  }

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
    error?: { message?: string };
  };
  const configJson = (await configRes.json()) as {
    misconfigured?: boolean;
    configuredBy?: string | null;
  };

  const verified = Boolean(verifyJson.verified);
  const misconfigured = Boolean(configJson.misconfigured);
  const sslStatus: VercelDomainStatusResponse["sslStatus"] =
    verified && !misconfigured ? "active" : "pending";
  const verification = verifyJson.verification ?? fallbackVerification;

  return {
    domain,
    configured: verified && !misconfigured,
    verified,
    sslStatus,
    misconfigured,
    vercelConfigured: true,
    verification,
    dnsInstructions: buildDnsInstructions(domain, verification),
    message:
      sslStatus === "active"
        ? "Domain DNS verified and live SSL certificate provisioned on Vercel."
        : "Domain added to Vercel. Waiting for DNS propagation to issue SSL certificate.",
  };
}

export async function removeCustomDomainFromVercel(rawDomain: string): Promise<void> {
  const domain = rawDomain.trim().toLowerCase();
  const { token, projectId, teamId, configured } = getVercelConfig();
  if (!configured || !token || !projectId || !domain) return;

  await fetch(buildVercelUrl(`/v9/projects/${projectId}/domains/${domain}`, teamId), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}
