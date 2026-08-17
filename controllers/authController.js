const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Institution = require('../models/Institution');
const { redirectByRole } = require('../middleware/auth');

exports.loginPage = (req, res) => {
  res.render('auth/login', {
    title: 'Login | MISC Portal',
    layout: 'auth',
  });
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      req.flash('error_msg', 'Please provide username and password');
      return res.redirect('/auth/login');
    }

    const user = await User.findOne({ username: username.trim(), isActive: true });
    if (!user) {
      req.flash('error_msg', 'Invalid credentials');
      return res.redirect('/auth/login');
    }

    if (!user.verifyPassword(password)) {
      req.flash('error_msg', 'Invalid credentials');
      return res.redirect('/auth/login');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Build session
    req.session.user = {
      id: user._id,
      username: user.username,
      role: user.role,
    };
    req.session.userType = user.role;

    // Attach profile info
    if (user.role === 'student') {
      const student = await Student.findOne({ userId: user._id }).populate('classId institutionId');
      req.session.student = student ? {
        id: student._id,
        regNumber: student.regNumber,
        name: student.nameEnglish,
        institutionId: student.institutionId?._id,
        classId: student.classId?._id,
        photoUrl: student.photoUrl,
      } : null;
    } else if (user.role === 'faculty') {
      const faculty = await Faculty.findOne({ userId: user._id }).populate('institutionId');
      req.session.faculty = faculty ? {
        id: faculty._id,
        facultyId: faculty.facultyId,
        name: faculty.nameEnglish,
        institutionId: faculty.institutionId?._id,
        photoUrl: faculty.photoUrl,
      } : null;
    } else if (user.role === 'institution') {
      const institution = await Institution.findOne({ userId: user._id });
      req.session.institution = institution ? {
        id: institution._id,
        name: institution.name,
        code: institution.code,
        logoUrl: institution.logoUrl,
      } : null;
    }

    req.flash('success_msg', `Welcome back, ${user.username}!`);
    return redirectByRole(user.role, res);
  } catch (err) {
    console.error('Login error:', err);
    req.flash('error_msg', 'Login failed. Please try again.');
    res.redirect('/auth/login');
  }
};

exports.logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('Logout error:', err);
    res.redirect('/auth/login');
  });
};
