const Article = require('../models/Article');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const { uploadToR2 } = require('../config/r2');


// ─── Admin ────────────────────────────────────────────────────────────────────
exports.adminList = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;
    const articles = await Article.find(query).sort('-createdAt');
    res.render('admin/articles/list', {
      title: 'Articles | Admin', layout: 'admin', articles, filter: status,
    });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.adminView = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.redirect('/admin/articles');
    res.render('admin/articles/view', {
      title: `${article.title} | Admin`, layout: 'admin', article,
    });
  } catch (err) {
    res.redirect('/admin/articles');
  }
};

exports.adminApprove = async (req, res) => {
  try {
    await Article.findByIdAndUpdate(req.params.id, {
      status: 'approved',
      publishedDate: new Date(),
    });
    req.flash('success_msg', 'Article approved and published');
  } catch (err) {
    req.flash('error_msg', 'Failed to approve');
  }
  res.redirect('/admin/articles');
};

exports.adminReject = async (req, res) => {
  try {
    await Article.findByIdAndUpdate(req.params.id, {
      status: 'rejected',
      adminRemarks: req.body.remarks || '',
    });
    req.flash('success_msg', 'Article rejected');
  } catch (err) {
    req.flash('error_msg', 'Failed to reject');
  }
  res.redirect('/admin/articles');
};

exports.adminDelete = async (req, res) => {
  try {
    await Article.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Article deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/articles');
};

// ─── Student ──────────────────────────────────────────────────────────────────
exports.studentList = async (req, res) => {
  try {
    const student = await Student.findById(req.session.student?.id);
    const articles = await Article.find({ authorId: req.session.user.id }).sort('-createdAt');
    res.render('student/articles/list', {
      title: 'My Articles | MISC', layout: 'student', articles, student,
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.studentSubmitForm = async (req, res) => {
  const student = await Student.findById(req.session.student?.id);
  const categories = ['Fiqh', 'History', 'General', 'Education', 'Science', 'Literature', 'Dawah', 'Other'];
  res.render('student/articles/submit', {
    title: 'Submit Article | MISC', layout: 'student', categories, student,
  });
};

exports.studentSubmit = async (req, res) => {
  try {
    const student = await Student.findById(req.session.student?.id);
    const { title, category, content, excerpt } = req.body;

    let coverImageKey, coverImageUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'articles', req.file.mimetype);
      coverImageKey = up.key; coverImageUrl = up.url;
    }

    await Article.create({
      title, category, content, excerpt,
      authorName: student.nameEnglish,
      authorId: req.session.user.id,
      authorRole: 'student',
      coverImageKey, coverImageUrl,
      status: 'pending',
    });

    req.flash('success_msg', 'Article submitted for review. Admin will approve it.');
    res.redirect('/student/articles');
  } catch (err) {
    req.flash('error_msg', 'Failed to submit article');
    res.redirect('/student/articles/submit');
  }
};

// ─── Faculty ──────────────────────────────────────────────────────────────────
exports.facultyList = async (req, res) => {
  try {
    const articles = await Article.find({ authorId: req.session.user.id }).sort('-createdAt');
    res.render('faculty/articles/list', {
      title: 'My Articles | Faculty', layout: 'faculty', articles,
    });
  } catch (err) {
    res.redirect('/faculty/dashboard');
  }
};

exports.facultySubmitForm = async (req, res) => {
  const categories = ['Fiqh', 'History', 'General', 'Education', 'Science', 'Literature', 'Dawah', 'Other'];
  res.render('faculty/articles/submit', {
    title: 'Submit Article | Faculty', layout: 'faculty', categories,
  });
};

exports.facultySubmit = async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.session.faculty?.id);
    const { title, category, content, excerpt } = req.body;

    let coverImageKey, coverImageUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'articles', req.file.mimetype);
      coverImageKey = up.key; coverImageUrl = up.url;
    }

    await Article.create({
      title, category, content, excerpt,
      authorName: faculty.nameEnglish,
      authorId: req.session.user.id,
      authorRole: 'faculty',
      coverImageKey, coverImageUrl,
      status: 'pending',
    });

    req.flash('success_msg', 'Article submitted for review. Admin will approve it.');
    res.redirect('/faculty/articles');
  } catch (err) {
    req.flash('error_msg', 'Failed to submit article');
    res.redirect('/faculty/articles/submit');
  }
};

// ─── Shared ───────────────────────────────────────────────────────────────────
exports.view = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.redirect('back');
    const layout = req.session.userType === 'student' ? 'student' : 'faculty';
    res.render(`${layout}/articles/view`, {
      title: `${article.title} | MISC`, layout, article,
    });
  } catch (err) {
    res.redirect('back');
  }
};
