"""Download one large public file in parallel byte ranges, then join the pieces.

Usage:
  python3 -I scripts/research/ada-complaints/parallel_download.py <url> <output file> [connections]

Used for the CourtListener dockets bulk file, which arrives at about 0.1 MB/s over a single
connection from India but much faster over several. Pieces are kept until the file is complete,
so an interrupted run resumes where it stopped.
"""

import sys
import threading
import time
import urllib.request
from pathlib import Path
from queue import Queue

UA = "AccessibilityBuildResearch/1.0 (ADA complaints study)"
CHUNK = 32 * 1024 * 1024


def size_of(url: str) -> int:
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return int(resp.headers["Content-Length"])


def fetch(url: str, start: int, end: int, part: Path) -> None:
    want = end - start + 1
    if part.exists() and part.stat().st_size == want:
        return
    for attempt in range(8):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Range": f"bytes={start}-{end}"})
            with urllib.request.urlopen(req, timeout=120) as resp, open(part, "wb") as fh:
                while True:
                    buf = resp.read(1024 * 1024)
                    if not buf:
                        break
                    fh.write(buf)
            if part.stat().st_size == want:
                return
        except Exception as exc:  # retried below
            print(f"retry {part.name} ({type(exc).__name__})", flush=True)
        time.sleep(min(60, 2 ** attempt))
    raise RuntimeError(f"could not fetch {part.name}")


def main(url: str, out: str, connections: int) -> None:
    out_path = Path(out)
    parts_dir = out_path.with_suffix(out_path.suffix + ".parts")
    parts_dir.mkdir(parents=True, exist_ok=True)
    total = size_of(url)
    ranges = [(i, s, min(s + CHUNK, total) - 1) for i, s in enumerate(range(0, total, CHUNK))]
    print(f"{total:,} bytes in {len(ranges)} pieces over {connections} connections", flush=True)
    queue: Queue = Queue()
    for r in ranges:
        queue.put(r)
    done = [0]
    lock = threading.Lock()
    started = time.time()

    def worker():
        while not queue.empty():
            try:
                i, s, e = queue.get_nowait()
            except Exception:
                return
            fetch(url, s, e, parts_dir / f"{i:05d}")
            with lock:
                done[0] += 1
                if done[0] % 10 == 0 or done[0] == len(ranges):
                    mb = done[0] * CHUNK / 1e6
                    rate = mb / max(time.time() - started, 1)
                    print(f"{done[0]}/{len(ranges)} pieces, about {rate:.1f} MB/s", flush=True)

    threads = [threading.Thread(target=worker) for _ in range(connections)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    with open(out_path, "wb") as fh:
        for i, _, _ in ranges:
            fh.write((parts_dir / f"{i:05d}").read_bytes())
    if out_path.stat().st_size != total:
        raise RuntimeError("joined file has the wrong size")
    for p in parts_dir.iterdir():
        p.unlink()
    parts_dir.rmdir()
    print(f"done: {out_path} ({total:,} bytes)", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 12)
