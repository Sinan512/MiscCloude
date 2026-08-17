const Faculty = require('../models/Faculty');
const Institution = require('../models/Institution');
const DailySyllabus = require('../models/DailySyllabus');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Event = require('../models/Event');

const getFaculty = req => Faculty.findById(req.session.faculty?.id).populate('institutionId');

exports.dashboard = async (req, res) => {
  try {
    const faculty = await getFaculty(req);
    if (!faculty) return res.redirect('/auth/logout');

    const institution = faculty.institutionId;

    const [activeEvents, recentSyllabus] = await Promise.all([
      Event.find({ status: 'active' }).sort('startDate').limit(3),
      DailySyllabus.find({ facultyId: faculty._id }).populate('subjectId classId').sort('-date').limit(5),
    ]);

    res.render('faculty/dashboard', {
      title: 'Faculty Dashboard | MISC',
      layout: 'faculty',
      faculty,
      institution,
      activeEvents,
      recentSyllabus,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/auth/login');
  }
};

exports.profile = async (req, res) => {
  try {
    const faculty = await getFaculty(req);
    res.render('faculty/profile', {
      title: 'My Profile | Faculty', layout: 'faculty', faculty,
    });
  } catch (err) {
    res.redirect('/faculty/dashboard');
  }
};

exports.syllabusLog = async (req, res) => {
  try {
    const faculty = await getFaculty(req);
    const { classId, date } = req.query;

    const query = { facultyId: faculty._id };
    if (classId) query.classId = classId;
    if (date) query.date = new Date(date);

    const [entries, classes, subjects] = await Promise.all([
      DailySyllabus.find(query).populate('subjectId classId').sort('-date').limit(30),
      Class.find({ isActive: true }).sort('order'),
      Subject.find({ isActive: true }).populate('classId').sort('classId order'),
    ]);

    res.render('faculty/syllabus', {
      title: 'Daily Syllabus | Faculty', layout: 'faculty',
      faculty, entries, classes, subjects, filters: { classId, date },
    });
  } catch (err) {
    res.redirect('/faculty/dashboard');
  }
};

exports.addSyllabusEntry = async (req, res) => {
  try {
    const faculty = await getFaculty(req);
    const { classId, subjectId, date, topicCovered, notes } = req.body;

    await DailySyllabus.create({
      facultyId: faculty._id,
      institutionId: faculty.institutionId._id,
      classId, subjectId,
      date: new Date(date),
      topicCovered, notes,
    });

    req.flash('success_msg', 'Syllabus entry added');
    res.redirect('/faculty/syllabus');
  } catch (err) {
    req.flash('error_msg', 'Failed to add entry');
    res.redirect('/faculty/syllabus');
  }
};
