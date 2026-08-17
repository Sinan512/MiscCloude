// MISC Admin JS
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar toggle
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar-wrapper');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('show'));
  }

  // Active sidebar link
  const path = window.location.pathname;
  document.querySelectorAll('.sidebar-link').forEach(link => {
    if (link.getAttribute('href') && path.startsWith(link.getAttribute('href'))) {
      link.classList.add('active');
    }
  });

  // Auto-dismiss flash
  document.querySelectorAll('.alert').forEach(a => {
    setTimeout(() => { const bs = bootstrap.Alert.getOrCreateInstance(a); if (bs) bs.close(); }, 6000);
  });

  // Delete confirm
  document.querySelectorAll('[data-confirm]').forEach(btn => {
    btn.addEventListener('click', e => {
      if (!confirm(btn.dataset.confirm || 'Are you sure?')) e.preventDefault();
    });
  });

  // Toggle event status
  document.querySelectorAll('.toggle-status').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const res = await fetch(`/admin/events/${id}/toggle`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        btn.textContent = data.status === 'active' ? 'Deactivate' : 'Activate';
        btn.classList.toggle('btn-success', data.status !== 'active');
        btn.classList.toggle('btn-danger', data.status === 'active');
        location.reload();
      }
    });
  });

  // Mark entry: color input red if below pass mark
  document.querySelectorAll('.mark-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const max = parseInt(inp.dataset.max || 100);
      const val = parseFloat(inp.value || 0);
      inp.classList.toggle('failed', (val / max) * 100 < 35);
    });
  });

  // Save marks via AJAX
  const saveMarksBtn = document.getElementById('saveMarksBtn');
  if (saveMarksBtn) {
    saveMarksBtn.addEventListener('click', async () => {
      const rows = document.querySelectorAll('[data-student-id]');
      const entries = [];
      rows.forEach(row => {
        const studentId = row.dataset.studentId;
        const marks = {};
        row.querySelectorAll('.mark-input').forEach(inp => {
          const subjId = inp.dataset.subjectId;
          marks[subjId] = { marksObtained: inp.value || 0 };
        });
        row.querySelectorAll('.malpractice-check').forEach(chk => {
          const subjId = chk.dataset.subjectId;
          if (marks[subjId]) marks[subjId].isMalpractice = chk.checked;
        });
        entries.push({ studentId, marks });
      });

      saveMarksBtn.disabled = true;
      saveMarksBtn.textContent = 'Saving…';

      const examId = saveMarksBtn.dataset.examId;
      const res = await fetch(`/admin/exams/${examId}/marks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marksData: JSON.stringify(entries) }),
      });
      const data = await res.json();
      saveMarksBtn.disabled = false;
      saveMarksBtn.textContent = 'Save All Marks';
      if (data.success) {
        showToast('Marks saved successfully!', 'success');
      } else {
        showToast('Error: ' + data.error, 'danger');
      }
    });
  }

  // Moderation: validate total ≤ max
  const modForm = document.getElementById('moderationForm');
  if (modForm) {
    modForm.addEventListener('submit', async e => {
      e.preventDefault();
      const inputs = modForm.querySelectorAll('input[data-subject-id]');
      const modData = {};
      let total = 0;
      inputs.forEach(inp => {
        modData[inp.dataset.subjectId] = Number(inp.value || 0);
        total += Number(inp.value || 0);
      });
      const maxAllowed = parseInt(modForm.dataset.maxMod || 0);
      if (total > maxAllowed) {
        return showToast(`Total moderation (${total}) exceeds allowed limit (${maxAllowed})`, 'danger');
      }
      const examId = modForm.dataset.examId;
      const res = await fetch(`/admin/exams/${examId}/moderation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moderationData: JSON.stringify(modData) }),
      });
      const data = await res.json();
      if (data.success) { showToast('Moderation applied!', 'success'); setTimeout(() => location.reload(), 1500); }
      else showToast(data.error, 'danger');
    });
  }

  function showToast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `alert alert-${type} position-fixed bottom-0 end-0 m-3`;
    t.style.zIndex = 9999;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }
});
