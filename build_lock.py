# -*- coding: utf-8 -*-
"""data/bank.js (평문 교재 문항)  ->  bank.enc (AES-GCM 암호 잠금)

    python build_lock.py                # _weekly/secret.json 의 교사용 암호를 씀
    python build_lock.py --pw <암호>    # 암호를 바꿀 때만

왜 이렇게 하나
  GitHub Pages 같은 정적 호스팅에서는 "화면에 비밀번호 칸"을 두어도 보호가 전혀 안 된다.
  데이터 파일 주소를 직접 치면 그대로 받아지기 때문이다.
  그래서 파일 자체를 실제로 암호화해 올리고, 브라우저에서 WebCrypto 로 푼다.

암호가 두 종류인 이유 (수업용)
  교사용 — 문구형, 만료 없음. 열면 그 주 학생 코드가 화면에 나온다.
  학생용 — 8자리 숫자, 그 주 월요일 ~ 다음 월요일 7일만.
  본문은 임의의 내용키(CK)로 한 번 암호화하고, CK 를 암호마다 따로 감싼다.
  감싼 것들은 순서를 섞어 어느 것이 교사용인지 알 수 없다.
  기간은 암호문 '안에' 들어 있어 화면이나 코드를 고쳐도 넘길 수 없다.

  시크릿·기준일·접두어는 _weekly/secret.json 에 모아 두고 모든 도구가 함께 쓴다.
  그래서 어느 도구에서든 같은 8자리가 통하고, 다시 구워도 코드가 바뀌지 않는다.

주의: 평문 data/bank.js 는 .gitignore 에 있다. 절대 커밋하지 말 것.
      암호를 이 스크립트에 적어 두지 말 것 — 공개 저장소에 그대로 남는다.
"""
import io, os, json, gzip, base64, argparse, sys, secrets, subprocess, tempfile
from datetime import date
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "_weekly"))
import weekly                                   # 도구 공용 주간 코드
SRC = os.path.join(HERE, "data", "bank.js")
OUT = os.path.join(HERE, "bank.enc")
ITER = 200_000


def read_bank():
    """bank.js 는 window.GAS_* 에 값을 넣는다. node 에 window 가 없으므로 껍데기를 만들어 준다."""
    js = io.open(SRC, encoding="utf-8").read()
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write("var window = {};\n")
        f.write(js)
        f.write("\nprocess.stdout.write(JSON.stringify({built:window.GAS_BUILT,"
                "rounds:window.GAS_ROUNDS,exams:window.GAS_EXAMS,bank:window.GAS_BANK}));\n")
        tmp = f.name
    try:
        r = subprocess.run(["node", tmp], capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            raise SystemExit("node 평가 실패:\n" + r.stderr)
        return r.stdout
    finally:
        os.remove(tmp)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pw", help="교사용 암호(만료 없음). 생략하면 _weekly/secret.json 의 teacher_pw")
    a = ap.parse_args()

    if not os.path.exists(SRC):
        raise SystemExit("data/bank.js 가 없습니다 — 먼저 python build_bank.py 를 돌리세요")

    cfg = weekly.load()
    if not a.pw:
        a.pw = cfg.get("teacher_pw")
        if not a.pw:
            raise SystemExit("교사용 암호가 없습니다 — --pw 로 주거나 _weekly/secret.json 에 넣으세요")
    start = date.fromisoformat(cfg["epoch"])
    nweeks = cfg["weeks"]

    payload = read_bank()
    j = json.loads(payload)
    n_bank = len(j["bank"])
    n_ex = 0                                   # 기출 회차는 BANK 안의 아이디 목록이라 따로 세지 않는다
    raw = payload.encode("utf-8")
    gz = gzip.compress(raw, 9)

    # 1) 본문을 임의의 내용키(CK)로 한 번만 암호화
    CK = secrets.token_bytes(32)
    nonce = secrets.token_bytes(12)
    body = nonce + AESGCM(CK).encrypt(nonce, gz, None)   # nonce 를 앞에 붙여 한 덩어리로

    # 2) 암호마다 CK 를 감싼다 (salt 를 공유해 해제 시 PBKDF2 는 딱 1회)
    salt = secrets.token_bytes(16)
    MASTER = base64.b64decode(cfg["secret"])             # 도구 공용 — 새로 만들지 않는다

    def derive(p):
        return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32,
                          salt=salt, iterations=ITER).derive(p.encode("utf-8"))

    def wrap(p, info):
        iv = secrets.token_bytes(12)
        blob = AESGCM(derive(p)).encrypt(iv, json.dumps(info).encode("utf-8"), None)
        return {"iv": base64.b64encode(iv).decode(),
                "blob": base64.b64encode(blob).decode()}

    ck_b64 = base64.b64encode(CK).decode()
    keys = [wrap(a.pw, {"ck": ck_b64, "exp": None, "role": "teacher", "label": "교사용",
                        "ms": base64.b64encode(MASTER).decode(),
                        "epoch": start.isoformat(), "weeks": nweeks,
                        "prefix": cfg["prefix"]})]

    print("  키 감싸기 — 교사용 1개 + 학생용 %d주치 ..." % nweeks, end="", flush=True)
    sheet = weekly.weeks(cfg)
    for n, d0, d1, c in sheet:
        keys.append(wrap(c, {"ck": ck_b64, "nbf": d0.isoformat(), "exp": d1.isoformat(),
                             "role": "student", "label": d0.isoformat()}))
    # 학기 교사 코드(동료 선생님용) — 시크릿 없이 그 학기 학생 코드 표만 (_weekly/weekly.py, 작업지시-학기교사코드.md)
    sems = weekly.teacher_sems(cfg)
    for c, info in sems:
        keys.append(wrap(c, dict(info, ck=ck_b64)))
    print(" 완료 (+ 학기 교사 코드 %d학기)" % len(sems))
    secrets.SystemRandom().shuffle(keys)                 # 어느 것이 교사용인지 감춘다

    io.open(OUT, "w", encoding="utf-8").write(json.dumps({
        "v": 2, "cipher": "AES-GCM", "gz": True, "n": n_bank + n_ex,
        "kdf": {"name": "PBKDF2", "hash": "SHA-256", "iter": ITER,
                "salt": base64.b64encode(salt).decode()},
        "data": base64.b64encode(body).decode(),
        "keys": keys,
    }))

    cur = weekly.this_week(cfg)
    print("  문제은행 %d (+%d) = %d문항 · 원본 %dKB -> gzip %dKB -> bank.enc %dKB"
          % (n_bank, n_ex, n_bank + n_ex, len(raw) // 1024, len(gz) // 1024,
             os.path.getsize(OUT) // 1024))
    print("")
    print("  교사용 암호 : %s   (만료 없음)" % a.pw)
    print("  학생 코드   : %d주치  %s ~ %s  (도구 공용)" % (nweeks, start, sheet[-1][2]))
    if cur:
        print("  이번 주 코드: %s %s   (%s ~ %s)" % (cur[3][:4], cur[3][4:], cur[1], cur[2]))


if __name__ == "__main__":
    main()
