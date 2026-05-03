# Stage 1: Build the native Rust module
FROM rust:1.77-slim-bookworm AS rust-builder

WORKDIR /app/native

# Dépendances de build pour napi-rs
RUN apt-get update && apt-get install -y \
pkg-config \
libssl-dev \
&& rm -rf /var/lib/apt/lists/*

COPY native/Cargo.toml native/Cargo.lock* native/build.rs ./
COPY native/src ./src

# Build le module natif
RUN cargo build --release

# Stage 2: Node.js application
FROM node:20-slim AS node-builder

WORKDIR /app

# Dépendances Node.js
COPY package*.json ./
RUN npm ci --only=production

# Stage 3: Final image
FROM node:20-slim

WORKDIR /app

# Copier les dépendances Node.js
COPY --from=node-builder /app/node_modules ./node_modules

# Copier le code source TypeScript compilé
COPY dist ./dist

# Copier le module natif Rust
COPY --from=rust-builder /app/native/target/release/libff_signals_native.so ./native/
COPY native/index.js ./native/

# Copier les fichiers de configuration
COPY .env.example .env

# Créer le répertoire de données
RUN mkdir -p /app/data

EXPOSE 8000

# Utiliser $PORT pour Render
CMD ["node", "dist/main.js"]