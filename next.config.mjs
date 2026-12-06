/** @type {import('next').NextConfig} */
const nextConfig = {
  // Our pages read private/ files at request time; classic dynamic rendering.
  cacheComponents: false,
};

export default nextConfig;
