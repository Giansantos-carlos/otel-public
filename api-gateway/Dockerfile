FROM node:18-alpine

WORKDIR /app

COPY api-gateway/package*.json ./
RUN npm install --production

COPY api-gateway/ ./
COPY shared/ ./shared/

EXPOSE 3000

CMD ["node", "server.js"]

