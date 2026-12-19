import type { NextConfig } from 'next';

const API_PORT = process.env.API_PORT ?? 3001;
// Em produção (Railway), API_URL aponta para a api na rede interna,
// ex.: http://api.railway.internal:3001. Sem ela, vale a api local.
const API_URL = process.env.API_URL ?? `http://localhost:${API_PORT}`;

const nextConfig: NextConfig = {
  // O navegador só fala com o Next; o Next repassa /api para a api.
  // O destino é fixado no build: API_URL precisa existir na hora do build.
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
