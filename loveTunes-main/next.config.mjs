/** @type {import('next').NextConfig} */
const nextConfig = {
  // Faster development
  reactStrictMode: false,
  experimental: {
    optimizeCss: true,
    turbo: {
      rules: {
        '*.js': ['jsx'],
        '*.jsx': ['jsx'],
      },
    },
  },
  // Optimize for faster builds
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  env: {
    NEXT_PUBLIC_GEMINI_AVAILABLE: process.env.GEMINI_API_KEY ? "true" : "false",
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Reduce bundle size for development
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      // Faster development builds
      config.optimization.removeAvailableModules = false;
      config.optimization.removeEmptyChunks = false;
      config.optimization.splitChunks = false;
    }
    return config;
  },
};

export default nextConfig;
