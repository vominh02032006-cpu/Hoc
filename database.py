"""
database.py
- Local (không có DATABASE_URL): dùng SQLite
- Render (có DATABASE_URL):       dùng PostgreSQL
Dữ liệu chỉ mất khi giáo viên chủ động xóa.
"""
import os
from dotenv import load_dotenv
load_dotenv()

_DB_URL = os.environ.get("DATABASE_URL", "")
# Render trả về postgres://, psycopg2 cần postgresql://
if _DB_URL.startswith("postgres://"):
    _DB_URL = _DB_URL.replace("postgres://", "postgresql://", 1)

USE_PG = bool(_DB_URL)   # True = PostgreSQL, False = SQLite


# ─────────────────────────────────────────────────────────────────────────────
#  Lớp Row dùng chung — cho phép truy cập bằng row["col"] trên cả 2 DB
# ─────────────────────────────────────────────────────────────────────────────
class Row(dict):
    pass


def _to_row(cursor, raw):
    if raw is None:
        return None
    cols = [d[0] for d in cursor.description]
    return Row(zip(cols, raw))


def _to_rows(cursor, raws):
    cols = [d[0] for d in cursor.description]
    return [Row(zip(cols, r)) for r in raws]


# ─────────────────────────────────────────────────────────────────────────────
#  Lớp DB — giao diện duy nhất mà app.py dùng
# ─────────────────────────────────────────────────────────────────────────────
class _PGCursor:
    def __init__(self, cur):
        self._c = cur

    def fetchone(self):
        return _to_row(self._c, self._c.fetchone())

    def fetchall(self):
        return _to_rows(self._c, self._c.fetchall())

    # cho phép đọc rowcount, lastrowid, v.v.
    def __getattr__(self, name):
        return getattr(self._c, name)


class _DB:
    def __init__(self, conn):
        self._conn = conn

    def execute(self, sql, params=()):
        if USE_PG:
            sql = sql.replace("?", "%s")
        cur = self._conn.cursor()
        cur.execute(sql, params)
        if USE_PG:
            return _PGCursor(cur)
        return cur          # sqlite3.Cursor đã có row_factory

    def executemany(self, sql, data):
        if USE_PG:
            sql = sql.replace("?", "%s")
        cur = self._conn.cursor()
        cur.executemany(sql, data)

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


def get_db() -> _DB:
    if USE_PG:
        import psycopg2
        conn = psycopg2.connect(_DB_URL)
        return _DB(conn)
    else:
        import sqlite3
        conn = sqlite3.connect("learning.db")
        conn.row_factory = sqlite3.Row
        return _DB(conn)


# ─────────────────────────────────────────────────────────────────────────────
#  Khởi tạo schema
# ─────────────────────────────────────────────────────────────────────────────
def init_db():
    if USE_PG:
        import psycopg2
        conn = psycopg2.connect(_DB_URL)
        conn.autocommit = True
        c = conn.cursor()

        c.execute("""CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            full_name TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS questions (
            id SERIAL PRIMARY KEY,
            subject TEXT NOT NULL,
            topic TEXT NOT NULL,
            level INTEGER DEFAULT 1,
            question_text TEXT NOT NULL,
            option_a TEXT, option_b TEXT, option_c TEXT, option_d TEXT,
            correct_answer TEXT NOT NULL,
            explanation TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS results (
            id SERIAL PRIMARY KEY,
            student_id INTEGER NOT NULL REFERENCES users(id),
            question_id INTEGER NOT NULL REFERENCES questions(id),
            student_answer TEXT,
            is_correct INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS progress (
            id SERIAL PRIMARY KEY,
            student_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            topic TEXT NOT NULL,
            correct_count INTEGER DEFAULT 0,
            wrong_count INTEGER DEFAULT 0,
            level INTEGER DEFAULT 1,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(student_id, subject, topic)
        )""")
        conn.close()

    else:
        import sqlite3
        conn = sqlite3.connect("learning.db")
        c = conn.cursor()

        c.execute("""CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            full_name TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            topic TEXT NOT NULL,
            level INTEGER DEFAULT 1,
            question_text TEXT NOT NULL,
            option_a TEXT, option_b TEXT, option_c TEXT, option_d TEXT,
            correct_answer TEXT NOT NULL,
            explanation TEXT
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            student_answer TEXT,
            is_correct INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(student_id) REFERENCES users(id),
            FOREIGN KEY(question_id) REFERENCES questions(id)
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            topic TEXT NOT NULL,
            correct_count INTEGER DEFAULT 0,
            wrong_count INTEGER DEFAULT 0,
            level INTEGER DEFAULT 1,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(student_id, subject, topic)
        )""")
        conn.commit()
        conn.close()


