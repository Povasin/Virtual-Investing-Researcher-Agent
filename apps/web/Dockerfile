FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
RUN npm ci
COPY apps/web/ apps/web/
COPY data/educational/portfolio-archive.json data/educational/portfolio-archive.json
COPY data/educational/asset-p10-archive.json data/educational/asset-p10-archive.json
RUN npm run build
FROM nginx:stable-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist/ /usr/share/nginx/html/
EXPOSE 80
