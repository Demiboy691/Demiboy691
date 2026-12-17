FROM node:22-alpine

WORKDIR /app
COPY package.json server.js index.html food-style.css food-app.js order.html order.css order.js kitchen.html kitchen.css kitchen.js favicon.svg ./
COPY data/ ./data/
COPY images/ ./images/

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
