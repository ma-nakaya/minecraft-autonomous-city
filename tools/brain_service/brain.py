# -*- coding: utf-8 -*-
"""
Autonomous City - Brain Service (外付けの脳)

Bedrock Dedicated Server の頭脳スクリプト (@minecraft/server-net) から
住民の状態スナップショットを受け取り、高性能 LLM (Muse) に判断させ、
結果を既存スキーマ (Claim 注入 / 意図の調整 / 会話の一言) で返す HTTP サービス。

Endpoints (127.0.0.1:8791):
  POST /deliberate  {cycleId, kind, snapshot} -> 202 {accepted, cycleId}
  GET  /decision/<cycleId> -> {status: working|ready|failed, decision?, error?}
  POST /applied     {cycleId, applied} -> 200 {ok}
  GET  /health      -> {ok, service, cycles}

判断は非同期: /deliberate は即座に受け付け、Codex の判断が終わったら
/decision で取得できる。判断の記録は cycles/<cycleId>.json と brain.log に残る。
出所は「脳サービス」。頭脳スクリプト側では出典連鎖に必ずこの名が入る。
"""
import json
import os
import re
import subprocess
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from queue import Queue
from urllib.parse import urlparse, unquote

BASE = r"C:\autocity-brain"
WORK = os.path.join(BASE, "work")
CYCLES = os.path.join(BASE, "cycles")
LOG = os.path.join(BASE, "brain.log")
PORT = 8791
CODEX_TIMEOUT_SEC = 420

TOPICS = {"water", "food", "trade", "safety"}
CLAIM_ID_RE = re.compile(r"^[a-z0-9_]{1,48}$")
CYCLE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,80}$")

os.makedirs(WORK, exist_ok=True)
os.makedirs(CYCLES, exist_ok=True)

_log_lock = threading.Lock()


def log(msg):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    with _log_lock:
        try:
            with open(LOG, "a", encoding="utf-8") as f:
                f.write(line + "\n")
        except Exception:
            pass
        print(line, flush=True)


def codex_cmd():
    p = os.path.expandvars(r"%APPDATA%\npm\codex.cmd")
    return p if os.path.exists(p) else "codex"


PROMPT_TEMPLATE = """あなたは Minecraft の自律都市「ハルノ」の住民たちの「外付けの脳」(前頭葉) です。
住民8人はそれぞれ信念 (Claim への信頼度)・関心・欲求 (needs)・意図を持ち、街では毎夕「夕方集計」で
噂の信憑が数えられ、翌日の街の状態が決まります。あなたは夕方集計の結果と住民の状態を受け取り、
「明日の住民たちの意図」「街に新しく生まれる噂 (Claim)」「夕方の集まりでの会話の一言」を判断します。

厳守事項:
- 出力は指定の JSON オブジェクトのみ。前置き・説明・コードフェンス禁止。
- 物語の確定事項 (シナリオの phase や決着) を覆す判断はしない。住民の日常と噂の範囲で判断する。
- Claim の strength は控えめに (0.35〜0.7)。単独で街の総意を決めるような強い噂は作らない。
- 意図 (intents) は各住民の職業・信念・needs に根拠のあるものだけ。対象は住民名簿にある8人のみ。
- 会話 (lines) は 0〜3件。各住民らしい短い一言 (60字以内)。

出力スキーマ:
{{
  "summary": "判断全体の要約を1文で",
  "claims": [{{"claimId": "brain_で始まる英小文字のID", "text": "噂・観察の文", "topic": "water|food|trade|safety のいずれか", "target": "最初に信じる住民名 または null", "strength": 0.5}}],
  "intents": [{{"resident": "住民名", "action": "明日の意図 (30字以内)", "reason": "根拠 (80字以内)"}}],
  "lines": [{{"resident": "住民名", "text": "一言"}}]
}}
claims は 0〜3件、intents は 1〜8件 (全員分が望ましい)。

判断の種類: {kind} (evening=夕方集計を受けた翌日分 / manual=手動発火の当日分 / boot=起動時)

現在の状態スナップショット (JSON):
{snapshot}
"""


def build_prompt(kind, snapshot):
    return PROMPT_TEMPLATE.format(kind=kind, snapshot=json.dumps(snapshot, ensure_ascii=False))


