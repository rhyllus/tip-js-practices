FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
COPY sql ./sql
USER node
EXPOSE 5505
CMD ["node","src/server.js"]
