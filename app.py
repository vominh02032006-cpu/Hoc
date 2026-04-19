from flask import Flask, render_template, request, redirect, url_for, session, jsonify
from database import init_db, seed_questions, get_db
import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "edusmart-secret-2024")

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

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

@app.route("/api/gpt_explain", methods=["POST"])
def gpt_explain():
    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    if not groq_client:
        return jsonify({"error": "Chưa cấu hình Groq API Key"}), 400

    data = request.json
    question = data.get("question", "")
    your_answer = data.get("your_answer", "")
    correct_answer = data.get("correct_answer", "")
    topic = data.get("topic", "")

    prompt = f"""Bạn là giáo viên thân thiện. Học sinh làm sai câu hỏi sau:
Câu hỏi: {question}
Đáp án học sinh chọn: {your_answer}
Đáp án đúng: {correct_answer}
Chủ đề: {topic}

Hãy:
1. Giải thích ngắn gọn tại sao đáp án học sinh sai
2. Giải thích tại sao đáp án đúng là đúng
3. Đưa ra 1 mẹo nhớ hoặc quy tắc liên quan

Trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu."""

    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=400
        )
        return jsonify({"explanation": response.choices[0].message.content})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gpt_practice", methods=["POST"])
def gpt_practice():
    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    if not groq_client:
        return jsonify({"error": "Chưa cấu hình Groq API Key"}), 400

    data = request.json
    topic = data.get("topic", "")
    subject = data.get("subject", "")

    prompt = f"""Tạo 3 câu hỏi trắc nghiệm (4 lựa chọn A/B/C/D) về chủ đề "{topic}" môn {subject}.
Trả về định dạng JSON như sau (chỉ JSON thuần, không markdown, không ```):
[
  {{
    "question": "...",
    "A": "...", "B": "...", "C": "...", "D": "...",
    "answer": "A",
    "explain": "..."
  }}
]"""

    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=800
        )
        text = response.choices[0].message.content.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        questions = json.loads(text.strip())
        return jsonify({"questions": questions})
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

if __name__ == "__main__":
    init_db()
    seed_questions()
    app.run(debug=True, host="0.0.0.0", port=5000)
