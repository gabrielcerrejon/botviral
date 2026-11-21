/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep Next's generated files out of the locked .next directory in OneDrive locally,
  // while using the standard .next directory on Vercel/CI.
  ...(process.env.VERCEL || process.env.CI ? {} : { distDir: ".next-content-maxxer" }),
};
export default nextConfig;
