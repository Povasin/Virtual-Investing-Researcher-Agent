"""Regression tests for the unified layout and compiled static frontend."""
import json
import re
import threading
import unittest
from urllib.request import ProxyHandler, build_opener
from urllib.error import HTTPError
from vira.paths import EDUCATIONAL_DATA_DIR, REPO_ROOT, WEB_DIR
from vira.server import create_server


class TestUnifiedLayout(unittest.TestCase):
    def test_single_frontend_and_preserved_data(self):
        self.assertTrue((WEB_DIR / "index.html").is_file(), "Run npm run build first")
        self.assertTrue((REPO_ROOT / "apps/web/src/main.tsx").is_file())
        self.assertFalse((REPO_ROOT / "index.html").exists())
        self.assertFalse((REPO_ROOT / "vira/web").exists())
        for name in ("educational_cases.json", "forecast-snapshots.json", "portfolio-archive.json"):
            with self.subTest(name=name):
                self.assertIsInstance(json.loads((EDUCATIONAL_DATA_DIR / name).read_text(encoding="utf-8")), dict)

    def test_http_serves_active_web_and_api(self):
        server = create_server(port=0)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f"http://127.0.0.1:{server.server_port}"
        opener = build_opener(ProxyHandler({}))
        try:
            with opener.open(base + "/", timeout=5) as response:
                html = response.read().decode("utf-8")
                self.assertEqual(response.status, 200)
                self.assertIn('id="root"', html)
                bundles = re.findall(r'(?:src|href)="/(assets/[^"]+)"', html)
                self.assertTrue(any(x.endswith(".js") for x in bundles))
                self.assertTrue(any(x.endswith(".css") for x in bundles))
            for path in ("/portfolio/", "/instruments/svtx/?tab=scenarios", "/compare/?days=7", "/reports/add/", "/assistant/", "/lab/", "/feed/"):
                with self.subTest(path=path), opener.open(base + path, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn(b'id="root"', response.read())
            with opener.open(base + "/portfolio?days=7", timeout=5) as response:
                self.assertEqual(response.url, base + "/portfolio/?days=7")
            with self.assertRaises(HTTPError) as error:
                opener.open(base + "/instruments/missing/", timeout=5)
            self.assertEqual(error.exception.code, 404)
            for asset in (*bundles, "favicon.svg", "risk-illustration.png"):
                with self.subTest(asset=asset), opener.open(base + "/" + asset, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertGreater(len(response.read()), 0)
            self.assertTrue((WEB_DIR / "vira-trailer.mp4").is_file())
            with opener.open(base + "/api/health", timeout=5) as response:
                self.assertEqual(json.load(response)["status"], "ok")
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)
