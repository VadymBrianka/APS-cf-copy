/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@farm/types', '@farm/validation', '@farm/store', '@farm/ui'],
  output: 'standalone',
};

export default nextConfig;
