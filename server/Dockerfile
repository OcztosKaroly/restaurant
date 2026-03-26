FROM node:24-alpine
WORKDIR /usr/src/app

# Install dependencies at build time so images are self-contained
COPY package.json package-lock.json* ./
RUN npm ci

# Copy app sources after installing deps to leverage layer caching
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
