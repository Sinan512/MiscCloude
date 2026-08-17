// MISC Portal JS (Student / Faculty / Institution)
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar toggle mobile
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar-wrapper');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('show'));
    document.addEventListener('click', e => {
      if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('show');
      }
    });
  }

  // Active sidebar link
  const path = window.location.pathname;
  document.querySelectorAll('.sidebar-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && path === href) link.classList.add('active');
  });

  // Auto-dismiss flash
  document.querySelectorAll('.alert').forEach(a => {
    setTimeout(() => { const bs = bootstrap.Alert.getOrCreateInstance(a); if (bs) bs.close(); }, 5500);
  });

  // Exam registration button
  document.querySelectorAll('.exam-register-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const examId = btn.dataset.examId;
      btn.disabled = true; btn.textContent = 'Registering…';
      try {
        const res = await fetch(`/student/exams/${examId}/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
        const data = await res.json();
        if (data.success) {
          if (data.requiresPayment) {
            showToast('Redirecting to payment…', 'info');
            submitPaymentForm(data.paymentData);
          } else {
            showToast(data.message || 'Registered!', 'success');
            setTimeout(() => location.reload(), 1500);
          }
        } else {
          showToast(data.error || 'Registration failed', 'danger');
          btn.disabled = false; btn.textContent = 'Register';
        }
      } catch (err) {
        showToast('Network error', 'danger');
        btn.disabled = false; btn.textContent = 'Register';
      }
    });
  });

  // Event registration button
  document.querySelectorAll('.event-register-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const eventId = btn.dataset.eventId;
      btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Processing…';
      try {
        const res = await fetch(`/student/events/${eventId}/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
        const data = await res.json();
        if (data.success) {
          if (data.requiresPayment) {
            showToast('Redirecting to payment…', 'info');
            submitPaymentForm(data.paymentData);
          } else {
            showToast(data.message || 'Registered!', 'success');
            setTimeout(() => location.reload(), 1500);
          }
        } else {
          showToast(data.error || 'Registration failed', 'danger');
          btn.disabled = false; btn.textContent = 'Register & Pay';
        }
      } catch (err) {
        showToast('Network error', 'danger');
        btn.disabled = false; btn.textContent = 'Register & Pay';
      }
    });
  });

  // Faculty mark save
  const saveFacultyMarks = document.getElementById('saveFacultyMarks');
  if (saveFacultyMarks) {
    saveFacultyMarks.addEventListener('click', async () => {
      const rows = document.querySelectorAll('[data-student-id]');
      const entries = [];
      rows.forEach(row => {
        const studentId = row.dataset.studentId;
        const marks = {};
        row.querySelectorAll('.mark-input').forEach(inp => {
          marks[inp.dataset.subjectId] = { marksObtained: inp.value || 0, isMalpractice: false };
        });
        entries.push({ studentId, marks });
      });
      const examId = saveFacultyMarks.dataset.examId;
      saveFacultyMarks.disabled = true; saveFacultyMarks.textContent = 'Saving…';
      const res = await fetch(`/faculty/mark-entry/${examId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marksData: JSON.stringify(entries) }),
      });
      const data = await res.json();
      saveFacultyMarks.disabled = false; saveFacultyMarks.textContent = 'Save Marks';
      showToast(data.success ? 'Marks saved!' : (data.error || 'Error'), data.success ? 'success' : 'danger');
    });
  }

  function submitPaymentForm(paymentData) {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = paymentData.paymentUrl;
    Object.entries(paymentData.params).forEach(([k, v]) => {
      const inp = document.createElement('input');
      inp.type = 'hidden'; inp.name = k; inp.value = v;
      form.appendChild(inp);
    });
    document.body.appendChild(form);
    form.submit();
  }

  function showToast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `alert alert-${type} position-fixed bottom-0 end-0 m-3 shadow`;
    t.style.cssText = 'z-index:9999;min-width:250px;border-radius:10px;';
    t.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'} me-2"></i>${msg}`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }
});
