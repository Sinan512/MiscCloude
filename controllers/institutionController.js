const Institution = require('../models/Institution');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Exam = require('../models/Exam');
const ExamRegistration = require('../models/ExamRegistration');
const EventRegistration = require('../models/EventRegistration');
const Event = require('../models/Event');
const MonthlyReport = require('../models/MonthlyReport');
const User = require('../models/User');
const { uploadToR2 } = require('../config/r2');
const crypto = require('crypto');

const getInstitution = req => Institution.findById(req.session.institution?.id);

exports.dashboard = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    if (!institution) return res.redirect('/auth/logout');

    const [totalStudents, activeEvents, pendingReports, classStats] = await Promise.all([
      Student.countDocuments({ institutionId: institution._id, isActive: true }),
      Event.countDocuments({ status: 'active' }),
      MonthlyReport.countDocuments({ institutionId: institution._id, status: 'submitted' }),
      Student.aggregate([
        { $match: { institutionId: institution._id, isActive: true } },
        { $group: { _id: '$classId', count: { $sum: 1 } } },
      ]),
    ]);

    const classIds = classStats.map(c => c._id);
    const classes = await Class.find({ _id: { $in: classIds } });
    const classMap = {};
    classes.forEach(c => { classMap[c._id.toString()] = c; });

    const classBreakdown = classStats.map(c => ({
      class: classMap[c._id?.toString()],
      count: c.count,
    }));

    res.render('institution/dashboard', {
      title: 'Dashboard | Institution',
      layout: 'institution',
      institution,
      stats: { totalStudents, activeEvents, pendingReports },
      classBreakdown,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/auth/login');
  }
};

exports.profile = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    res.render('institution/profile', {
      title: 'Profile | Institution', layout: 'institution', institution,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, address, phone, email, principalName, whatsappGroupLink } = req.body;
    const update = { name, address, phone, email, principalName, whatsappGroupLink };

    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'institutions', req.file.mimetype);
      update.logoKey = up.key; update.logoUrl = up.url;
      req.session.institution.logoUrl = up.url;
    }

    await Institution.findByIdAndUpdate(req.session.institution.id, update);
    req.session.institution.name = name;
    req.flash('success_msg', 'Profile updated');
    res.redirect('/institution/profile');
  } catch (err) {
    req.flash('error_msg', 'Failed to update profile');
    res.redirect('/institution/profile');
  }
};

exports.listStudents = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const { classId, search } = req.query;
    const query = { institutionId: institution._id };
    if (classId) query.classId = classId;
    if (search) query.$or = [
      { nameEnglish: { $regex: search, $options: 'i' } },
      { regNumber: { $regex: search, $options: 'i' } },
    ];

    const [students, classes] = await Promise.all([
      Student.find(query).populate('classId').sort('nameEnglish'),
      Class.find({ isActive: true }).sort('order'),
    ]);

    res.render('institution/students/list', {
      title: 'Students | Institution', layout: 'institution',
      students, classes, filters: { classId, search }, institution,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.newStudentForm = async (req, res) => {
  const classes = await Class.find({ isActive: true }).sort('order');
  res.render('institution/students/form', {
    title: 'Add Student | Institution', layout: 'institution', isNew: true, classes,
  });
};

exports.createStudent = async (req, res) => {
  try {
    const { nameEnglish, nameArabic, fatherName, motherName, placeEnglish, placeArabic,
      dob, admissionYear, classId, contactNumber } = req.body;

    let photoKey, photoUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'students', req.file.mimetype);
      photoKey = up.key; photoUrl = up.url;
    }

    const student = await Student.create({
      nameEnglish, nameArabic, fatherName, motherName,
      placeEnglish, placeArabic, dob, admissionYear,
      classId, institutionId: req.session.institution.id,
      contactNumber, photoKey, photoUrl,
    });

    const username = student.regNumber;
    const password = `MISC@${student.regNumber}`;
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const user = await User.create({ username, passwordHash, role: 'student', profileRef: student._id, profileModel: 'Student' });
    await Student.findByIdAndUpdate(student._id, { userId: user._id });

    req.flash('success_msg', `Student registered! Login: ${username} | Password: ${password}`);
    res.redirect('/institution/students');
  } catch (err) {
    req.flash('error_msg', err.message || 'Failed to create student');
    res.redirect('/institution/students/new');
  }
};

exports.viewStudent = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const student = await Student.findOne({ _id: req.params.id, institutionId: institution._id }).populate('classId userId');
    if (!student) return res.redirect('/institution/students');
    res.render('institution/students/view', {
      title: `${student.nameEnglish} | Institution`, layout: 'institution', student,
    });
  } catch (err) {
    res.redirect('/institution/students');
  }
};

exports.editStudentForm = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const [student, classes] = await Promise.all([
      Student.findOne({ _id: req.params.id, institutionId: institution._id }).populate('classId'),
      Class.find({ isActive: true }).sort('order'),
    ]);
    if (!student) return res.redirect('/institution/students');
    res.render('institution/students/form', {
      title: 'Edit Student | Institution', layout: 'institution', isNew: false, student, classes,
    });
  } catch (err) {
    res.redirect('/institution/students');
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const update = { ...req.body };
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'students', req.file.mimetype);
      update.photoKey = up.key; update.photoUrl = up.url;
    }
    await Student.findOneAndUpdate({ _id: req.params.id, institutionId: institution._id }, update);
    req.flash('success_msg', 'Student updated');
    res.redirect('/institution/students');
  } catch (err) {
    req.flash('error_msg', 'Failed to update');
    res.redirect(`/institution/students/${req.params.id}/edit`);
  }
};

