const User = require('../models/User');
const Institution = require('../models/Institution');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const MonthlyReport = require('../models/MonthlyReport');
const Enquiry = require('../models/Enquiry');
const MarkSheet = require('../models/MarkSheet');
const { uploadToR2 } = require('../config/r2');
const crypto = require('crypto');

// ─── Dashboard ────────────────────────────────────────────────────────────────
exports.dashboard = async (req, res) => {
  try {
    const [
      totalStudents, totalInstitutions, totalFaculty,
      pendingReports, newEnquiries, activeEvents,
    ] = await Promise.all([
      Student.countDocuments({ isActive: true }),
      Institution.countDocuments({ isActive: true }),
      Faculty.countDocuments({ isActive: true }),
      MonthlyReport.countDocuments({ status: 'submitted' }),
      Enquiry.countDocuments({ status: 'new' }),
      Event.countDocuments({ status: 'active' }),
    ]);

    res.render('admin/dashboard', {
      title: 'Admin Dashboard | MISC',
      layout: 'admin',
      stats: { totalStudents, totalInstitutions, totalFaculty, pendingReports, newEnquiries, activeEvents },
    });
  } catch (err) {
    console.error(err);
    res.render('admin/dashboard', { title: 'Dashboard', layout: 'admin' });
  }
};

// ─── Institutions ────────────────────────────────────────────────────────────
exports.listInstitutions = async (req, res) => {
  try {
    const institutions = await Institution.find().sort('name');
    res.render('admin/institutions/list', {
      title: 'Institutions | Admin',
      layout: 'admin',
      institutions,
    });
  } catch (err) {
    req.flash('error_msg', 'Failed to load institutions');
    res.redirect('/admin/dashboard');
  }
};

exports.newInstitutionForm = async (req, res) => {
  res.render('admin/institutions/form', {
    title: 'Add Institution | Admin',
    layout: 'admin',
    isNew: true,
  });
};

