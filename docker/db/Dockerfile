# =========================
# Base PostgreSQL image
# =========================
FROM postgres:18.7-bookworm

# =========================
# Install system deps
# =========================
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    postgresql-18-postgis-3 \
      postgresql-18-pgvector && \
    rm -rf /var/lib/apt/lists/*

# =========================
# Init scripts (your control only)
# =========================
# COPY init/ /docker-entrypoint-initdb.d/

# Ensure scripts are executable
# RUN chmod +x /docker-entrypoint-initdb.d/*.sh