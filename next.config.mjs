/** @type {import('next').NextConfig} */
const nextConfig = {

  images:{
    remotePatterns: [
      {
        protocol: "https",
        hostname: "randomuser.me",

      },
    ],
  },

  experimental: {
    // Reuse a visited page for 30s. Server actions call revalidatePath, which clears it.
    staleTimes: { dynamic: 30 },
    serverActions:{
      bodySizeLimit: "5mb",
    },

  },
  /* config options here */
};

export default nextConfig;
