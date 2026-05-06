# syntax=docker/dockerfile:1.7
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
COPY . .
RUN npm run build:client && npm run build:server

FROM node:24-slim AS dev
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=development PORT=8080
EXPOSE 8080 5173
CMD ["npm", "run", "dev"]

FROM node:24-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./
# app.js resolves package.json relative to its own __dirname (dist/server/server/ -> ../../)
COPY package.json ./dist/
EXPOSE 8080
CMD ["node", "dist/server/server/index.js"]
