# No sirve la variante alpine: lmdb, que usa Angular CLI, no publica binarios para ella
FROM node:20-slim AS build
WORKDIR /app

# Primero sólo las dependencias: no se vuelven a descargar mientras no cambien
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration production,docker

FROM nginx:alpine
COPY fast-nginx-default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
