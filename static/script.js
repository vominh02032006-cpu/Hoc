// ── GPT: Giải thích lỗi sai ──────────────────────────────────────────────────
async function askGPT(index, question, yourAnswer, correctAnswer, topic) {
  const btn = event.target;
  const resultDiv = document.getElementById(`gpt-${index}`);

  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> Đang hỏi GPT...';
  resultDiv.style.display = 'block';
  resultDiv.textContent = 'GPT đang phân tích...';

  try {
    const res = await fetch('/api/gpt_explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, your_answer: yourAnswer, correct_answer: correctAnswer, topic })
    });
    const data = await res.json();
    if (data.explanation) {
      resultDiv.textContent = '🤖 GPT giải thích:\n\n' + data.explanation;
    } else {
      resultDiv.textContent = '⚠️ ' + (data.error || 'Không thể kết nối GPT. Hãy kiểm tra API key.');
    }
  } catch (e) {
    resultDiv.textContent = '⚠️ Lỗi kết nối. Vui lòng thử lại.';
  }

  btn.disabled = false;
  btn.innerHTML = '🤖 GPT giải thích chi tiết';
}

// ── GPT: Tạo bài tập luyện thêm ─────────────────────────────────────────────
async function getPractice(index, topic, subject) {
  const btn = event.target;
  const resultDiv = document.getElementById(`practice-${index}`);

  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> GPT đang tạo bài...';
  resultDiv.style.display = 'block';
  resultDiv.innerHTML = 'Đang tạo bài tập luyện tập...';

  try {
    const res = await fetch('/api/gpt_practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, subject })
    });
    const data = await res.json();
    if (data.questions) {
      let html = '<strong>📝 Bài tập luyện thêm từ GPT:</strong><br><br>';
      data.questions.forEach((q, i) => {
        const pid = `pq-${index}-${i}`;
      html += `<div class="practice-question">
          <p>${i + 1}. ${q.question}</p>
          <div class="practice-options">
            ${['A','B','C','D'].map(opt => `
            <label class="practice-option-label" id="${pid}-${opt}">
              <input type="radio" name="${pid}" value="${opt}" onchange="checkPracticeAnswer('${pid}','${opt}','${q.answer}','${(q.explain||'').replace(/'/g,"\\'")}')">
              <span class="opt-key">${opt}</span>
              <span>${q[opt]}</span>
            </label>`).join('')}
          </div>
          <div class="practice-feedback" id="${pid}-feedback" style="display:none"></div>
        </div>`;
      });
      resultDiv.innerHTML = html;
    } else {
      resultDiv.textContent = '⚠️ ' + (data.error || 'Không thể tạo bài tập. Hãy kiểm tra API key.');
    }
  } catch (e) {
    resultDiv.textContent = '⚠️ Lỗi kết nối. Vui lòng thử lại.';
  }

  btn.disabled = false;
  btn.innerHTML = '📝 Tạo bài tập luyện thêm';
}

// ── Quiz: highlight option khi chọn ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.option-label input[type=radio]').forEach(radio => {
    radio.addEventListener('change', () => {
      const name = radio.name;
      document.querySelectorAll(`input[name="${name}"]`).forEach(r => {
        r.closest('.option-label').classList.remove('selected');
      });
      radio.closest('.option-label').classList.add('selected');
    });
  });
});

// ── Bài tập luyện thêm: chọn đáp án ─────────────────────────────────────────
function checkPracticeAnswer(pid, chosen, correct, explain) {
  // Khóa tất cả radio
  document.querySelectorAll(`input[name="${pid}"]`).forEach(r => r.disabled = true);

  // Highlight từng option
  ['A','B','C','D'].forEach(opt => {
    const label = document.getElementById(`${pid}-${opt}`);
    if (!label) return;
    if (opt === correct) {
      label.classList.add('practice-correct');
    } else if (opt === chosen) {
      label.classList.add('practice-wrong');
    }
  });

  // Hiện feedback
  const fb = document.getElementById(`${pid}-feedback`);
  if (fb) {
    fb.style.display = 'block';
    if (chosen === correct) {
      fb.innerHTML = `✅ <strong>Chính xác!</strong> ${explain}`;
      fb.className = 'practice-feedback feedback-correct';
    } else {
      fb.innerHTML = `❌ <strong>Sai rồi!</strong> Đáp án đúng là <strong>${correct}</strong>. ${explain}`;
      fb.className = 'practice-feedback feedback-wrong';
    }
  }
}
