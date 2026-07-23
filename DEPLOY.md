# Alibaba Cloud deployment

Production target:

- Application directory: `/var/www/ai-video-canvas`
- PM2 application: `ai-video-canvas`
- Internal listener: `127.0.0.1:3000`
- Nginx configuration: `/etc/nginx/conf.d/ai-video-canvas.conf`
- Environment file: `/var/www/ai-video-canvas/.env.production`

## Build and start

```bash
cd /var/www/ai-video-canvas
pnpm install --frozen-lockfile
NODE_OPTIONS=--max-old-space-size=1536 pnpm build
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save
```

## Operations

```bash
pm2 status
pm2 logs ai-video-canvas --lines 100
pm2 restart ai-video-canvas
pm2 stop ai-video-canvas
```

## Update

```bash
cd /var/www/ai-video-canvas
git pull --ff-only
pnpm install --frozen-lockfile
NODE_OPTIONS=--max-old-space-size=1536 pnpm build
pm2 restart ai-video-canvas --update-env
```

Never commit `.env.production`. Copy `.env.production.example` to the server deployment directory and fill the real values there, or securely transfer the prepared local file directly to that directory.
