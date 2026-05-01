FROM node:22-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server/package*.json ./server/
RUN npm install --omit=dev --prefix server
COPY server ./server
COPY docs ./docs
COPY --from=client-build /app/client/dist ./client/dist
EXPOSE 5000
CMD ["npm", "start", "--prefix", "server"]