exports.createInstitution = async (req, res) => {
  try {
    const { name, nameArabic, code, address, phone, email, principalName, type, whatsappGroupLink } = req.body;

    // Create login credentials
    const username = code || name.toLowerCase().replace(/\s+/g, '.').substring(0, 20);
    const password = `MISC@${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');

    const user = await User.create({ username, passwordHash, role: 'institution' });

    let logoKey, logoUrl;
    if (req.file) {
      const uploaded = await uploadToR2(req.file.buffer, req.file.originalname, 'institutions', req.file.mimetype);
      logoKey = uploaded.key;
      logoUrl = uploaded.url;
    }

    const institution = await Institution.create({
      name, nameArabic, code, address, phone, email,
      principalName, type: type || 'affiliated', whatsappGroupLink,
      userId: user._id, logoKey, logoUrl,
    });

    await User.findByIdAndUpdate(user._id, {
      profileRef: institution._id,
      profileModel: 'Institution',
    });

    req.flash('success_msg', `Institution created! Login: ${username} | Password: ${password}`);
    res.redirect('/admin/institutions');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', err.message || 'Failed to create institution');
    res.redirect('/admin/institutions/new');
  }
};

exports.editInstitutionForm = async (req, res) => {
  try {
    const institution = await Institution.findById(req.params.id);
    if (!institution) { req.flash('error_msg', 'Not found'); return res.redirect('/admin/institutions'); }
    res.render('admin/institutions/form', {
      title: 'Edit Institution | Admin',
      layout: 'admin',
      institution,
      isNew: false,
    });
  } catch (err) {
    res.redirect('/admin/institutions');
  }
};

exports.updateInstitution = async (req, res) => {
  try {
    const { name, nameArabic, code, address, phone, email, principalName, type, whatsappGroupLink, isActive } = req.body;
    const update = { name, nameArabic, code, address, phone, email, principalName, type, whatsappGroupLink, isActive: isActive === 'on' };

    if (req.file) {
      const uploaded = await uploadToR2(req.file.buffer, req.file.originalname, 'institutions', req.file.mimetype);
      update.logoKey = uploaded.key;
      update.logoUrl = uploaded.url;
    }

    await Institution.findByIdAndUpdate(req.params.id, update);
    req.flash('success_msg', 'Institution updated successfully');
    res.redirect('/admin/institutions');
  } catch (err) {
    req.flash('error_msg', 'Failed to update');
    res.redirect(`/admin/institutions/${req.params.id}/edit`);
  }
};

exports.deleteInstitution = async (req, res) => {
  try {
    const inst = await Institution.findByIdAndDelete(req.params.id);
    if (inst?.userId) await User.findByIdAndDelete(inst.userId);
    req.flash('success_msg', 'Institution deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/institutions');
};

// ─── Classes ────────────────────────────────────────────────────────────────
exports.listClasses = async (req, res) => {
  try {
    const classes = await Class.find().sort('order');
    res.render('admin/classes/list', { title: 'Classes | Admin', layout: 'admin', classes });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.createClass = async (req, res) => {
  try {
    const { name, nameEnglish, order } = req.body;
    await Class.create({ name, nameEnglish, order: order || 1 });
    req.flash('success_msg', 'Class added');
  } catch (err) {
    req.flash('error_msg', err.message || 'Failed to add class');
  }
  res.redirect('/admin/classes');
};

exports.updateClass = async (req, res) => {
  try {
    const { name, nameEnglish, order, isActive } = req.body;
    await Class.findByIdAndUpdate(req.params.id, { name, nameEnglish, order, isActive: isActive === 'on' });
    req.flash('success_msg', 'Class updated');
  } catch (err) {
    req.flash('error_msg', 'Failed to update class');
  }
  res.redirect('/admin/classes');
};

exports.deleteClass = async (req, res) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Class deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete class');
  }
  res.redirect('/admin/classes');
};

// ─── Subjects ────────────────────────────────────────────────────────────────
exports.listSubjects = async (req, res) => {
  try {
    const classes = await Class.find({ isActive: true }).sort('order');
    const subjects = await Subject.find().populate('classId').sort('classId order');
    res.render('admin/subjects/list', { title: 'Subjects | Admin', layout: 'admin', subjects, classes });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, nameArabic, classId, maxMarks, order } = req.body;
    await Subject.create({ name, nameArabic, classId, maxMarks: maxMarks || 100, order: order || 1 });
    req.flash('success_msg', 'Subject added');
  } catch (err) {
    req.flash('error_msg', err.message || 'Failed to add subject');
  }
  res.redirect('/admin/subjects');
};

exports.updateSubject = async (req, res) => {
  try {
    const { name, nameArabic, classId, maxMarks, order, isActive } = req.body;
    await Subject.findByIdAndUpdate(req.params.id, { name, nameArabic, classId, maxMarks, order, isActive: isActive === 'on' });
    req.flash('success_msg', 'Subject updated');
  } catch (err) {
    req.flash('error_msg', 'Failed to update subject');
  }
  res.redirect('/admin/subjects');
};

exports.deleteSubject = async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Subject deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/subjects');
};

// ─── Students ────────────────────────────────────────────────────────────────
exports.listStudents = async (req, res) => {
  try {
    const { institution, classId, search } = req.query;
    const query = {};
    if (institution) query.institutionId = institution;
    if (classId) query.classId = classId;
    if (search) query.$or = [
      { nameEnglish: { $regex: search, $options: 'i' } },
      { regNumber: { $regex: search, $options: 'i' } },
    ];

    const [students, institutions, classes] = await Promise.all([
      Student.find(query).populate('classId institutionId').sort('nameEnglish'),
      Institution.find({ isActive: true }).sort('name'),
      Class.find({ isActive: true }).sort('order'),
    ]);

    res.render('admin/students/list', {
      title: 'Students | Admin',
      layout: 'admin',
      students, institutions, classes,
      filters: { institution, classId, search },
    });
  } catch (err) {
    console.error(err);
    res.redirect('/admin/dashboard');
  }
};

exports.newStudentForm = async (req, res) => {
  const [institutions, classes] = await Promise.all([
    Institution.find({ isActive: true }).sort('name'),
    Class.find({ isActive: true }).sort('order'),
  ]);
  res.render('admin/students/form', {
    title: 'Add Student | Admin',
    layout: 'admin',
    isNew: true,
    institutions, classes,
  });
};

exports.createStudent = async (req, res) => {
  try {
    const { nameEnglish, nameArabic, fatherName, motherName, placeEnglish, placeArabic,
      dob, admissionYear, classId, institutionId, contactNumber } = req.body;

    let photoKey, photoUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'students', req.file.mimetype);
      photoKey = up.key; photoUrl = up.url;
    }

    const student = await Student.create({
      nameEnglish, nameArabic, fatherName, motherName,
      placeEnglish, placeArabic, dob, admissionYear,
      classId, institutionId, contactNumber, photoKey, photoUrl,
    });

    // Create student login
    const username = student.regNumber;
    const password = `MISC@${student.regNumber}`;
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const user = await User.create({ username, passwordHash, role: 'student', profileRef: student._id, profileModel: 'Student' });
    await Student.findByIdAndUpdate(student._id, { userId: user._id });

    req.flash('success_msg', `Student registered! Login: ${username} | Password: ${password}`);
    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', err.message || 'Failed to create student');
    res.redirect('/admin/students/new');
  }
};

exports.viewStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).populate('classId institutionId userId');
    if (!student) return res.redirect('/admin/students');
    res.render('admin/students/view', { title: `${student.nameEnglish} | Admin`, layout: 'admin', student });
  } catch (err) {
    res.redirect('/admin/students');
  }
};

exports.editStudentForm = async (req, res) => {
  try {
    const [student, institutions, classes] = await Promise.all([
      Student.findById(req.params.id).populate('classId institutionId'),
      Institution.find({ isActive: true }).sort('name'),
      Class.find({ isActive: true }).sort('order'),
    ]);
    if (!student) return res.redirect('/admin/students');
    res.render('admin/students/form', {
      title: 'Edit Student | Admin', layout: 'admin',
      isNew: false, student, institutions, classes,
    });
  } catch (err) {
    res.redirect('/admin/students');
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const { nameEnglish, nameArabic, fatherName, motherName, placeEnglish, placeArabic,
      dob, admissionYear, classId, institutionId, contactNumber, isActive } = req.body;
    const update = { nameEnglish, nameArabic, fatherName, motherName, placeEnglish, placeArabic,
      dob, admissionYear, classId, institutionId, contactNumber, isActive: isActive === 'on' };

    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'students', req.file.mimetype);
      update.photoKey = up.key; update.photoUrl = up.url;
    }
    await Student.findByIdAndUpdate(req.params.id, update);
    req.flash('success_msg', 'Student updated');
    res.redirect('/admin/students');
  } catch (err) {
    req.flash('error_msg', 'Failed to update');
    res.redirect(`/admin/students/${req.params.id}/edit`);
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    const s = await Student.findByIdAndDelete(req.params.id);
    if (s?.userId) await User.findByIdAndDelete(s.userId);
    req.flash('success_msg', 'Student deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/students');
};

// ─── Faculty ────────────────────────────────────────────────────────────────
exports.listFaculty = async (req, res) => {
  try {
    const [faculty, institutions] = await Promise.all([
      Faculty.find().populate('institutionId').sort('nameEnglish'),
      Institution.find({ isActive: true }).sort('name'),
    ]);
    res.render('admin/faculty/list', { title: 'Faculty | Admin', layout: 'admin', faculty, institutions });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.newFacultyForm = async (req, res) => {
  const institutions = await Institution.find({ isActive: true }).sort('name');
  res.render('admin/faculty/form', {
    title: 'Add Faculty | Admin', layout: 'admin', isNew: true, institutions,
  });
};

exports.createFaculty = async (req, res) => {
  try {
    const { nameEnglish, nameArabic, placeEnglish, placeArabic, designation,
      islamicQualification, academicQualification, joiningYear, previousExperience,
      contactNumber, institutionId } = req.body;

    let photoKey, photoUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'faculty', req.file.mimetype);
      photoKey = up.key; photoUrl = up.url;
    }

    const faculty = await Faculty.create({
      nameEnglish, nameArabic, placeEnglish, placeArabic, designation,
      islamicQualification, academicQualification, joiningYear,
      previousExperience, contactNumber, institutionId, photoKey, photoUrl,
    });

    const username = faculty.facultyId;
    const password = `MISC@${faculty.facultyId}`;
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const user = await User.create({ username, passwordHash, role: 'faculty', profileRef: faculty._id, profileModel: 'Faculty' });
    await Faculty.findByIdAndUpdate(faculty._id, { userId: user._id });

    req.flash('success_msg', `Faculty created! Login: ${username} | Password: ${password}`);
    res.redirect('/admin/faculty');
  } catch (err) {
    req.flash('error_msg', err.message || 'Failed to create faculty');
    res.redirect('/admin/faculty/new');
  }
};

exports.editFacultyForm = async (req, res) => {
  try {
    const [faculty, institutions] = await Promise.all([
      Faculty.findById(req.params.id).populate('institutionId'),
      Institution.find({ isActive: true }).sort('name'),
    ]);
    if (!faculty) return res.redirect('/admin/faculty');
    res.render('admin/faculty/form', {
      title: 'Edit Faculty | Admin', layout: 'admin', isNew: false, faculty, institutions,
    });
  } catch (err) {
    res.redirect('/admin/faculty');
  }
};

exports.updateFaculty = async (req, res) => {
  try {
    const update = { ...req.body, isActive: req.body.isActive === 'on' };
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'faculty', req.file.mimetype);
      update.photoKey = up.key; update.photoUrl = up.url;
    }
    await Faculty.findByIdAndUpdate(req.params.id, update);
    req.flash('success_msg', 'Faculty updated');
    res.redirect('/admin/faculty');
  } catch (err) {
    req.flash('error_msg', 'Failed to update');
    res.redirect(`/admin/faculty/${req.params.id}/edit`);
  }
};

exports.deleteFaculty = async (req, res) => {
  try {
    const f = await Faculty.findByIdAndDelete(req.params.id);
    if (f?.userId) await User.findByIdAndDelete(f.userId);
    req.flash('success_msg', 'Faculty deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/faculty');
};

// ─── Events ────────────────────────────────────────────────────────────────
exports.listEvents = async (req, res) => {
  try {
    const events = await Event.find().sort('-createdAt');
    res.render('admin/events/list', { title: 'Events/Camps | Admin', layout: 'admin', events });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.newEventForm = (req, res) => {
  res.render('admin/events/form', { title: 'New Event | Admin', layout: 'admin', isNew: true });
};

exports.createEvent = async (req, res) => {
  try {
    const { title, description, syllabusText, startDate, endDate, venue,
      lastDateToApply, registrationFee, whatsappGroupLink, status } = req.body;

    let syllabusFileKey, syllabusFileUrl;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'events', req.file.mimetype);
      syllabusFileKey = up.key; syllabusFileUrl = up.url;
    }

    await Event.create({
      title, description, syllabusText, startDate, endDate, venue,
      lastDateToApply, registrationFee: Number(registrationFee) || 0,
      isFree: !registrationFee || Number(registrationFee) === 0,
      whatsappGroupLink, status: status || 'inactive',
      syllabusFileKey, syllabusFileUrl,
      createdBy: req.session.user.id,
    });
    req.flash('success_msg', 'Event created successfully');
    res.redirect('/admin/events');
  } catch (err) {
    req.flash('error_msg', err.message);
    res.redirect('/admin/events/new');
  }
};

exports.editEventForm = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.redirect('/admin/events');
    res.render('admin/events/form', { title: 'Edit Event | Admin', layout: 'admin', event, isNew: false });
  } catch (err) {
    res.redirect('/admin/events');
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const update = { ...req.body, registrationFee: Number(req.body.registrationFee) || 0 };
    update.isFree = !update.registrationFee;
    if (req.file) {
      const up = await uploadToR2(req.file.buffer, req.file.originalname, 'events', req.file.mimetype);
      update.syllabusFileKey = up.key; update.syllabusFileUrl = up.url;
    }
    await Event.findByIdAndUpdate(req.params.id, update);
    req.flash('success_msg', 'Event updated');
    res.redirect('/admin/events');
  } catch (err) {
    req.flash('error_msg', 'Failed to update event');
    res.redirect(`/admin/events/${req.params.id}/edit`);
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Event deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/events');
};

exports.toggleEventStatus = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.json({ success: false });
    event.status = event.status === 'active' ? 'inactive' : 'active';
    await event.save();
    res.json({ success: true, status: event.status });
  } catch (err) {
    res.json({ success: false });
  }
};

exports.eventRegistrations = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    const registrations = await EventRegistration.find({ eventId: req.params.id })
      .populate('studentId institutionId').sort('-registeredAt');
    res.render('admin/events/registrations', {
      title: 'Event Registrations | Admin', layout: 'admin', event, registrations,
    });
  } catch (err) {
    res.redirect('/admin/events');
  }
};

exports.exportEventRegistrations = async (req, res) => {
  try {
    const registrations = await EventRegistration.find({ eventId: req.params.id, paymentStatus: { $in: ['paid', 'free'] } })
      .populate('studentId institutionId');

    let csv = 'Name,Reg Number,Contact,Institution,Payment Status,Paid At\n';
    registrations.forEach(r => {
      csv += `"${r.studentId?.nameEnglish || ''}","${r.studentId?.regNumber || ''}","${r.studentId?.contactNumber || ''}","${r.institutionId?.name || ''}","${r.paymentStatus}","${r.paidAt ? new Date(r.paidAt).toLocaleDateString('en-GB') : ''}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="registrations-${req.params.id}.csv"`);
    res.send(csv);
  } catch (err) {
    req.flash('error_msg', 'Export failed');
    res.redirect(`/admin/events/${req.params.id}/registrations`);
  }
};

