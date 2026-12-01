# Stage 1: Build Angular app
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:stable-alpine
# Remove default config
RUN apk upgrade --no-cache \
    && rm /etc/nginx/conf.d/default.conf \
    && apk del nginx-module-xslt libxslt
# Copy our nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Copy built Angular app
COPY --from=builder /app/dist/restaurant-client/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
