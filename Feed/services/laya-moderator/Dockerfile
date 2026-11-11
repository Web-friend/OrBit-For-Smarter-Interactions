FROM docker.io/library/rust:1.92-bookworm AS build
WORKDIR /workspace
COPY services/laya-moderator/Cargo.toml services/laya-moderator/Cargo.toml
COPY services/laya-moderator/Cargo.lock services/laya-moderator/Cargo.lock
COPY services/laya-moderator/src services/laya-moderator/src
WORKDIR /workspace/services/laya-moderator
RUN cargo build --release --locked

FROM docker.io/library/debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl libstdc++6 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /workspace/services/laya-moderator/target/release/laya-moderator /usr/local/bin/laya-moderator
ENV LAYA_LISTEN_ADDR=0.0.0.0:8081
EXPOSE 8081
USER 65532:65532
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 CMD curl -fsS http://127.0.0.1:8081/health || exit 1
ENTRYPOINT ["/usr/local/bin/laya-moderator"]
