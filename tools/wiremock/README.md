# wiremock — стабы API для офлайн-разработки клона

Используется локальный форк: `~/wiremock-astra` (standalone JAR; docker отсутствует).

После генерации `artifacts/openapi.yaml` (Фаза 2):

```bash
# 1. Скачать standalone JAR wiremock (один раз):
curl -L -o tools/wiremock/wiremock-standalone.jar \
  https://repo1.maven.org/maven2/org/wiremock/wiremock-standalone/3.9.2/wiremock-standalone-3.9.2.jar

# 2. Старт стабов:
java -jar tools/wiremock/wiremock-standalone.jar \
  --root-dir packages/mock --port 8080
```

Маппинги (`packages/mock/mappings/*.json`) генерируются из OpenAPI на Фазе 2.