exports.examList = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const exams = await Exam.find({ isActive: true }).populate('classId').sort('-createdAt');
    const registrations = await ExamRegistration.find({ institutionId: institution._id }).select('examId studentId');

    const examRegCount = {};
    registrations.forEach(r => {
      const eid = r.examId.toString();
      examRegCount[eid] = (examRegCount[eid] || 0) + 1;
    });

    res.render('institution/exams/list', {
      title: 'Exams | Institution', layout: 'institution', exams, examRegCount, institution,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.bulkExamRegister = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const exam = await Exam.findById(req.params.examId);
    if (!exam) return res.json({ success: false, error: 'Exam not found' });

    const students = await Student.find({ institutionId: institution._id, classId: exam.classId, isActive: true });
    let registered = 0, skipped = 0;

    for (const student of students) {
      const existing = await ExamRegistration.findOne({ examId: exam._id, studentId: student._id });
      if (existing) { skipped++; continue; }
      await ExamRegistration.create({
        examId: exam._id,
        studentId: student._id,
        institutionId: institution._id,
        paymentStatus: exam.fee > 0 ? 'pending' : 'free',
      });
      registered++;
    }

    req.flash('success_msg', `Registered ${registered} students. ${skipped} already registered.`);
    res.redirect(`/institution/exams/${req.params.examId}/registrations`);
  } catch (err) {
    req.flash('error_msg', 'Failed to register students');
    res.redirect('/institution/exams');
  }
};

exports.examRegistrations = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const exam = await Exam.findById(req.params.examId).populate('classId');
    const registrations = await ExamRegistration.find({ examId: exam._id, institutionId: institution._id })
      .populate('studentId').sort('studentId.nameEnglish');
    res.render('institution/exams/registrations', {
      title: 'Exam Registrations | Institution', layout: 'institution',
      exam, registrations, institution,
    });
  } catch (err) {
    res.redirect('/institution/exams');
  }
};

exports.listReports = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const reports = await MonthlyReport.find({ institutionId: institution._id }).sort('-year -month');
    res.render('institution/reports/list', {
      title: 'Monthly Reports | Institution', layout: 'institution', reports, institution,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.newReportForm = (req, res) => {
  const now = new Date();
  res.render('institution/reports/form', {
    title: 'Submit Report | Institution', layout: 'institution',
    currentMonth: now.getMonth() + 1, currentYear: now.getFullYear(),
  });
};

exports.submitReport = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const { month, year, totalClassesHeld, totalWorkingDays, eventsOrProgrammesConducted,
      teacherTrainingsAttended, studentStrength, averageAttendance,
      academicProgress, issuesFaced, actionsTaken, remarks } = req.body;

    const existing = await MonthlyReport.findOne({ institutionId: institution._id, month, year });
    if (existing) {
      req.flash('error_msg', 'Report for this month already submitted');
      return res.redirect('/institution/reports');
    }

    const academicYear = Number(month) >= 6
      ? `${year}-${String(Number(year) + 1).slice(-2)}`
      : `${Number(year) - 1}-${String(year).slice(-2)}`;

    await MonthlyReport.create({
      institutionId: institution._id,
      month: Number(month), year: Number(year), academicYear,
      totalClassesHeld: Number(totalClassesHeld) || 0,
      totalWorkingDays: Number(totalWorkingDays) || 0,
      eventsOrProgrammesConducted, teacherTrainingsAttended,
      studentStrength: Number(studentStrength) || 0,
      averageAttendance: Number(averageAttendance) || 0,
      academicProgress, issuesFaced, actionsTaken, remarks,
      submittedBy: req.session.user.id,
    });

    req.flash('success_msg', 'Monthly report submitted successfully');
    res.redirect('/institution/reports');
  } catch (err) {
    req.flash('error_msg', err.message || 'Failed to submit report');
    res.redirect('/institution/reports/new');
  }
};

exports.listEvents = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const events = await Event.find({ status: 'active' }).sort('-createdAt');
    const registrationCounts = await EventRegistration.aggregate([
      { $match: { institutionId: institution._id } },
      { $group: { _id: '$eventId', total: { $sum: 1 }, paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } } } },
    ]);
    const regMap = {};
    registrationCounts.forEach(r => { regMap[r._id.toString()] = r; });

    res.render('institution/events/list', {
      title: 'Events | Institution', layout: 'institution', events, regMap, institution,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.eventRegistrations = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const event = await Event.findById(req.params.id);
    const registrations = await EventRegistration.find({
      eventId: req.params.id,
      institutionId: institution._id,
    }).populate('studentId').sort('-registeredAt');
    res.render('institution/events/registrations', {
      title: 'Event Registrations | Institution', layout: 'institution',
      event, registrations, institution,
    });
  } catch (err) {
    res.redirect('/institution/events');
  }
};

exports.exportRegistrations = async (req, res) => {
  try {
    const institution = await getInstitution(req);
    const registrations = await EventRegistration.find({
      eventId: req.params.id,
      institutionId: institution._id,
      paymentStatus: { $in: ['paid', 'free'] },
    }).populate('studentId');

    let csv = 'Name,Reg Number,Contact,Payment Status,Date\n';
    registrations.forEach(r => {
      csv += `"${r.studentId?.nameEnglish || ''}","${r.studentId?.regNumber || ''}","${r.studentId?.contactNumber || ''}","${r.paymentStatus}","${r.registeredAt ? new Date(r.registeredAt).toLocaleDateString('en-GB') : ''}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="event-reg-${req.params.id}.csv"`);
    res.send(csv);
  } catch (err) {
    res.redirect('/institution/events');
  }
};
