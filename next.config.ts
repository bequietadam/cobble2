import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.p.*': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
      '*.pcss': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
    }
  }
}

module.exports = nextConfig
