"""
Saytni kompyuterda ko'rish uchun kichik server.
- /admin  ->  admin.html  kabi ".html" siz manzillarni ochadi
- MP3 fayllarni qismlab berish (Range) — qo'shiqni oldinga/orqaga surish uchun
(Netlify va GitHub Pages ham xuddi shunday ishlaydi.)

Ishga tushirish:  python serve.py
Keyin brauzerda:  http://127.0.0.1:5500/   va   http://127.0.0.1:5500/admin
"""
import http.server
import os
import re

PORT = 5500
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        # "/admin" so'ralsa va bunday fayl bo'lmasa — "admin.html" ni beramiz
        path, _, query = self.path.partition("?")
        if not os.path.splitext(path)[1] and not path.endswith("/"):
            if os.path.isfile(os.path.join(ROOT, path.lstrip("/") + ".html")):
                self.path = path + ".html" + (("?" + query) if query else "")

        # Range so'rovi (audio surish uchun)
        rng = self.headers.get("Range")
        fpath = self.translate_path(self.path)
        m = re.match(r"bytes=(\d*)-(\d*)$", rng or "")
        if not m or not os.path.isfile(fpath):
            return super().send_head()

        size = os.path.getsize(fpath)
        start = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2) or 0))
        end = int(m.group(2)) if m.group(1) and m.group(2) else size - 1
        end = min(end, size - 1)
        if start > end:
            self.send_error(416)
            return None

        f = open(fpath, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(fpath))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Accept-Ranges", "bytes")
        self.end_headers()
        self._remaining = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        # Range javobida faqat so'ralgan qismni yuboramiz
        remaining = getattr(self, "_remaining", None)
        if remaining is None:
            return super().copyfile(source, outputfile)
        while remaining > 0:
            chunk = source.read(min(64 * 1024, remaining))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)
        self._remaining = None

    def end_headers(self):
        buf = b"".join(getattr(self, "_headers_buffer", []))
        if b"Accept-Ranges" not in buf:
            self.send_header("Accept-Ranges", "bytes")
        # Brauzer eski fayllarni xotirada saqlab qolmasin — har doim yangisini olsin
        if not self.path.split("?")[0].endswith(".mp3"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    print(f"Sayt:  http://127.0.0.1:{PORT}/")
    print(f"Admin: http://127.0.0.1:{PORT}/admin")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
