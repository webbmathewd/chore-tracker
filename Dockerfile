FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

RUN mkdir -p /data

ENV NODE_ENV=production
ENV DB_PATH=/data/chore-tracker.db

EXPOSE 3001

CMD ["node", "server.js"]
