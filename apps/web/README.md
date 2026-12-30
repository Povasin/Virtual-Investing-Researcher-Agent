# VIRA Web

Единственный frontend VIRA: React, TypeScript (strict), Vite. Стили и учебные сценарии перенесены из прежнего интерфейса.

- `src/App.tsx` — маршрутизация через History API и состояние.
- `src/Shell.tsx` — авторизация, навигация, диалоги.
- `src/PortfolioView.tsx` — портфель, карточка актива, сравнение и отчёт.
- `src/ResearchView.tsx` — помощник, лаборатория и лента.
- `src/model.ts`, `src/researchData.ts` — типизированные данные и расчёты.
- `src/Chart.tsx`, `src/chartMath.ts` — интерактивные Canvas-графики.
- `src/style.css`, `public/` — прежние стили и медиа.

Из корня репозитория:

```bash
npm ci
npm run build
# Linux/macOS: export PYTHONPATH=apps/api/src
# PowerShell: $env:PYTHONPATH = "apps/api/src"
python -m vira --port 8000
```

http://127.0.0.1:8000 — сборка вместе с API. Для разработки: `npm run dev` (5173, HMR, прокси /api на 8000). Docker: `docker compose up --build` (8080). GitHub Pages публикует только `apps/web/dist`. Демо-авторизация и MCP-подключение остаются локальной имитацией; не вводите действительные пароли и токены.

URL standard: [VIRA URL standard](../../docs/03-coding/url-standard.md).
