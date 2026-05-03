FROM rust:1.77-slim-bookworm AS rust-builder
WORKDIR /app/native
RUN apt-get update && apt-get install -y pkg-config libssl-dev curl build-essential && rm -rf /var/lib/apt/lists/*
COPY native/Cargo.toml native/Cargo.lock* ./
COPY native/build.rs ./
RUN mkdir -p src && echo 'fn main() {}' > src/main.rs && cargo build --release 2>/dev/null || true
COPY native/src ./src
RUN cargo build --release
RUN find target/release -name "*.so" -o -name "*.dylib" -o -name "*.dll" 2>/dev/null

FROM node:20-slim AS node-builder
WORKDIR /app
COPY package*.json ./
COPY tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build
RUN ls -la dist/ && test -f dist/main.js

FROM node:20-slim AS production
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY --from=node-builder /app/dist ./dist
COPY --from=rust-builder /app/native/target/release/libff_signals_native.* ./native/ 2>/dev/null || true
COPY native/index.js ./native/ 2>/dev/null || true
COPY .env.example ./.env.example
RUN mkdir -p /data
ENV NODE_ENV=production
ENV PORT=10000
EXPOSE ${PORT}
CMD ["node", "dist/main.js"]
