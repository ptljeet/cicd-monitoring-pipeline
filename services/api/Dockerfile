FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
# `npm ci` when a lockfile is committed (reproducible), `npm install` otherwise.
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi
COPY src ./src
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "src/server.js"]
