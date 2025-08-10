# syntax=docker/dockerfile:1

# Base with dependency install cached
FROM node:20-alpine AS base
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

# ---------- Build ----------
FROM base AS build
ENV NODE_ENV=production
WORKDIR /app
COPY . .
RUN npm run build

# ---------- Production Runtime ----------
FROM nginx:alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
