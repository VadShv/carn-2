FROM node:24-slim
WORKDIR /app
COPY package*.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/server/package.json packages/server/
COPY packages/web/package.json packages/web/
COPY packages/mock/package.json packages/mock/
RUN npm install --omit=dev
COPY packages/shared packages/shared
COPY packages/server packages/server
COPY packages/web packages/web
COPY packages/mock packages/mock
RUN npm run build -w @carnage/shared && npm run build -w @carnage/server
EXPOSE 4000 3000
CMD ["npm", "run", "server:dev"]
