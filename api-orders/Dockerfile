FROM node:18-alpine

WORKDIR /app

COPY api-orders/package*.json ./
RUN npm install --production

COPY api-orders/ ./
COPY shared/ ./shared/

EXPOSE 3002

CMD ["node", "server.js"]

