FROM node:24-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev --no-audit --no-fund

COPY --chown=node:node app.js ./

ENV NODE_ENV=production

USER node

EXPOSE 3002

CMD ["node", "app.js"]
