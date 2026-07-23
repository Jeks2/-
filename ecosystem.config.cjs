module.exports = {
  apps: [
    {
      name: "ai-video-canvas",
      cwd: "/var/www/ai-video-canvas",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3000",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "700M",
      env: {
        NODE_ENV: "production",
        NODE_OPTIONS: "--max-old-space-size=768",
      },
    },
  ],
};
