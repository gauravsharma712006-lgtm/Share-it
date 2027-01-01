FROM node:24-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY server.js ./
COPY src ./src
COPY client ./client

# Build the browser bundle inside the image so deployment does not depend on
# a generated bundle being committed to Git.

RUN npx esbuild client/src/main.jsx --bundle --jsx=automatic --outfile=client/bundle.js

EXPOSE 3000

CMD ["node", "server.js"]


