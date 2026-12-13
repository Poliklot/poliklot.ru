# syntax=docker/dockerfile:1
# Keep the upstream version and archive checksum together when upgrading.
FROM python:3.13-slim AS source
ADD --checksum=sha256:c919f9113a10916a46a1a6a180fd43552eff2d3503aa7890f41d03fa640ac471 https://codeload.github.com/arp242/goatcounter/tar.gz/refs/tags/v2.7.0 /tmp/source.tar.gz
WORKDIR /src
RUN tar -xzf /tmp/source.tar.gz --strip-components=1
COPY ru.json translate.py /overlay/
RUN python /overlay/translate.py /src

FROM golang:1.25.5-bookworm AS build
WORKDIR /src
RUN apt-get update && apt-get install -y --no-install-recommends patch \
    && rm -r /var/lib/apt/lists/*
COPY --from=source /src/ ./
COPY ui.patch /tmp/ui.patch
RUN patch --batch --fuzz=0 -p1 < /tmp/ui.patch
COPY settings_test.go handlers/poliklot_settings_test.go
RUN go test ./handlers -run 'TestPoliklot|TestSettingsTpl|TestBackendTpl' -count=1
RUN CGO_ENABLED=1 go build -trimpath -ldflags='-s -w -extldflags=-static -X zgo.at/goatcounter/v2.Version=2.7.0-ru1' \
    -tags='osusergo,netgo,sqlite_omit_load_extension' -o /goatcounter ./cmd/goatcounter

# Retain upstream's unprivileged user, entrypoint and persistent-data path.
FROM arp242/goatcounter:2.7.0
COPY --from=build /goatcounter /bin/goatcounter