// ─── Monthly Reports ──────────────────────────────────────────────────────────
exports.listMonthlyReports = async (req, res) => {
  try {
    const reports = await MonthlyReport.find().populate('institutionId').sort('-year -month');
    res.render('admin/reports/list', { title: 'Monthly Reports | Admin', layout: 'admin', reports });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.viewMonthlyReport = async (req, res) => {
  try {
    const report = await MonthlyReport.findById(req.params.id).populate('institutionId submittedBy');
    if (!report) return res.redirect('/admin/reports');
    res.render('admin/reports/view', { title: 'View Report | Admin', layout: 'admin', report });
  } catch (err) {
    res.redirect('/admin/reports');
  }
};

exports.acknowledgeReport = async (req, res) => {
  try {
    await MonthlyReport.findByIdAndUpdate(req.params.id, {
      status: 'acknowledged',
      adminRemarks: req.body.adminRemarks || '',
    });
    req.flash('success_msg', 'Report acknowledged');
  } catch (err) {
    req.flash('error_msg', 'Failed');
  }
  res.redirect(`/admin/reports/${req.params.id}`);
};

// ─── Enquiries ────────────────────────────────────────────────────────────────
exports.listEnquiries = async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort('-createdAt');
    res.render('admin/enquiries/list', { title: 'Enquiries | Admin', layout: 'admin', enquiries });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.viewEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status: 'read' }, { new: true });
    if (!enquiry) return res.redirect('/admin/enquiries');
    res.render('admin/enquiries/view', { title: 'Enquiry | Admin', layout: 'admin', enquiry });
  } catch (err) {
    res.redirect('/admin/enquiries');
  }
};

exports.updateEnquiryStatus = async (req, res) => {
  try {
    const { status, adminReply } = req.body;
    await Enquiry.findByIdAndUpdate(req.params.id, { status, adminReply, repliedAt: new Date() });
    req.flash('success_msg', 'Enquiry updated');
  } catch (err) {
    req.flash('error_msg', 'Failed');
  }
  res.redirect(`/admin/enquiries/${req.params.id}`);
};
