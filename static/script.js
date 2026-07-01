// ── GPT: Giải thích lỗi sai ──────────────────────────────────────────────────
async function askGPT(index, btn, question, yourAnswer, correctAnswer, topic) {
  const resultDiv = document.getElementById(`gpt-${index}`);

  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> AI đang phân tích...';
  resultDiv.style.display = 'block';
  resultDiv.innerHTML = '<div class="gpt-loading">🤖 AI đang suy nghĩ...</div>';

  try {
    const res = await fetch('/api/gpt_explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, your_answer: yourAnswer, correct_answer: correctAnswer, topic })
    });
    const data = await res.json();
    if (data.explanation) {
      const providerBadge = data.provider
        ? `<span class="ai-provider-badge">${data.provider}</span>`
        : '';
      resultDiv.innerHTML =
        `<div class="gpt-result-header">🤖 AI giải thích ${providerBadge}</div>` +
        `<div class="gpt-result-body">${data.explanation.replace(/\n/g, '<br>')}</div>`;
    } else {
      resultDiv.innerHTML = `<div class="gpt-error">⚠️ ${data.error || 'Không thể kết nối AI. Hãy kiểm tra API key.'}</div>`;
    }
  } catch (e) {
    resultDiv.innerHTML = '<div class="gpt-error">⚠️ Lỗi kết nối. Vui lòng thử lại.</div>';
  }

  btn.disabled = false;
  btn.innerHTML = '🤖 AI giải thích chi tiết';
}

// ── GPT: Tạo bài tập luyện thêm ─────────────────────────────────────────────
async function getPractice(index, btn, topic, subject) {
  const resultDiv = document.getElementById(`practice-${index}`);

  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> AI đang tạo bài...';
  resultDiv.style.display = 'block';
  resultDiv.innerHTML = '<div class="gpt-loading">📝 AI đang tạo bài tập luyện tập...</div>';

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
        const escapedExplain = (q.explain || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        html += `<div class="practice-question">
          <p>${i + 1}. ${q.question}</p>
          <div class="practice-options">
            ${['A','B','C','D'].map(opt => `
            <label class="practice-option-label" id="${pid}-${opt}">
              <input type="radio" name="${pid}" value="${opt}"
                onchange="checkPracticeAnswer('${pid}','${opt}','${q.answer}','${escapedExplain}')">
              <span class="opt-key">${opt}</span>
              <span>${q[opt]}</span>
            </label>`).join('')}
          </div>
          <div class="practice-feedback" id="${pid}-feedback" style="display:none"></div>
        </div>`;
      });
      resultDiv.innerHTML = html;
    } else {
      resultDiv.innerHTML = `<div class="gpt-error">⚠️ ${data.error || 'Không thể tạo bài tập. Hãy kiểm tra API key.'}</div>`;
    }
  } catch (e) {
    resultDiv.innerHTML = '<div class="gpt-error">⚠️ Lỗi kết nối. Vui lòng thử lại.</div>';
  }

  btn.disabled = false;
  btn.innerHTML = '📝 Tạo bài tập luyện thêm';
}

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

// ── Gắn sự kiện cho nút AI sau khi DOM load ──────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  // Nút "GPT giải thích chi tiết"
  document.querySelectorAll('.ai-explain-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const index    = btn.dataset.index;
      const question = btn.dataset.question;
      const yourAns  = btn.dataset.your;
      const correct  = btn.dataset.correct;
      const topic    = btn.dataset.topic;
      askGPT(index, btn, question, yourAns, correct, topic);
    });
  });

  // Nút "Tạo bài tập luyện thêm"
  document.querySelectorAll('.ai-practice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const index   = btn.dataset.index;
      const topic   = btn.dataset.topic;
      const subject = btn.dataset.subject;
      getPractice(index, btn, topic, subject);
    });
  });

  // Navbar mobile toggle
  const toggle = document.getElementById('navToggle');
  const links  = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }
});
