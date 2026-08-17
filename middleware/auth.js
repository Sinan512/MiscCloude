/**
 * Authentication & Authorization Middleware
 */

const ensureAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Please login to access this page');
  res.redirect('/auth/login');
};

const ensureGuest = (req, res, next) => {
  if (req.session && req.session.user) {
    return redirectByRole(req.session.userType, res);
  }
  next();
};

const ensureAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.userType === 'admin') {
    return next();
  }
  if (!req.session.user) {
    req.flash('error_msg', 'Please login to access this page');
    return res.redirect('/auth/login');
  }
  req.flash('error_msg', 'Access denied. Admin only.');
  return res.redirect('/');
};

const ensureInstitution = (req, res, next) => {
  if (req.session && req.session.user && req.session.userType === 'institution') {
    return next();
  }
  if (!req.session.user) {
    req.flash('error_msg', 'Please login to access this page');
    return res.redirect('/auth/login');
  }
  req.flash('error_msg', 'Access denied. Institution login required.');
  return res.redirect('/');
};

const ensureFaculty = (req, res, next) => {
  if (req.session && req.session.user && req.session.userType === 'faculty') {
    return next();
  }
  if (!req.session.user) {
    req.flash('error_msg', 'Please login to access this page');
    return res.redirect('/auth/login');
  }
  req.flash('error_msg', 'Access denied. Faculty login required.');
  return res.redirect('/');
};

const ensureStudent = (req, res, next) => {
  if (req.session && req.session.user && req.session.userType === 'student') {
    return next();
  }
  if (!req.session.user) {
    req.flash('error_msg', 'Please login to access this page');
    return res.redirect('/auth/login');
  }
  req.flash('error_msg', 'Access denied. Student login required.');
  return res.redirect('/');
};

const ensureAdminOrInstitution = (req, res, next) => {
  const role = req.session && req.session.userType;
  if (role === 'admin' || role === 'institution') return next();
  req.flash('error_msg', 'Access denied.');
  return res.redirect('/auth/login');
};

const redirectByRole = (role, res) => {
  switch (role) {
    case 'admin': return res.redirect('/admin/dashboard');
    case 'institution': return res.redirect('/institution/dashboard');
    case 'faculty': return res.redirect('/faculty/dashboard');
    case 'student': return res.redirect('/student/dashboard');
    default: return res.redirect('/');
  }
};

module.exports = {
  ensureAuthenticated,
  ensureGuest,
  ensureAdmin,
  ensureInstitution,
  ensureFaculty,
  ensureStudent,
  ensureAdminOrInstitution,
  redirectByRole,
};
