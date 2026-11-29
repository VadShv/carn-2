#!/usr/bin/env bash
# Download WireMock standalone JAR v3.9.2 from Maven Central.
# Usage: bash tools/wiremock/download.sh
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION="3.9.2"
URL="https://repo1.maven.org/maven2/org/wiremock/wiremock-standalone/${VERSION}/wiremock-standalone-${VERSION}.jar"
OUT="${DIR}/wiremock-standalone.jar"

echo "Downloading wiremock-standalone ${VERSION} from Maven Central..."
echo "  ${URL}"
echo "  -> ${OUT}"
curl -L --fail --progress-bar -o "${OUT}" "${URL}"
echo "Done: $(ls -la "${OUT}")"
