# mitmproxy2swagger — HAR -> OpenAPI

Используется локальный форк: `~/mitmproxy2swagger-astra`.

Запуск (после появления `artifacts/capture.har`):

```bash
pip3 install mitmproxy   # если ещё не установлен
python3 ~/mitmproxy2swagger-astra/mitmproxy2swagger/main.py \
  ~/carn-2/artifacts/capture.har \
  -o ~/carn-2/artifacts/openapi.yaml \
  -p https://www.carnage.com.ru
```

Алиас: `npm run api:spec` (из корня carn-2).
