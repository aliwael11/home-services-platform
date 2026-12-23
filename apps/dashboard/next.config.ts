import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't let `next dev` write an AGENTS.md file into the repository.
  agentRules: false,
};

export default nextConfig;
