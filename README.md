# VIRA — Virtual Investing Researcher Agent

**Инвестиционный помощник для анализа портфеля, событий рынка и торговых гипотез.**

VIRA помогает разобраться в структуре портфеля, оценить возможные потери, понять влияние новостей на активы и сравнить сценарии изменения состава портфеля до принятия решения.

[Открыть веб-приложение](https://povasin.github.io/Virtual-Investing-Researcher-Agent/) · [Видео о проекте](https://povasin.github.io/Virtual-Investing-Researcher-Agent/vira-trailer.mp4) · [Отчёт проекта (PDF)](docs/other/reports/VIRA_Report.pdf)

## Возможности

| Раздел | Что можно сделать |
|---|---|
| **Портфель** | Посмотреть стоимость, состав и динамику портфеля, концентрацию по эмитентам, долю акций и месячный сценарный риск. |
| **Карточка бумаги** | Изучить сценарии доходности, факторы риска, источники и связанные события. |
| **Помощник** | Сравнить удержание, сокращение, покупку и замену позиции с учётом комиссий и лимитов, проверить стресс-сценарий изменения цены. |
| **AI-лаборатория** | Описать торговую гипотезу, открыть историю запросов, изучить формат бэктеста с графиком доходности, сводкой и правилами стратегии. |
| **Лента событий** | Фильтровать события по периоду и статусу, открывать новости и переходить к связанным бумагам. |

### Расчётное ядро

- Три сценария изменения стоимости портфеля: оптимистичный, базовый и пессимистичный.
- Оценка возможного убытка, концентрации и вклада отдельных позиций.
- Сравнение альтернатив с учётом комиссий, свободных средств и ограничений.
- What-if расчёт последствий изменения портфеля без реального совершения сделок.
- Детерминированная денежная арифметика на `Decimal` в Python.
- Проверка числовых утверждений объяснений по расчётным данным и откат на объяснения по правилам при расхождении.

### Текущее состояние

VIRA находится на стадии MVP. Веб-интерфейс использует сохранённые сценарии и расчёты TypeScript; Python API и MCP доступны отдельно. Авторизация локальная, не подключена к брокеру и не предназначена для реальных учётных данных. Помощник обрабатывает поддерживаемые сценарии по правилам. Показатели лаборатории заданы заранее; произвольные исторические бэктесты и проверка гипотез на реальных котировках пока не подключены. Даты на графике задают период отображения, а не подтверждают фактический запуск расчёта. Реальные сделки не совершаются.

## Архитектура

```mermaid
flowchart LR
    Client["React · TypeScript · Vite"]
    Local["Сценарии, графики и расчёты UI"]
    API["Python REST API"]
    Engine["Расчётное ядро · Decimal"]
    Agent["Объяснения · проверка чисел"]
    News["Сбор и классификация новостей"]
    Data[("Снимки портфелей и данных")]
    MCP["MCP · JSON-RPC"]
    Client --> Local
    Client -. "REST: дальнейшая интеграция" .-> API
    API --> Engine
    API --> Agent
    API --> News
    Engine --> Data
    News --> Data
    MCP --> API
    Agent --> Engine
```

| Слой | Технологии |
|---|---|
| Web | React 19, TypeScript, Vite, CSS, Canvas |
| API | Python 3.10+, стандартная библиотека, HTTP REST |
| Аналитика | Decimal, сценарные расчёты, rule-based объяснения; опциональный LLM-адаптер |
| Интеграции | MCP / JSON-RPC, модуль новостей и контракты OpenAPI |
| Инфраструктура | Docker Compose, Nginx, GitHub Actions, GitHub Pages, GHCR |

## Быстрый старт

**Требования:** Node.js 24, npm, Python 3.10+; для контейнерного запуска — Docker Desktop или Docker Engine с Compose.

### Разработка без Docker

```bash
npm ci
npm run local:native
```

- Интерфейс: http://127.0.0.1:5173/portfolio/
- API: http://127.0.0.1:8000/api/health

```bash
npm run local:native:status
npm run local:native:stop
```

Для запуска только frontend: `npm run dev`. Для запуска с логами в текущем терминале: `npm run local:foreground`.

### Запуск в Docker

```bash
npm run local
```

Dev-стенд запускает API и Vite с обновлением интерфейса при изменении файлов. Управление:

```bash
npm run local:status
npm run local:logs
npm run local:restart
npm run local:stop
```

Для production-сборки web и API:

```bash
docker compose up --build -d
```

Интерфейс: http://127.0.0.1:8080/

### Запуск собранного frontend с Python API

```bash
npm ci
npm run build
# Linux / macOS
PYTHONPATH=apps/api/src python -m vira --port 8000
```

PowerShell:

```powershell
$env:PYTHONPATH = "apps/api/src"
python -m vira --port 8000
```

Откройте http://127.0.0.1:8000/.

## API и MCP

Контракт REST API: [contracts/openapi.yaml](contracts/openapi.yaml).

- `GET /api/health` — состояние сервиса.
- `GET /api/portfolios` — доступные портфели.
- `POST /api/simulate` — сценарный расчёт.
- `GET /api/news` — события из новостного модуля.
- `POST /api/news/refresh` — загрузка новостей.
- `GET /api/mcp/tools` — список инструментов MCP.
- `POST /api/mcp/rpc` — обработчик JSON-RPC.

MCP предоставляет семь инструментов: `vira_list_portfolios`, `vira_get_overview`, `vira_analyze_asset`, `vira_compare_options`, `vira_simulate_what_if`, `vira_get_news`, `vira_refresh_news`.

Режим объяснений по умолчанию — `rule_based`. Опциональный режим `llm` требует настройки `OPENAI_API_KEY`; не храните ключ в репозитории.

## Структура репозитория

```text
VIRA/
├── apps/
│   ├── web/           # React-приложение, публичные ресурсы и unit-тесты
│   └── api/           # Python API, расчётное ядро, MCP, тесты
├── contracts/         # Контракты API
├── data/
│   └── educational/   # Сохранённые данные портфелей и архивы
├── docs/              # Требования, дизайн, архитектура и отчёты
├── scripts/           # Локальный запуск и вспомогательные скрипты
├── tests/
│   ├── e2e/           # Браузерные тесты Playwright
│   └── smoke/         # Проверки API и раздачи frontend
└── .github/workflows/ # CI и публикация
```

Локальные данные, кэши, секреты и результаты прогонов не должны попадать в Git.

## Проверки

```bash
npm ci
npm run typecheck
npm run test:unit
npm run build
npx playwright install chromium
npm run test:e2e
# Linux / macOS
export PYTHONPATH=apps/api/src
python -m unittest discover -s apps/api/tests -v
python -m unittest discover -s tests/smoke -v
```

В PowerShell вместо `export`:

```powershell
$env:PYTHONPATH = "apps/api/src"
```

GitHub Actions проверяет frontend, API, браузерные сценарии и контейнерный запуск. После успешных проверок ветки `main` публикуются статический frontend в GitHub Pages и Docker-образы в GHCR. Pages не запускает Python API.

## Документация

- [Архитектура](docs/03-coding/architecture.md) и [структура репозитория](docs/03-coding/repository-layout.md)
- [Дизайн и UI](docs/02-design/DESIGN.md)
- [Требования к продукту](docs/01-requirements/)
- [Исследование](docs/other/BA/research.md) и [бизнес-модель](docs/other/BA/unit_economics_and_calculations.md)
- [Подробности backend](apps/api/README.md) и [frontend](apps/web/README.md)
- [Итоговый отчёт](docs/other/reports/VIRA_Report.pdf)

## Лицензия

[MIT](LICENSE)
