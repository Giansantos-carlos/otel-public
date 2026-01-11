FROM node:18-alpine

WORKDIR /app

COPY api-products/package*.json ./
RUN npm install --production

COPY api-products/ ./
COPY shared/ ./shared/

EXPOSE 3001

CMD ["node", "server.js"]

