FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN corepack pnpm install --frozen-lockfile
ARG WEB_BASE=/
RUN corepack pnpm --filter @bible/api run build && WEB_BASE=$WEB_BASE corepack pnpm --filter @bible/web run build

FROM build AS api
ENV NODE_ENV=production
WORKDIR /app/apps/api
CMD ["node", "--enable-source-maps", "dist/main.js"]

FROM nginx:1.29-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
