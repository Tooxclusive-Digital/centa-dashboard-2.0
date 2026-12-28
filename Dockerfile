# syntax=docker/dockerfile:1

# The dashboard as a standalone Next.js server, for any container host
# (ECS, Cloud Run, Fly, a VPS). Railway doesn't use this: it builds from
# package.json and serves with `next start`.
#
#   docker build -t centa-dashboard \
#     --build-arg API_URL=http://web.railway.internal:8000 \
#     --build-arg NEXT_PUBLIC_BACKEND_URL=https://api.example.com \
#     ...one --build-arg per variable below... .
#   docker run -p 3000:3000 --env-file .env.production centa-dashboard
#
# Read when the app builds, so they are build args (the build fails without
# them: Pusher needs NEXT_PUBLIC_PUSHER_CLUSTER, for one):
# - NEXT_PUBLIC_ variables, written into the browser bundle;
# - API_URL, where the /backend rewrite forwards browser API calls
#   (next.config.mjs).
# Read when the server runs, so they go in as environment variables:
# API_URL again (server-side calls), AUTH_SECRET, NEXTAUTH_URL,
# AUTH_TRUST_HOST, OPENAI_API_KEY, LOGTAIL_*.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG API_URL
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_PUSHER_APP_KEY
ARG NEXT_PUBLIC_PUSHER_CLUSTER
ARG NEXT_PUBLIC_ZENDESK_CLIENT_ID
# Optional: without the key, the office map falls back to OpenStreetMap.
ARG NEXT_PUBLIC_GOOGLE_MAPS_KEY
ARG NEXT_PUBLIC_GOOGLE_MAPS_ID

# Same memory ceiling as CI; the build runs out at Node's default.
ENV NODE_OPTIONS=--max-old-space-size=6144 \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
# public/ has nothing tracked yet, so a fresh checkout has no folder to copy.
RUN mkdir -p public && npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
# HOSTNAME=0.0.0.0 so the server listens outside the container, not
# only on its own loopback. Hosts that assign a port set PORT.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# The standalone server leaves static assets and public/ for the host to
# serve; copied in here, the Node server serves them itself.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]
