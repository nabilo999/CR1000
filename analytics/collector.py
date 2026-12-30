"""Loopback-only CR1000 analytics. No client-supplied timestamps or free text."""
import hashlib
import json
import re
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

DB = "/var/lib/cr1000-stats/data.sqlite3"
TABS = ("all", "birthday", "stats", "trophies", "arcade", "about")
SITES = ("https://cr1000.me", "https://www.cr1000.me")
DAY = 86400


def connect(path=DB):
    db = sqlite3.connect(path, timeout=3)
    db.executescript("""
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=NORMAL;
    PRAGMA journal_size_limit=8388608;
    PRAGMA max_page_count=262144;
    CREATE TABLE IF NOT EXISTS activity(
      day INTEGER, visitor BLOB, last INTEGER, sessions INTEGER, revisit INTEGER, fresh INTEGER,
      PRIMARY KEY(day,visitor)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS recent ON activity(visitor,day DESC);
    CREATE TABLE IF NOT EXISTS tabs(
      day INTEGER, visitor BLOB, tab TEXT, engaged INTEGER, ms INTEGER, plays INTEGER, failures INTEGER,
      PRIMARY KEY(day,visitor,tab)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS goals(
      day INTEGER, goal INTEGER, plays INTEGER, PRIMARY KEY(day,goal)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS checks(
      ts INTEGER, target TEXT, ok INTEGER, ms INTEGER, PRIMARY KEY(ts,target)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS history(day INTEGER PRIMARY KEY, summary TEXT);
    """)
    return db


def record(db, event, now):
    if type(event) is not dict or event.keys() not in (
        {'id','tab','engaged','ms'}, {'id','tab','engaged','ms','outcome','goal'}
    ):
        raise ValueError()
    token, tab, ms, engaged = (event[k] for k in ('id','tab','ms','engaged'))
    outcome, goal = event.get('outcome'), event.get('goal', 0)
    if (type(token) is not str or not re.fullmatch('[0-9a-f]{32}', token)
        or tab not in TABS or type(engaged) is not bool or type(ms) is not int or not 0 <= ms <= 60000
        or type(goal) is not int or not 0 <= goal <= 9999
        or ('outcome' in event and outcome not in ('play','fail'))):
        raise ValueError()
    visitor = hashlib.sha256(token.encode()).digest()[:16]
    day = now // DAY
    with db:
        last = db.execute("SELECT last FROM activity WHERE visitor=? ORDER BY day DESC LIMIT 1",
                          (visitor,)).fetchone()
        session = last is None or now - last[0] >= 1800
        returning = last is not None and session
        db.execute("""INSERT INTO activity VALUES(?,?,?,?,?,?) ON CONFLICT(day,visitor) DO UPDATE SET
            last=excluded.last, sessions=sessions+excluded.sessions,
            revisit=max(revisit,excluded.revisit)""", (day, visitor, now, session, returning, last is None))
        db.execute("""INSERT INTO tabs VALUES(?,?,?,?,?,?,?) ON CONFLICT(day,visitor,tab) DO UPDATE SET
            engaged=max(engaged,excluded.engaged), ms=ms+excluded.ms,
            plays=plays+excluded.plays, failures=failures+excluded.failures""",
                   (day, visitor, tab, engaged, ms, outcome == 'play', outcome == 'fail'))
        if goal and outcome == 'play':
            db.execute("""INSERT INTO goals VALUES(?,?,1) ON CONFLICT(day,goal)
                DO UPDATE SET plays=plays+1""", (day, goal))


def purge(db, today):
    with db:
        for table in ('tabs','activity','goals'):
            db.execute(f"DELETE FROM {table} WHERE day < ?", (today-89,))
        db.execute("DELETE FROM checks WHERE ts < ?", ((today-89)*DAY,))


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        origin = self.headers.get("Origin")
        if self.path != "/usage" or origin not in SITES:
            return self.send_error(403)
        if self.headers.get_content_type() != "text/plain":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 1 <= size <= 384:
                return self.send_error(413)
            event = json.loads(self.rfile.read(size).decode('ascii'))
            record(self.server.db, event, int(time.time()))
        except (ValueError, RecursionError, OverflowError):
            return self.send_error(400)
        except sqlite3.Error:
            return self.send_error(503)
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", 8792), Handler)
    server.db = connect()
    server.serve_forever()
