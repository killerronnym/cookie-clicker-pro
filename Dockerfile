# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
# Generate Prisma Client
RUN npx prisma generate
# Disable telemetry for build
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# In a "standard" build, we need the whole app directory
COPY --from=builder /app ./

EXPOSE 9002

# The 'npm start' command uses port 9002 as configured in package.json
CMD ["npm", "start"]
