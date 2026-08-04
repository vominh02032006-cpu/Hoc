from flask import Flask, render_template, request, redirect, url_for, session, jsonify
from database import init_db, seed_questions, get_db
import os
import io
import csv
import json
import requests as http_requests
from dotenv import load_dotenv

try:
    import openpyxl
    EXCEL_SUPPORT = True
except ImportError:
    EXCEL_SUPPORT = False

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "edusmart-secret-2024")

# ── Cấu hình AI providers ────────────────────────────────────────────────────
GROQ_API_KEY   = os.environ.get("GROQ_API_KEY", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")

GROQ_MODEL_EXPLAIN  = "llama-3.3-70b-versatile"
GROQ_MODEL_PRACTICE = "llama-3.1-8b-instant"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
OPENAI_URL = "https://api.openai.com/v1/chat/completions"


def groq_chat(model, messages, max_tokens=500, temperature=0.7):
    """Gọi Groq API bằng requests thuần."""
    r = http_requests.post(
        GROQ_URL,
        headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
        json={"model": model, "messages": messages, "max_tokens": max_tokens, "temperature": temperature},
        timeout=25
    )
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def openai_chat(messages, max_tokens=500, temperature=0.7):
    """Gọi OpenAI API bằng requests thuần."""
    r = http_requests.post(
        OPENAI_URL,
        headers={"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"},
        json={"model": "gpt-4o-mini", "messages": messages, "max_tokens": max_tokens, "temperature": temperature},
        timeout=25
    )
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def get_ai_provider():
    if OPENAI_API_KEY:
        return "openai"
    if GROQ_API_KEY:
        return "groq"
    return None

# Khởi tạo DB ngay khi app load (cần cho gunicorn/Render)
init_db()
seed_questions()

# ─── Auth ────────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    if "user_id" in session:
        return redirect(url_for("dashboard"))
    return redirect(url_for("login"))

@app.route("/login", methods=["GET", "POST"])
def login():
    error = None
    if request.method == "POST":
        username = request.form["username"]
        password = request.form["password"]
        db = get_db()
        user = db.execute("SELECT * FROM users WHERE username=? AND password=?",
                          (username, password)).fetchone()
        db.close()
        if user:
            session["user_id"] = user["id"]
            session["username"] = user["username"]
            session["role"] = user["role"]
            session["full_name"] = user["full_name"]
            return redirect(url_for("dashboard"))
        error = "Sai tên đăng nhập hoặc mật khẩu."
    return render_template("login.html", error=error)

@app.route("/register", methods=["GET", "POST"])
def register():
    error = None
    if request.method == "POST":
        username = request.form["username"]
        password = request.form["password"]
        full_name = request.form["full_name"]
        role = request.form.get("role", "student")
        db = get_db()
        try:
            db.execute("INSERT INTO users (username, password, role, full_name) VALUES (?,?,?,?)",
                       (username, password, role, full_name))
            db.commit()
            db.close()
            return redirect(url_for("login"))
        except Exception:
            db.close()
            error = "Tên đăng nhập đã tồn tại."
    return render_template("register.html", error=error)

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

# ─── Dashboard ───────────────────────────────────────────────────────────────

@app.route("/dashboard")
def dashboard():
    if "user_id" not in session:
        return redirect(url_for("login"))
    if session["role"] == "teacher":
        return redirect(url_for("teacher_dashboard"))
    return redirect(url_for("student_dashboard"))

@app.route("/student")
def student_dashboard():
    if "user_id" not in session or session["role"] != "student":
        return redirect(url_for("login"))
    db = get_db()
    progress = db.execute(
        "SELECT * FROM progress WHERE student_id=? ORDER BY subject, topic",
        (session["user_id"],)).fetchall()
    recent = db.execute("""
        SELECT r.*, q.question_text, q.subject, q.topic, q.correct_answer
        FROM results r JOIN questions q ON r.question_id = q.id
        WHERE r.student_id=? ORDER BY r.created_at DESC LIMIT 10
    """, (session["user_id"],)).fetchall()
    db.close()
    return render_template("student_dashboard.html", progress=progress, recent=recent)

@app.route("/teacher")
def teacher_dashboard():
    if "user_id" not in session or session["role"] != "teacher":
        return redirect(url_for("login"))
    db = get_db()
    students = db.execute("SELECT * FROM users WHERE role='student'").fetchall()
    student_data = []
    for s in students:
        prog = db.execute(
            "SELECT * FROM progress WHERE student_id=?", (s["id"],)).fetchall()
        # Thống kê nhanh
        total_correct = sum(p["correct_count"] for p in prog)
        total_wrong = sum(p["wrong_count"] for p in prog)
        student_data.append({"student": s, "progress": prog,
                              "total_correct": total_correct, "total_wrong": total_wrong})
    db.close()
    return render_template("teacher_dashboard.html", student_data=student_data)

@app.route("/teacher/student/<int:student_id>")
def student_detail(student_id):
    if "user_id" not in session or session["role"] != "teacher":
        return redirect(url_for("login"))
    db = get_db()
    student = db.execute("SELECT * FROM users WHERE id=?", (student_id,)).fetchone()
    if not student:
        return redirect(url_for("teacher_dashboard"))
    progress = db.execute(
        "SELECT * FROM progress WHERE student_id=? ORDER BY subject, topic", (student_id,)).fetchall()
    results = db.execute("""
        SELECT r.*, q.question_text, q.subject, q.topic, q.correct_answer,
               q.option_a, q.option_b, q.option_c, q.option_d, q.explanation
        FROM results r JOIN questions q ON r.question_id = q.id
        WHERE r.student_id=? ORDER BY r.created_at DESC
    """, (student_id,)).fetchall()
    db.close()
    return render_template("student_detail.html", student=student, progress=progress, results=results)

# ─── Quiz ────────────────────────────────────────────────────────────────────

@app.route("/quiz")
def quiz():
    if "user_id" not in session or session["role"] != "student":
        return redirect(url_for("login"))
    subject = request.args.get("subject", "math")
    db = get_db()

    # Lấy tiến độ để xác định level
    progress_map = {}
    rows = db.execute(
        "SELECT topic, level, wrong_count, correct_count FROM progress WHERE student_id=? AND subject=?",
        (session["user_id"], subject)).fetchall()
    for r in rows:
        progress_map[r["topic"]] = r

    # Ưu tiên chủ đề yếu (sai > 60%) hoặc chưa học
    questions = db.execute(
        "SELECT * FROM questions WHERE subject=? ORDER BY topic, level", (subject,)).fetchall()

    # Chọn tối đa 5 câu, ưu tiên chủ đề yếu
    selected = []
    seen_topics = set()
    for q in questions:
        t = q["topic"]
        p = progress_map.get(t)
        if p:
            total = p["correct_count"] + p["wrong_count"]
            wrong_rate = p["wrong_count"] / total if total > 0 else 0
            # Bỏ qua nếu đúng > 80% và level đã cao
            if wrong_rate < 0.2 and p["level"] >= 2:
                continue
        if len(selected) < 5:
            selected.append(q)
    if not selected:
        selected = list(questions[:5])

    db.close()
    return render_template("quiz.html", questions=selected, subject=subject)

@app.route("/submit_quiz", methods=["POST"])
def submit_quiz():
    if "user_id" not in session:
        return redirect(url_for("login"))
    data = request.form
    db = get_db()
    errors = []
    correct_count = 0

    question_ids = data.getlist("question_id")
    recommendations = []  # Gợi ý học tập từ thuật toán

    for qid in question_ids:
        answer = data.get(f"answer_{qid}", "")
        q = db.execute("SELECT * FROM questions WHERE id=?", (qid,)).fetchone()
        if not q:
            continue
        is_correct = 1 if answer.upper() == q["correct_answer"].upper() else 0
        if is_correct:
            correct_count += 1
        else:
            errors.append({
                "question": q["question_text"],
                "your_answer": answer,
                "correct_answer": q["correct_answer"],
                "explanation": q["explanation"],
                "topic": q["topic"],
                "subject": q["subject"],
                "question_id": qid
            })
        db.execute("""INSERT INTO results (student_id, question_id, student_answer, is_correct)
                      VALUES (?,?,?,?)""", (session["user_id"], qid, answer, is_correct))

        # Cập nhật progress + thuật toán phân tích
        existing = db.execute(
            "SELECT * FROM progress WHERE student_id=? AND subject=? AND topic=?",
            (session["user_id"], q["subject"], q["topic"])).fetchone()
        if existing:
            new_correct = existing["correct_count"] + is_correct
            new_wrong = existing["wrong_count"] + (1 - is_correct)
            total = new_correct + new_wrong
            wrong_rate = new_wrong / total if total > 0 else 0
            new_level = existing["level"]
            old_level = existing["level"]

            if wrong_rate > 0.6:
                new_level = max(1, existing["level"] - 1)
                recommendations.append({
                    "topic": q["topic"],
                    "subject": q["subject"],
                    "type": "weak",
                    "msg": f"Bạn sai hơn 60% chủ đề '{q['topic']}' — hệ thống sẽ ưu tiên ôn lại phần cơ bản.",
                    "level_change": f"Cấp độ: {old_level} → {new_level}" if new_level != old_level else None
                })
            elif new_correct / total > 0.8:
                new_level = min(3, existing["level"] + 1)
                if new_level != old_level:
                    recommendations.append({
                        "topic": q["topic"],
                        "subject": q["subject"],
                        "type": "levelup",
                        "msg": f"Xuất sắc! Bạn đã thành thạo '{q['topic']}' — nâng lên cấp độ cao hơn.",
                        "level_change": f"Cấp độ: {old_level} → {new_level}"
                    })

            db.execute("""UPDATE progress SET correct_count=?, wrong_count=?, level=?, updated_at=CURRENT_TIMESTAMP
                          WHERE student_id=? AND subject=? AND topic=?""",
                       (new_correct, new_wrong, new_level,
                        session["user_id"], q["subject"], q["topic"]))
        else:
            db.execute("""INSERT INTO progress (student_id, subject, topic, correct_count, wrong_count, level)
                          VALUES (?,?,?,?,?,1)""",
                       (session["user_id"], q["subject"], q["topic"], is_correct, 1 - is_correct))

    # Loại bỏ gợi ý trùng chủ đề
    seen = set()
    unique_recs = []
    for r in recommendations:
        key = (r["topic"], r["type"])
        if key not in seen:
            seen.add(key)
            unique_recs.append(r)

    db.commit()
    db.close()
    total = len(question_ids)
    session["last_errors"] = errors
    session["last_score"] = {"correct": correct_count, "total": total}
    session["last_recommendations"] = unique_recs
    return redirect(url_for("result"))

@app.route("/result")
def result():
    if "user_id" not in session:
        return redirect(url_for("login"))
    errors = session.get("last_errors", [])
    score = session.get("last_score", {"correct": 0, "total": 0})
    recommendations = session.get("last_recommendations", [])
    return render_template("result.html", errors=errors, score=score, recommendations=recommendations)

# ─── GPT API ─────────────────────────────────────────────────────────────────

def call_ai_explain(prompt):
    """Giải thích lỗi sai — ưu tiên OpenAI, fallback Groq 70B."""
    errors = []
    if OPENAI_API_KEY:
        try:
            text = openai_chat([{"role": "user", "content": prompt}], max_tokens=500)
            return text, "OpenAI GPT-4o mini"
        except Exception as e:
            errors.append(f"OpenAI: {e}")
    if GROQ_API_KEY:
        try:
            text = groq_chat(GROQ_MODEL_EXPLAIN, [{"role": "user", "content": prompt}], max_tokens=500)
            return text, f"Groq {GROQ_MODEL_EXPLAIN}"
        except Exception as e:
            errors.append(f"Groq: {e}")
    raise Exception("AI không phản hồi: " + " | ".join(errors))


def call_ai_practice(prompt):
    """Tạo bài tập — ưu tiên Groq (nhanh), fallback OpenAI."""
    errors = []
    if GROQ_API_KEY:
        try:
            return groq_chat(GROQ_MODEL_PRACTICE, [{"role": "user", "content": prompt}], max_tokens=900)
        except Exception as e:
            errors.append(f"Groq: {e}")
    if OPENAI_API_KEY:
        try:
            return openai_chat([{"role": "user", "content": prompt}], max_tokens=900)
        except Exception as e:
            errors.append(f"OpenAI: {e}")
    raise Exception("AI không phản hồi: " + " | ".join(errors))


def clean_json_text(text):
    """Làm sạch JSON trả về từ AI (bỏ markdown code block nếu có)."""
    text = text.strip()
    if text.startswith("```"):
        parts = text.split("```")
        # lấy phần giữa hai ```
        text = parts[1] if len(parts) >= 2 else parts[0]
        if text.startswith("json"):
            text = text[4:]
    return text.strip()


@app.route("/api/ai_status", methods=["GET"])
def ai_status():
    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    providers = []
    if OPENAI_API_KEY:
        providers.append({"name": "OpenAI GPT-4o mini", "status": "configured", "role": "explain"})
    if GROQ_API_KEY:
        providers.append({"name": f"Groq {GROQ_MODEL_EXPLAIN}", "status": "configured", "role": "explain (fallback)"})
        providers.append({"name": f"Groq {GROQ_MODEL_PRACTICE}", "status": "configured", "role": "practice"})
    return jsonify({"providers": providers, "active": len(providers) > 0})


@app.route("/api/gpt_explain", methods=["POST"])
def gpt_explain():
    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    if not GROQ_API_KEY and not OPENAI_API_KEY:
        return jsonify({"error": "Chưa cấu hình AI API Key"}), 400

    data = request.json
    question     = data.get("question", "")
    your_answer  = data.get("your_answer", "")
    correct_answer = data.get("correct_answer", "")
    topic        = data.get("topic", "")

    prompt = f"""Bạn là giáo viên thân thiện, chuyên giải thích lỗi sai cho học sinh.

Câu hỏi: {question}
Đáp án học sinh chọn: {your_answer}
Đáp án đúng: {correct_answer}
Chủ đề: {topic}

Hãy trả lời bằng tiếng Việt, rõ ràng, dễ hiểu theo 3 phần:
1. ❌ Tại sao đáp án "{your_answer}" sai
2. ✅ Tại sao đáp án "{correct_answer}" đúng
3. 💡 Mẹo nhớ hoặc quy tắc quan trọng cần ghi nhớ"""

    try:
        explanation, provider = call_ai_explain(prompt)
        return jsonify({"explanation": explanation, "provider": provider})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gpt_practice", methods=["POST"])
def gpt_practice():
    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    if not GROQ_API_KEY and not OPENAI_API_KEY:
        return jsonify({"error": "Chưa cấu hình AI API Key"}), 400

    data = request.json
    topic   = data.get("topic", "")
    subject = data.get("subject", "")
    subject_name = "Toán" if subject == "math" else "Tiếng Anh"

    prompt = f"""Tạo 3 câu hỏi trắc nghiệm (4 lựa chọn A/B/C/D) về chủ đề "{topic}" môn {subject_name}.
Trả về JSON thuần (không markdown, không ```):
[
  {{
    "question": "...",
    "A": "...", "B": "...", "C": "...", "D": "...",
    "answer": "A",
    "explain": "Giải thích tại sao đáp án đúng..."
  }}
]"""

    try:
        text = call_ai_practice(prompt)
        questions = json.loads(clean_json_text(text))
        return jsonify({"questions": questions})
    except json.JSONDecodeError:
        return jsonify({"error": "AI trả về định dạng không hợp lệ. Vui lòng thử lại."}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ─── Teacher: thêm câu hỏi ───────────────────────────────────────────────────

@app.route("/teacher/add_question", methods=["GET", "POST"])
def add_question():
    if "user_id" not in session or session["role"] != "teacher":
        return redirect(url_for("login"))
    msg = None
    if request.method == "POST":
        f = request.form
        db = get_db()
        db.execute("""INSERT INTO questions
            (subject, topic, level, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation)
            VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (f["subject"], f["topic"], int(f["level"]), f["question_text"],
             f["option_a"], f["option_b"], f["option_c"], f["option_d"],
             f["correct_answer"], f["explanation"]))
        db.commit()
        db.close()
        msg = "Đã thêm câu hỏi thành công!"
    return render_template("add_question.html", msg=msg)


@app.route("/teacher/import_questions", methods=["POST"])
def import_questions():
    """Import nhiều câu hỏi từ file Excel (.xlsx) hoặc CSV."""
    if "user_id" not in session or session["role"] != "teacher":
        return redirect(url_for("login"))

    file = request.files.get("import_file")
    if not file or file.filename == "":
        return render_template("add_question.html", msg=None,
                               import_error="Vui lòng chọn file để upload.")

    filename = file.filename.lower()
    rows = []
    error = None

    try:
        if filename.endswith(".csv"):
            # Đọc CSV
            content = file.read().decode("utf-8-sig")  # utf-8-sig để bỏ BOM
            reader = csv.DictReader(io.StringIO(content))
            rows = list(reader)

        elif filename.endswith(".xlsx") or filename.endswith(".xls"):
            if not EXCEL_SUPPORT:
                return render_template("add_question.html", msg=None,
                                       import_error="Cần cài openpyxl: pip install openpyxl")
            wb = openpyxl.load_workbook(io.BytesIO(file.read()))
            ws = wb.active
            headers = [str(c.value).strip() if c.value else "" for c in next(ws.iter_rows(min_row=1, max_row=1))]
            for row in ws.iter_rows(min_row=2, values_only=True):
                rows.append(dict(zip(headers, [str(v).strip() if v is not None else "" for v in row])))
        else:
            return render_template("add_question.html", msg=None,
                                   import_error="Chỉ hỗ trợ file .xlsx hoặc .csv")
    except Exception as e:
        return render_template("add_question.html", msg=None,
                               import_error=f"Lỗi đọc file: {e}")

    # Các tên cột hợp lệ (hỗ trợ cả tiếng Anh và tiếng Việt)
    COL_MAP = {
        "subject":        ["subject", "môn", "mon"],
        "topic":          ["topic", "chủ đề", "chu de", "chude"],
        "level":          ["level", "cấp độ", "cap do"],
        "question_text":  ["question_text", "question", "câu hỏi", "cau hoi"],
        "option_a":       ["option_a", "a", "đáp án a", "dap an a"],
        "option_b":       ["option_b", "b", "đáp án b", "dap an b"],
        "option_c":       ["option_c", "c", "đáp án c", "dap an c"],
        "option_d":       ["option_d", "d", "đáp án d", "dap an d"],
        "correct_answer": ["correct_answer", "correct", "đáp án đúng", "dap an dung", "answer"],
        "explanation":    ["explanation", "giải thích", "giai thich"],
    }

    def find_col(row_keys, field):
        row_keys_lower = [k.lower().strip() for k in row_keys]
        for alias in COL_MAP[field]:
            if alias in row_keys_lower:
                idx = row_keys_lower.index(alias)
                return list(row_keys)[idx]
        return None

    inserted = 0
    skipped  = 0
    skip_reasons = []
    db = get_db()

    for i, row in enumerate(rows, start=2):
        if not any(v for v in row.values()):
            continue  # bỏ qua dòng trống

        def get(field, default=""):
            col = find_col(row.keys(), field)
            return str(row[col]).strip() if col and row.get(col) else default

        subject  = get("subject", "math").lower()
        topic    = get("topic")
        level    = get("level", "1")
        q_text   = get("question_text")
        opt_a    = get("option_a")
        opt_b    = get("option_b")
        opt_c    = get("option_c")
        opt_d    = get("option_d")
        correct  = get("correct_answer").upper()
        explain  = get("explanation")

        # Kiểm tra bắt buộc
        if not q_text:
            skipped += 1
            skip_reasons.append(f"Dòng {i}: thiếu nội dung câu hỏi")
            continue
        if correct not in ("A", "B", "C", "D"):
            skipped += 1
            skip_reasons.append(f"Dòng {i}: đáp án đúng phải là A/B/C/D (nhận được: '{correct}')")
            continue

        try:
            level_int = int(float(level)) if level else 1
            level_int = max(1, min(3, level_int))
        except ValueError:
            level_int = 1

        if subject not in ("math", "english"):
            subject = "math" if "to" in subject or "math" in subject else "english"

        try:
            db.execute("""INSERT INTO questions
                (subject, topic, level, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation)
                VALUES (?,?,?,?,?,?,?,?,?,?)""",
                (subject, topic, level_int, q_text, opt_a, opt_b, opt_c, opt_d, correct, explain))
            inserted += 1
        except Exception as e:
            skipped += 1
            skip_reasons.append(f"Dòng {i}: lỗi DB — {e}")

    db.commit()
    db.close()

    msg = f"✅ Đã import thành công {inserted} câu hỏi!"
    if skipped:
        msg += f" ({skipped} dòng bỏ qua)"

    return render_template("add_question.html", msg=msg,
                           import_error=None,
                           skip_reasons=skip_reasons[:10])  # hiện tối đa 10 lý do

@app.route("/teacher/download_template")
def download_template():
    """Trả về file Excel mẫu để giáo viên điền câu hỏi."""
    if "user_id" not in session or session["role"] != "teacher":
        return redirect(url_for("login"))

    from flask import send_file
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Questions"

    headers = ["subject", "topic", "level", "question_text", "A", "B", "C", "D", "correct_answer", "explanation"]
    hdr_fill  = PatternFill("solid", fgColor="4F46E5")
    hdr_font  = Font(bold=True, color="FFFFFF", size=11)
    hdr_align = Alignment(horizontal="center", vertical="center", wrap_text=True)
    thin      = Side(style="thin")
    border    = Border(left=thin, right=thin, top=thin, bottom=thin)

    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=h)
        cell.fill, cell.font, cell.alignment, cell.border = hdr_fill, hdr_font, hdr_align, border

    samples = [
        ("math",    "Phương trình bậc 1", 1, "Giải phương trình: 2x + 4 = 10",
         "x = 2", "x = 3", "x = 4", "x = 7", "B", "2x = 6 → x = 3"),
        ("english", "Verb Conjugation",   1, "She ___ to school every day.",
         "go", "goes", "going", "gone", "B", "She (ngôi 3 số ít) → goes"),
        ("math",    "Fractions",          2, "Tính: 1/2 + 1/3 = ?",
         "2/5", "2/6", "5/6", "3/5", "C", "Quy đồng: 3/6 + 2/6 = 5/6"),
        ("english", "Articles",           1, "She is ___ honest person.",
         "a", "an", "the", "no article", "B", "'honest' phát âm bắt đầu bằng nguyên âm → an"),
    ]
    even_fill = PatternFill("solid", fgColor="F0F0FF")
    for r_idx, row in enumerate(samples, 2):
        for c_idx, val in enumerate(row, 1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            cell.border = border
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            if r_idx % 2 == 0:
                cell.fill = even_fill

    col_widths = [12, 22, 8, 45, 18, 18, 18, 18, 15, 35]
    for i, w in enumerate(col_widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.row_dimensions[1].height = 30

    # Sheet hướng dẫn
    ws2 = wb.create_sheet("Hướng dẫn")
    guide = [
        ("Cột", "Giá trị hợp lệ", "Bắt buộc"),
        ("subject",        "math hoặc english",                          "✅"),
        ("topic",          "Tên chủ đề (tự do đặt)",                    "✅"),
        ("level",          "1 = Cơ bản / 2 = Trung bình / 3 = Nâng cao","❌ (mặc định 1)"),
        ("question_text",  "Nội dung câu hỏi",                           "✅"),
        ("A · B · C · D",  "Nội dung 4 đáp án",                         "✅"),
        ("correct_answer", "A / B / C / D",                              "✅"),
        ("explanation",    "Giải thích đáp án đúng (tùy chọn)",          "❌"),
    ]
    for r_idx, row in enumerate(guide, 1):
        for c_idx, val in enumerate(row, 1):
            cell = ws2.cell(row=r_idx, column=c_idx, value=val)
            cell.border = border
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            if r_idx == 1:
                cell.font = Font(bold=True, color="FFFFFF")
                cell.fill = PatternFill("solid", fgColor="4F46E5")
    ws2.column_dimensions["A"].width = 20
    ws2.column_dimensions["B"].width = 42
    ws2.column_dimensions["C"].width = 18

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return send_file(buf, as_attachment=True,
                     download_name="EduSmart_mau_cau_hoi.xlsx",
                     mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.route("/ping")
def ping():
    """Endpoint để dịch vụ bên ngoài ping giữ server tỉnh."""
    return "pong", 200


if __name__ == "__main__":
    init_db()
    seed_questions()
    app.run(debug=True, host="0.0.0.0", port=5000)
