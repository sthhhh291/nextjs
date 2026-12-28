import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The home page became part of the schedule; old links keep their ?date=.
  async redirects() {
    return [{ source: "/", destination: "/schedule", permanent: false }];
  },
};

export default nextConfig;
