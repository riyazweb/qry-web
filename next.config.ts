import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/extension-zip": ["./extension/**/*"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Permissions-Policy",
            value: "clipboard-read=(*), clipboard-write=(*)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