def extract_json(text):
    """モデル出力から JSON オブジェクトを取り出す。取れなければ None。"""
    if not text:
        return None
    t = text.strip()
    if t.startswith("```"):
        t = re.sub(r"^```[a-zA-Z]*\s*", "", t)
        t = re.sub(r"\s*```$", "", t)
    try:
        return json.loads(t)
    except Exception:
        pass
    start = t.find("{")
    end = t.rfind("}")
    if start >= 0 and end > start:
        try:
            return json.loads(t[start:end + 1])
        except Exception:
            return None
    return None


def validate_decision(raw, names):
    """形式が崩れた要素は捨てる。生き残ったものだけを正規化して返す。"""
    if not isinstance(raw, dict):
        return None, "top level is not an object"
    dropped = []
    claims = []
    for c in (raw.get("claims") or [])[:5]:
        if not isinstance(c, dict):
            dropped.append("claim:not-object"); continue
        text = str(c.get("text") or "").strip()
        if not text or len(text) > 120:
            dropped.append("claim:text"); continue
        cid = str(c.get("claimId") or "")
        if not CLAIM_ID_RE.match(cid):
            cid = "brain_" + re.sub(r"[^a-z0-9_]", "", (cid or "rumor").lower())[:30]
        if not cid.startswith("brain_"):
            cid = "brain_" + cid
        topic = c.get("topic") if c.get("topic") in TOPICS else "safety"
        target = c.get("target")
        if target not in names:
            target = None
        try:
            strength = float(c.get("strength", 0.5))
        except Exception:
            strength = 0.5
        strength = max(0.2, min(0.8, strength))
        claims.append({"claimId": cid, "text": text, "topic": topic, "target": target, "strength": strength})
        if len(claims) >= 3:
            break
    intents = []
    seen = set()
    for it in (raw.get("intents") or [])[:10]:
        if not isinstance(it, dict):
            dropped.append("intent:not-object"); continue
        r = it.get("resident")
        action = str(it.get("action") or "").strip()
        reason = str(it.get("reason") or "").strip()
        if r not in names or not action or r in seen:
            dropped.append(f"intent:{r}"); continue
        seen.add(r)
        intents.append({"resident": r, "action": action[:60], "reason": reason[:140]})
        if len(intents) >= 8:
            break
    lines = []
    for ln in (raw.get("lines") or [])[:5]:
        if not isinstance(ln, dict):
            dropped.append("line:not-object"); continue
        r = ln.get("resident")
        text = str(ln.get("text") or "").strip()
        if r not in names or not text:
            dropped.append(f"line:{r}"); continue
        lines.append({"resident": r, "text": text[:100]})
        if len(lines) >= 3:
            break
    summary = str(raw.get("summary") or "")[:200]
    decision = {"summary": summary, "claims": claims, "intents": intents, "lines": lines}
    return decision, ("dropped: " + ",".join(dropped) if dropped else "")


def run_codex(cycle_id, kind, snapshot):
    """Codex を1回実行して判断 JSON を得る。(decision, meta) を返す。"""
    prompt = build_prompt(kind, snapshot)
    prompt_path = os.path.join(WORK, cycle_id + ".prompt.txt")
    out_path = os.path.join(WORK, cycle_id + ".out.txt")
    with open(prompt_path, "w", encoding="utf-8") as f:
        f.write(prompt)
    cmd = [codex_cmd(), "exec", "-s", "read-only", "--skip-git-repo-check",
           "-C", WORK, "-o", out_path, "-"]
    t0 = time.time()
    proc = subprocess.run(cmd, input=prompt.encode("utf-8"),
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          timeout=CODEX_TIMEOUT_SEC)
    elapsed = round(time.time() - t0, 1)
    raw = ""
    if os.path.exists(out_path):
        with open(out_path, encoding="utf-8", errors="replace") as f:
            raw = f.read()
    meta = {"elapsedSec": elapsed, "codexExit": proc.returncode,
            "stderrTail": proc.stderr.decode("utf-8", "replace")[-400:]}
    if proc.returncode != 0:
        raise RuntimeError(f"codex exit={proc.returncode}: {meta['stderrTail']}")
    parsed = extract_json(raw)
    if parsed is None:
        raise RuntimeError("model output has no JSON object: " + raw[:200])
    names = [r.get("name") for r in (snapshot.get("residents") or []) if isinstance(r, dict)]
    decision, note = validate_decision(parsed, names)
    if decision is None:
        raise RuntimeError("decision validation failed: " + note)
    meta["validateNote"] = note
    meta["rawHead"] = raw[:300]
    return decision, meta


