"""Local test server. Simulate horizontal resampling before the browser sees any bitmap."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image
import io, sys, os, functools, hashlib, json

data = Path(__file__).resolve().parents[2] / "src/quest/data"
os.chdir(sys.argv[1])

# Include every sheet, even gear the test character did not equip.
if "--audit" in sys.argv:
    sheets = json.loads((data / "hero-sheets.json").read_text())
    files = [*Path("hero/pose").glob("*-*.webp"),
             *(f for f in Path("hero/stand").glob("*.webp") if not f.stem.endswith(("-0", "-r")))]
    assert set(sheets) == {str(f.relative_to("hero")) for f in files}
    for name, (w,h,digest) in sheets.items():
        f = Path("hero") / name
        assert Image.open(f).size == (w,h) and w <= 640, name
        assert hashlib.sha256(f.read_bytes()).hexdigest()[:16] == digest, name
    words = list(Path("pictos").glob("s*.webp"))
    icons = [*Path("hero").glob("emo*.webp"), Path("hero/road/signs.webp")]
    counts = json.loads((data / "picture-checks.json").read_text())
    assert len(words) == len(counts)-2 and len(icons) == len(counts["emo"]["hashes"])+1
    for file in words:
        assert Image.open(file).size == (576,768), file
    for file in icons:
        assert Image.open(file).width <= 640, file
    print(len(words), "word sheets,", len(icons), "icon/sign sheets,", len(files), "hero sheets")
    sys.exit(0)

@functools.lru_cache(maxsize=96)
def shrink(file, limit):
    with Image.open(file) as im:
        if im.width <= limit:
            return None
        dst = io.BytesIO()
        im.resize((limit, im.height), Image.Resampling.LANCZOS).save(dst, "PNG", compress_level=1)
        return im.width, dst.getvalue()

class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_head(self):
        file = Path(self.translate_path(self.path))
        limit = int(self.headers.get("X-Screen-Width", "0"))
        if limit and file.is_file() and file.suffix in {".webp", ".jpg", ".jpeg", ".png"}:
            result = shrink(file, limit)
            if result:
                width, data = result
                self.send_response(200)
                self.send_header("Content-Type", "image/png")
                self.send_header("X-Squeezed", str(width))
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                return io.BytesIO(data)
        return super().send_head()

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass

ThreadingHTTPServer.request_queue_size = 128
httpd = ThreadingHTTPServer(("127.0.0.1", 0), Server)
print(httpd.server_port, flush=True)
httpd.serve_forever()
