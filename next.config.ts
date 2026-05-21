import type { NextConfig } from "next";
import withPWAInit from "next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  fallbacks: {
    document: "/offline",
  },
  runtimeCaching: [
    {
      urlPattern: /^https?.*\/api\/flights\/search.*$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "flight-search-results",
        expiration: {
          maxEntries: 64,
          maxAgeSeconds: 60 * 60 * 6,
        },
      },
    },
    {
      urlPattern: /\/bookings(?:\/)?(?:\?.*)?$/i,
      handler: "NetworkFirst",
      options: {
        cacheName: "my-bookings-pages",
        networkTimeoutSeconds: 4,
        expiration: {
          maxEntries: 12,
          maxAgeSeconds: 60 * 60 * 24,
        },
      },
    },
    {
      urlPattern: /\.(?:js|css|woff2|png|jpg|jpeg|svg|ico)$/i,
      handler: "CacheFirst",
      options: {
        cacheName: "static-assets",
        expiration: {
          maxEntries: 120,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        },
      },
    },
  ],
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default withPWA(nextConfig);