# ---- cycle state ----
_state_lock = threading.Lock()
_cycles = {}  # cycleId -> {status, decision, error, kind, requestedAt, finishedAt}
_queue = Queue()


def worker():
    while True:
        item = _queue.get()
        if item is None:
            break
        cycle_id, kind, snapshot = item
        try:
            log(f"deliberate start cycle={cycle_id} kind={kind}")
            decision, meta = run_codex(cycle_id, kind, snapshot)
            rec = {"cycleId": cycle_id, "kind": kind, "requestedAt": _cycles[cycle_id]["requestedAt"],
                   "finishedAt": time.strftime("%Y-%m-%d %H:%M:%S"), "status": "ready",
                   "snapshot": snapshot, "decision": decision, "meta": meta}
            with _state_lock:
                _cycles[cycle_id].update({"status": "ready", "decision": decision})
            with open(os.path.join(CYCLES, cycle_id + ".json"), "w", encoding="utf-8") as f:
                json.dump(rec, f, ensure_ascii=False, indent=1)
            log(f"deliberate ready cycle={cycle_id} claims={len(decision['claims'])} "
                f"intents={len(decision['intents'])} lines={len(decision['lines'])} "
                f"elapsed={meta['elapsedSec']}s summary={decision['summary']}")
        except Exception as e:
            err = f"{e}\n{traceback.format_exc()[-600:]}"
            with _state_lock:
                if cycle_id in _cycles:
                    _cycles[cycle_id].update({"status": "failed", "error": str(e)})
            log(f"deliberate FAILED cycle={cycle_id}: {err[:300]}")
        finally:
            _queue.task_done()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        ln = int(self.headers.get("Content-Length", 0) or 0)
        raw = self.rfile.read(ln) if ln > 0 else b"{}"
        return json.loads(raw.decode("utf-8", "replace"))

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/health":
            with _state_lock:
                n = len(_cycles)
            self._send(200, {"ok": True, "service": "autocity-brain", "cycles": n})
            return
        if path.startswith("/decision/"):
            cycle_id = unquote(path[len("/decision/"):])
            with _state_lock:
                c = _cycles.get(cycle_id)
            if c is None:
                # サービス再起動を跨いだ場合はディスクの記録から復元する
                p = os.path.join(CYCLES, cycle_id + ".json")
                if os.path.exists(p):
                    try:
                        with open(p, encoding="utf-8") as f:
                            rec = json.load(f)
                        self._send(200, {"status": "ready", "decision": rec["decision"]})
                        return
                    except Exception:
                        pass
                self._send(404, {"status": "unknown"})
                return
            if c["status"] == "ready":
                self._send(200, {"status": "ready", "decision": c["decision"]})
            elif c["status"] == "failed":
                self._send(200, {"status": "failed", "error": c.get("error", "")})
            else:
                self._send(200, {"status": "working"})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            data = self._read_json()
        except Exception as e:
            self._send(400, {"error": f"bad json: {e}"})
            return
        if path == "/deliberate":
            cycle_id = str(data.get("cycleId") or "")
            kind = str(data.get("kind") or "manual")
            snapshot = data.get("snapshot") or {}
            if not CYCLE_ID_RE.match(cycle_id):
                self._send(400, {"error": "bad cycleId"})
                return
            with _state_lock:
                if cycle_id in _cycles and _cycles[cycle_id]["status"] == "working":
                    self._send(200, {"accepted": True, "cycleId": cycle_id, "note": "already working"})
                    return
                _cycles[cycle_id] = {"status": "working", "kind": kind,
                                     "requestedAt": time.strftime("%Y-%m-%d %H:%M:%S")}
            _queue.put((cycle_id, kind, snapshot))
            log(f"deliberate accepted cycle={cycle_id} kind={kind} residents={len(snapshot.get('residents') or [])}")
            self._send(202, {"accepted": True, "cycleId": cycle_id})
            return
        if path == "/applied":
            cycle_id = str(data.get("cycleId") or "")
            log(f"applied cycle={cycle_id} detail={json.dumps(data.get('applied') or {}, ensure_ascii=False)}")
            self._send(200, {"ok": True})
            return
        self._send(404, {"error": "not found"})

    def log_message(self, fmt, *args):
        pass


def main():
    threading.Thread(target=worker, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    log(f"brain service listening on 127.0.0.1:{PORT} (codex={codex_cmd()})")
    server.serve_forever()


if __name__ == "__main__":
    main()
