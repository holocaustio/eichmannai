import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Agent discovery files (see /agents.md); served by routes under /api/well-known.
  async rewrites() {
    return [
      { source: "/.well-known/agents.json", destination: "/api/well-known/agents" },
      { source: "/.well-known/mcp.json", destination: "/api/well-known/mcp" },
      { source: "/.well-known/mcp/server-card.json", destination: "/api/well-known/mcp" },
      { source: "/.well-known/api-catalog", destination: "/api/well-known/api-catalog" },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
