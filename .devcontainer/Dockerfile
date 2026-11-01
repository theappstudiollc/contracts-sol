FROM mcr.microsoft.com/devcontainers/typescript-node:24-bookworm

# Slither, pinned. The build reaches Debian apt and PyPI once, here, so the
# sprint itself needs no package index beyond the npm registry.
RUN apt-get update && apt-get install -y --no-install-recommends python3 pipx \
    && rm -rf /var/lib/apt/lists/*
ENV PIPX_HOME=/opt/pipx PIPX_BIN_DIR=/usr/local/bin
RUN pipx install slither-analyzer==0.11.6
