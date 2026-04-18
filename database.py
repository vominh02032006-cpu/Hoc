import sqlite3

DB = "learning.db"

def get_db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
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

def seed_questions():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) FROM questions")
    if c.fetchone()[0] > 0:
        conn.close()
        return

    questions = [
        # Tiếng Anh - Chia động từ
        ("english", "Verb Conjugation", 1,
         "She ___ to school every day.",
         "go", "goes", "going", "gone", "B",
         "Chủ ngữ 'She' (ngôi 3 số ít) cần thêm 's' vào động từ: goes."),
        ("english", "Verb Conjugation", 1,
         "They ___ football on weekends.",
         "plays", "play", "playing", "played", "B",
         "Chủ ngữ 'They' (số nhiều) dùng động từ nguyên thể: play."),
        ("english", "Verb Conjugation", 2,
         "He ___ his homework yesterday.",
         "do", "does", "did", "done", "C",
         "Câu ở thì quá khứ đơn, dùng 'did'."),
        ("english", "Verb Conjugation", 2,
         "We ___ TV when she called.",
         "watch", "watched", "were watching", "are watching", "C",
         "Hành động đang xảy ra khi có hành động khác xen vào: were watching (quá khứ tiếp diễn)."),

        # Tiếng Anh - Mạo từ
        ("english", "Articles", 1,
         "I have ___ dog.",
         "a", "an", "the", "no article", "A",
         "'dog' bắt đầu bằng phụ âm, dùng 'a'."),
        ("english", "Articles", 1,
         "She is ___ honest person.",
         "a", "an", "the", "no article", "B",
         "'honest' phát âm bắt đầu bằng nguyên âm /ɒ/, dùng 'an'."),

        # Toán - Phương trình bậc 1
        ("math", "Linear Equation", 1,
         "Giải phương trình: 2x + 4 = 10",
         "x = 2", "x = 3", "x = 4", "x = 7", "B",
         "2x = 10 - 4 = 6, vậy x = 3."),
        ("math", "Linear Equation", 1,
         "Giải phương trình: 3x - 6 = 9",
         "x = 1", "x = 3", "x = 5", "x = 7", "C",
         "3x = 9 + 6 = 15, vậy x = 5."),
        ("math", "Linear Equation", 2,
         "Giải phương trình: 5x + 3 = 2x + 12",
         "x = 2", "x = 3", "x = 4", "x = 5", "B",
         "5x - 2x = 12 - 3 → 3x = 9 → x = 3."),

        # Toán - Phân số
        ("math", "Fractions", 1,
         "Tính: 1/2 + 1/3 = ?",
         "2/5", "2/6", "5/6", "3/5", "C",
         "Quy đồng mẫu số: 3/6 + 2/6 = 5/6."),
        ("math", "Fractions", 1,
         "Tính: 3/4 - 1/4 = ?",
         "2/4", "1/2", "Cả A và B đều đúng", "3/8", "C",
         "3/4 - 1/4 = 2/4 = 1/2, cả hai cách viết đều đúng."),
        ("math", "Fractions", 2,
         "Tính: 2/3 × 3/4 = ?",
         "6/12", "1/2", "Cả A và B đều đúng", "5/7", "C",
         "2/3 × 3/4 = 6/12 = 1/2."),
    ]

    c.executemany("""INSERT INTO questions
        (subject, topic, level, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation)
        VALUES (?,?,?,?,?,?,?,?,?,?)""", questions)

    # Tạo tài khoản mẫu
    c.execute("INSERT OR IGNORE INTO users (username, password, role, full_name) VALUES (?,?,?,?)",
              ("teacher1", "teacher123", "teacher", "Giáo viên Nguyễn Văn A"))
    c.execute("INSERT OR IGNORE INTO users (username, password, role, full_name) VALUES (?,?,?,?)",
              ("student1", "student123", "student", "Học sinh Trần Thị B"))

    conn.commit()
    conn.close()