# ─────────────────────────────────────────────────────────────────────────────
#  Dữ liệu mẫu
# ─────────────────────────────────────────────────────────────────────────────
def seed_questions():
    db = get_db()
    row = db.execute("SELECT COUNT(*) as cnt FROM questions").fetchone()
    cnt = row["cnt"] if row else 0
    if cnt > 0:
        db.close()
        return

    questions = [
        ("english", "Verb Conjugation", 1,
         "She ___ to school every day.",
         "go", "goes", "going", "gone", "B",
         "Chủ ngữ 'She' (ngôi 3 số ít) cần thêm 's': goes."),
        ("english", "Verb Conjugation", 1,
         "They ___ football on weekends.",
         "plays", "play", "playing", "played", "B",
         "Chủ ngữ 'They' (số nhiều) dùng động từ nguyên thể: play."),
        ("english", "Verb Conjugation", 2,
         "He ___ his homework yesterday.",
         "do", "does", "did", "done", "C",
         "Thì quá khứ đơn: did."),
        ("english", "Verb Conjugation", 2,
         "We ___ TV when she called.",
         "watch", "watched", "were watching", "are watching", "C",
         "Hành động đang xảy ra khi có hành động khác xen vào: were watching."),
        ("english", "Articles", 1,
         "I have ___ dog.",
         "a", "an", "the", "no article", "A",
         "'dog' bắt đầu bằng phụ âm, dùng 'a'."),
        ("english", "Articles", 1,
         "She is ___ honest person.",
         "a", "an", "the", "no article", "B",
         "'honest' phát âm bắt đầu bằng nguyên âm, dùng 'an'."),
        ("math", "Linear Equation", 1,
         "Giải phương trình: 2x + 4 = 10",
         "x = 2", "x = 3", "x = 4", "x = 7", "B",
         "2x = 6, x = 3."),
        ("math", "Linear Equation", 1,
         "Giải phương trình: 3x - 6 = 9",
         "x = 1", "x = 3", "x = 5", "x = 7", "C",
         "3x = 15, x = 5."),
        ("math", "Linear Equation", 2,
         "Giải phương trình: 5x + 3 = 2x + 12",
         "x = 2", "x = 3", "x = 4", "x = 5", "B",
         "3x = 9, x = 3."),
        ("math", "Fractions", 1,
         "Tính: 1/2 + 1/3 = ?",
         "2/5", "2/6", "5/6", "3/5", "C",
         "Quy đồng: 3/6 + 2/6 = 5/6."),
        ("math", "Fractions", 1,
         "Tính: 3/4 - 1/4 = ?",
         "2/4", "1/2", "Cả A và B đều đúng", "3/8", "C",
         "3/4 - 1/4 = 2/4 = 1/2."),
        ("math", "Fractions", 2,
         "Tính: 2/3 × 3/4 = ?",
         "6/12", "1/2", "Cả A và B đều đúng", "5/7", "C",
         "2/3 × 3/4 = 6/12 = 1/2."),
    ]

    db.executemany("""INSERT INTO questions
        (subject, topic, level, question_text,
         option_a, option_b, option_c, option_d, correct_answer, explanation)
        VALUES (?,?,?,?,?,?,?,?,?,?)""", questions)

    if USE_PG:
        db.execute("INSERT INTO users (username,password,role,full_name) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",
                   ("teacher1", "teacher123", "teacher", "Giáo viên Nguyễn Văn A"))
        db.execute("INSERT INTO users (username,password,role,full_name) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",
                   ("student1", "student123", "student", "Học sinh Trần Thị B"))
    else:
        db.execute("INSERT OR IGNORE INTO users (username,password,role,full_name) VALUES (?,?,?,?)",
                   ("teacher1", "teacher123", "teacher", "Giáo viên Nguyễn Văn A"))
        db.execute("INSERT OR IGNORE INTO users (username,password,role,full_name) VALUES (?,?,?,?)",
                   ("student1", "student123", "student", "Học sinh Trần Thị B"))

    db.commit()
    db.close()
