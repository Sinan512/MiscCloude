const hbsHelpers = {
  // Equality check
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  lt: (a, b) => a < b,
  gt: (a, b) => a > b,
  lte: (a, b) => a <= b,
  gte: (a, b) => a >= b,
  and: (a, b) => a && b,
  or: (a, b) => a || b,
  not: (a) => !a,

  // String helpers
  toLowerCase: (str) => (str || '').toLowerCase(),
  toUpperCase: (str) => (str || '').toUpperCase(),
  truncate: (str, len) => {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  },

  // Number helpers
  add: (a, b) => Number(a) + Number(b),
  subtract: (a, b) => Number(a) - Number(b),
  multiply: (a, b) => Number(a) * Number(b),
  divide: (a, b) => b !== 0 ? (Number(a) / Number(b)).toFixed(2) : 0,
  toFixed: (n, d) => Number(n).toFixed(d || 2),
  formatNumber: (n) => Number(n || 0).toLocaleString(),

  // Date helpers
  formatDate: (date, format) => {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d)) return '';
    if (format === 'short') {
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    if (format === 'input') {
      return d.toISOString().substring(0, 10);
    }
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  },
  formatDateTime: (date) => {
    if (!date) return '';
    return new Date(date).toLocaleString('en-GB');
  },
  monthName: (m) => {
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return months[(m || 1) - 1] || '';
  },

  // Grade color
  gradeColor: (grade) => {
    const map = {
      'ممتاز': 'success',
      'جيد جداً': 'success',
      'جيد': 'info',
      'مقبول': 'warning',
      'ضعيف': 'danger',
      'ضعيف جداً': 'danger',
      'غش': 'dark',
    };
    return map[grade] || 'secondary';
  },

  // Result status color
  statusColor: (status) => {
    if (status === 'ناجح') return 'success';
    if (status === 'راسب') return 'danger';
    if (status === 'موقوف') return 'warning';
    return 'secondary';
  },

  // JSON stringify for template
  json: (obj) => JSON.stringify(obj),

  // Increment for loop index
  inc: (n) => Number(n) + 1,

  // Check if array includes value
  includes: (arr, val) => Array.isArray(arr) && arr.includes(val),

  // Image URL helper
  imgUrl: (key, fallback) => {
    if (!key) return fallback || '/images/placeholder.png';
    if (key.startsWith('http')) return key;
    const publicUrl = process.env.R2_PUBLIC_URL || '';
    return publicUrl ? `${publicUrl}/${key}` : `/images/placeholder.png`;
  },

  // Payment status badge
  paymentBadge: (status) => {
    const map = { paid: 'success', pending: 'warning', failed: 'danger', free: 'info' };
    return map[status] || 'secondary';
  },

  // Active class for nav
  isActive: (current, target) => current === target ? 'active' : '',

  // Percentage bar width (capped at 100)
  pctWidth: (val) => Math.min(100, Math.max(0, Number(val) || 0)),

  // Each with index
  eachWithIndex: function (arr, options) {
    if (!arr) return '';
    let result = '';
    arr.forEach((item, i) => {
      result += options.fn({ ...item, index: i, num: i + 1 });
    });
    return result;
  },

  // Block helpers
  ifCond: function (v1, operator, v2, options) {
    switch (operator) {
      case '==': return (v1 == v2) ? options.fn(this) : options.inverse(this);
      case '===': return (v1 === v2) ? options.fn(this) : options.inverse(this);
      case '!=': return (v1 != v2) ? options.fn(this) : options.inverse(this);
      case '!==': return (v1 !== v2) ? options.fn(this) : options.inverse(this);
      case '<': return (v1 < v2) ? options.fn(this) : options.inverse(this);
      case '<=': return (v1 <= v2) ? options.fn(this) : options.inverse(this);
      case '>': return (v1 > v2) ? options.fn(this) : options.inverse(this);
      case '>=': return (v1 >= v2) ? options.fn(this) : options.inverse(this);
      default: return options.inverse(this);
    }
  },

  // Exam type label
  examTypeLabel: (type) => {
    const map = {
      'half-yearly': 'Half-Yearly Examination',
      'yearly': 'Yearly Examination',
      'hifz': 'Hifz Examination',
      'say': 'SAY Exam (Save A Year)',
      'revaluation': 'Revaluation',
    };
    return map[type] || type;
  },

  // Category icon
  categoryIcon: (cat) => {
    const map = {
      'Fiqh': 'fa-book-quran',
      'History': 'fa-landmark',
      'General': 'fa-globe',
      'Education': 'fa-graduation-cap',
      'Science': 'fa-flask',
      'Literature': 'fa-feather-alt',
      'Dawah': 'fa-hands-praying',
      'Other': 'fa-ellipsis-h',
    };
    return map[cat] || 'fa-file-alt';
  },

  // Marks color (red if failed)
  marksColor: (marks, maxMarks) => {
    if (!maxMarks) return '';
    const pct = (marks / maxMarks) * 100;
    return pct < 35 ? 'text-danger fw-bold' : '';
  },

  // Serialize form values
  selected: (val, current) => val == current ? 'selected' : '',
  checked: (val, current) => val == current ? 'checked' : '',
};

module.exports = { hbsHelpers };
