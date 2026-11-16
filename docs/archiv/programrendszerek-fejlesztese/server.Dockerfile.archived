FROM node:24-alpine

WORKDIR /usr/src/app

# Required so the configured TZ (Europe/Budapest) has proper timezone/DST data.
RUN apk add --no-cache tzdata

# Install dependencies at build time so images are self-contained
COPY package.json package-lock.json* ./
RUN npm ci

# Copy app sources after installing deps to leverage layer caching
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
