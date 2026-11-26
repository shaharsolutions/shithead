FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js ./
COPY public ./public
RUN mkdir -p /data && chown -R node:node /app /data
USER node
EXPOSE 3000
ENV HOST=0.0.0.0
ENV PORT=3000
ENV BASE_PATH=/shithead
ENV STATS_FILE=/data/stats.json
CMD ["node", "server.js"]
