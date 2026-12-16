import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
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
