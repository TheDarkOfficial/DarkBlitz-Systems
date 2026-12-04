/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    // Force webpack compiler nodes to ignore and strip out server-side bot packages entirely
    webpack: (config, { isServer }) => {
        if (!isServer) {
            config.resolve.fallback = {
                ...config.resolve.fallback,
                fs: false,
                net: false,
                tls: false,
                dns: false,
                child_process: false,
            };
        }
        return config;
    },
};

export default nextConfig;
