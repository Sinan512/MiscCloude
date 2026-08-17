const Institution = require('../models/Institution');
const Article = require('../models/Article');
const Enquiry = require('../models/Enquiry');
const Exam = require('../models/Exam');
const MarkSheet = require('../models/MarkSheet');
const Student = require('../models/Student');

exports.home = async (req, res) => {
  try {
    const [institutions, articles] = await Promise.all([
      Institution.find({ isActive: true, type: 'own' }).limit(6),
      Article.find({ status: 'approved' }).sort('-publishedDate').limit(3),
    ]);
    res.render('public/home', {
      title: 'MISC - Markaz Integrated Studies Council',
      layout: 'main',
      meta: {
        description: 'Markaz Integrated Studies Council - Academic coordination body of Jamia Markaz integrating Islamic scholarship, modern education, skill development and character formation.',
        keywords: 'MISC, Markaz, Islamic Education, Jamia Markaz, Kerala, Academic',
      },
      institutions,
      articles,
    });
  } catch (err) {
    console.error(err);
    res.render('public/home', { title: 'MISC Portal', layout: 'main' });
  }
};

exports.academics = (req, res) => {
  res.render('public/academics/index', {
    title: 'Academics | MISC',
    layout: 'main',
    meta: { description: 'MISC Academic programs, curriculum, and educational framework' },
  });
};

exports.academicCalendar = (req, res) => {
  res.render('public/academics/calendar', {
    title: 'Academic Calendar | MISC',
    layout: 'main',
  });
};

exports.programmes = (req, res) => {
  res.render('public/academics/programmes', {
    title: 'Our Programmes | MISC',
    layout: 'main',
  });
};

exports.syllabus = (req, res) => {
  res.render('public/academics/syllabus', {
    title: 'Syllabus | MISC',
    layout: 'main',
  });
};

exports.journals = async (req, res) => {
  try {
    const articles = await Article.find({ status: 'approved' }).sort('-publishedDate').limit(10);
    res.render('public/academics/journals', {
      title: 'Journals & Publications | MISC',
      layout: 'main',
      articles,
    });
  } catch (err) {
    res.render('public/academics/journals', { title: 'Journals | MISC', layout: 'main' });
  }
};

exports.admissions = (req, res) => {
  res.render('public/academics/admissions', {
    title: 'Admissions | MISC',
    layout: 'main',
  });
};

exports.institutions = async (req, res) => {
  try {
    const ownCampuses = await Institution.find({ isActive: true, type: 'own' });
    const affiliated = await Institution.find({ isActive: true, type: 'affiliated' });
    res.render('public/institutions', {
      title: 'Institutions | MISC',
      layout: 'main',
      ownCampuses,
      affiliated,
    });
  } catch (err) {
    res.render('public/institutions', { title: 'Institutions | MISC', layout: 'main' });
  }
};

exports.institutionDetail = async (req, res) => {
  try {
    const institution = await Institution.findById(req.params.id);
    if (!institution) return res.redirect('/institutions');
    res.render('public/institution-detail', {
      title: `${institution.name} | MISC`,
      layout: 'main',
      institution,
    });
  } catch (err) {
    res.redirect('/institutions');
  }
};

exports.downloads = (req, res) => {
  res.render('public/downloads', {
    title: 'Downloads | MISC',
    layout: 'main',
  });
};

exports.examination = (req, res) => {
  res.render('public/examination', {
    title: 'Examination | MISC',
    layout: 'main',
    meta: { description: 'MISC Examination details, registration, and results' },
  });
};

exports.publicResults = async (req, res) => {
  try {
    const { regNumber, examId } = req.query;
    let result = null;
    let student = null;
    if (regNumber && examId) {
      student = await Student.findOne({ regNumber: regNumber.trim() });
      if (student) {
        result = await MarkSheet.findOne({
          studentId: student._id,
          examId,
          isPublished: true,
        }).populate('marks.subjectId examId classId');
      }
    }
    const exams = await Exam.find({ isPublished: true }).select('title academicYear type');
    res.render('public/results', {
      title: 'Results | MISC',
      layout: 'main',
      exams,
      result,
      student,
      searched: !!(regNumber && examId),
      notFound: !!(regNumber && examId && !result),
    });
  } catch (err) {
    console.error(err);
    res.render('public/results', { title: 'Results | MISC', layout: 'main' });
  }
};

exports.contact = (req, res) => {
  res.render('public/contact', {
    title: 'Contact Us | MISC',
    layout: 'main',
    meta: { description: 'Contact MISC - Markaz Integrated Studies Council' },
  });
};

exports.submitContact = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !message) {
      req.flash('error_msg', 'Name and message are required');
      return res.redirect('/contact');
    }
    await Enquiry.create({ name, email, phone, subject, message });
    req.flash('success_msg', 'Your enquiry has been submitted. We will get back to you soon.');
    res.redirect('/contact');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to submit enquiry. Please try again.');
    res.redirect('/contact');
  }
};

exports.journalList = async (req, res) => {
  try {
    const { category, search, page = 1 } = req.query;
    const limit = 9;
    const skip = (page - 1) * limit;

    const query = { status: 'approved' };
    if (category) query.category = category;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { authorName: { $regex: search, $options: 'i' } },
    ];

    const [articles, total] = await Promise.all([
      Article.find(query).sort('-publishedDate').skip(skip).limit(limit),
      Article.countDocuments(query),
    ]);

    const categories = ['Fiqh', 'History', 'General', 'Education', 'Science', 'Literature', 'Dawah', 'Other'];

    res.render('public/journal/list', {
      title: 'Journal & Publications | MISC',
      layout: 'main',
      articles,
      categories,
      currentCategory: category || '',
      search: search || '',
      currentPage: Number(page),
      totalPages: Math.ceil(total / limit),
      hasPrev: page > 1,
      hasNext: page * limit < total,
      prevPage: Number(page) - 1,
      nextPage: Number(page) + 1,
    });
  } catch (err) {
    console.error(err);
    res.render('public/journal/list', { title: 'Journal | MISC', layout: 'main' });
  }
};

exports.journalArticle = async (req, res) => {
  try {
    const article = await Article.findOne({ slug: req.params.slug, status: 'approved' });
    if (!article) return res.redirect('/journal');

    // Increment views
    await Article.findByIdAndUpdate(article._id, { $inc: { views: 1 } });

    const related = await Article.find({
      status: 'approved',
      category: article.category,
      _id: { $ne: article._id },
    }).limit(3);

    res.render('public/journal/article', {
      title: `${article.title} | MISC Journal`,
      layout: 'main',
      meta: {
        description: article.excerpt || article.title,
        ogImage: article.coverImageUrl,
      },
      article,
      related,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/journal');
  }
};
