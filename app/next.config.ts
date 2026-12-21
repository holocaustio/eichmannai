import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Images are served as is: no resizing (each resize was a billable Cloudflare Images call).
  images: { unoptimized: true },
  // Agent discovery files (see /agents.md); served by routes under /api/well-known.
  async redirects() {
    return [
      { source: "/docs", destination: "/developers", permanent: false },
      { source: "/api", destination: "/developers", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/.well-known/agents.json", destination: "/api/well-known/agents" },
      { source: "/.well-known/mcp.json", destination: "/api/well-known/mcp" },
      { source: "/.well-known/mcp/server-card.json", destination: "/api/well-known/mcp" },
      { source: "/.well-known/api-catalog", destination: "/api/well-known/api-catalog" },
      { source: "/.well-known/ard.json", destination: "/api/well-known/ard" },
      { source: "/.well-known/ai-catalog.json", destination: "/api/well-known/ai-catalog" },
      { source: "/.well-known/openai-apps-challenge", destination: "/api/well-known/openai-apps-challenge" },
      { source: "/.well-known/oauth-protected-resource", destination: "/api/well-known/oauth-protected-resource" },
      { source: "/mcp/server-card", destination: "/api/well-known/mcp" },
      { source: "/mcp/server-card.json", destination: "/api/well-known/mcp" },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
