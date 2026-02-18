FROM node:18-alpine

WORKDIR /app

# Add only SQLite essentials
RUN apk add --no-cache sqlite sqlite-dev python3 make g++

# Copy package files
COPY package*.json ./
RUN npm install

# Copy app files
COPY . .

# Environment and ports
ENV HOST=0.0.0.0 \
    PORT=8080 \
    NODE_ENV=development

EXPOSE 8080 3001

CMD ["npm", "run", "dev"]
