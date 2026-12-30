# Контракты VIRA

`openapi.yaml` описывает текущие HTTP-маршруты Python-сервера. Расчётные ответы формируются в `apps/api/src/vira/service.py`, а определения MCP-инструментов и их схемы находятся в `apps/api/src/vira/mcp_tools.py`.

MCP работает через `POST /api/mcp/rpc`, список инструментов доступен через `GET /api/mcp/tools`.
