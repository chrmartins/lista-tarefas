import type { NextConfig } from 'next';

const API_PORT = process.env.API_PORT ?? 3001;

const nextConfig: NextConfig = {
  // O navegador só fala com a porta 3000; o Next repassa /api para a api.
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `http://localhost:${API_PORT}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
