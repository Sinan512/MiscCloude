const Student = require('../models/Student');
const Exam = require('../models/Exam');
const ExamRegistration = require('../models/ExamRegistration');
const MarkSheet = require('../models/MarkSheet');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Payment = require('../models/Payment');
const Revaluation = require('../models/Revaluation');
const Subject = require('../models/Subject');
const { generateMarkSheet, generateHallTicket, generateReceipt } = require('../utils/pdfGenerator');
const { initiatePayment } = require('../utils/easebuzz');

const getStudent = async (req) => {
  return Student.findById(req.session.student?.id).populate('classId institutionId');
};

exports.dashboard = async (req, res) => {
  try {
    const student = await getStudent(req);
    if (!student) return res.redirect('/auth/logout');

    const [activeEvents, upcomingExams, recentResults] = await Promise.all([
      Event.find({ status: 'active', lastDateToApply: { $gte: new Date() } }).sort('startDate').limit(3),
      Exam.find({ isActive: true, registrationEndDate: { $gte: new Date() } }).populate('classId').limit(3),
      MarkSheet.find({ studentId: student._id, isPublished: true }).populate('examId').sort('-createdAt').limit(3),
    ]);

    const registeredEventIds = (await EventRegistration.find({ studentId: student._id }).select('eventId'))
      .map(r => r.eventId.toString());
    const registeredExamIds = (await ExamRegistration.find({ studentId: student._id }).select('examId'))
      .map(r => r.examId.toString());

    res.render('student/dashboard', {
      title: 'My Dashboard | MISC',
      layout: 'student',
      student,
      activeEvents: activeEvents.map(e => ({
        ...e.toObject(),
        isRegistered: registeredEventIds.includes(e._id.toString()),
      })),
      upcomingExams,
      recentResults,
      registeredExamIds,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/auth/login');
  }
};

exports.profile = async (req, res) => {
  try {
    const student = await getStudent(req);
    res.render('student/profile', {
      title: 'My Profile | MISC', layout: 'student', student,
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.examList = async (req, res) => {
  try {
    const student = await getStudent(req);
    const exams = await Exam.find({ isActive: true }).populate('classId').sort('-createdAt');
    const registrations = await ExamRegistration.find({ studentId: student._id });
    const regMap = {};
    registrations.forEach(r => { regMap[r.examId.toString()] = r; });

    res.render('student/exams/list', {
      title: 'Examinations | MISC', layout: 'student',
      exams, student, regMap: JSON.stringify(regMap),
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.registerForExam = async (req, res) => {
  try {
    const student = await getStudent(req);
    const exam = await Exam.findById(req.params.examId);
    if (!exam) return res.json({ success: false, error: 'Exam not found' });

    // Check already registered
    const existing = await ExamRegistration.findOne({ examId: exam._id, studentId: student._id });
    if (existing) return res.json({ success: false, error: 'Already registered' });

    // Check registration window
    const now = new Date();
    if (exam.registrationEndDate && now > exam.registrationEndDate) {
      return res.json({ success: false, error: 'Registration deadline passed' });
    }

    const reg = await ExamRegistration.create({
      examId: exam._id,
      studentId: student._id,
      institutionId: student.institutionId,
      paymentStatus: exam.fee > 0 ? 'pending' : 'free',
      amountPaid: exam.fee > 0 ? 0 : exam.fee,
    });

    if (exam.fee > 0) {
      // Initiate Easebuzz payment
      const paymentData = await initiatePayment({
        studentName: student.nameEnglish,
        studentEmail: `${student.regNumber}@misc.markaz.in`,
        studentPhone: student.contactNumber || '9999999999',
        amount: exam.fee,
        productInfo: `Exam Registration: ${exam.title}`,
        purpose: 'exam',
        referenceId: reg._id.toString(),
      });

      // Save payment record
      await Payment.create({
        txnId: paymentData.txnid,
        studentId: student._id,
        amount: exam.fee,
        purpose: 'exam',
        referenceId: reg._id,
        referenceModel: 'ExamRegistration',
        easebuzzHash: paymentData.params.hash,
      });

      return res.json({ success: true, requiresPayment: true, paymentData });
    }

    res.json({ success: true, requiresPayment: false, message: 'Registered successfully (free exam)' });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
};

exports.downloadHallTicket = async (req, res) => {
  try {
    const student = await getStudent(req);
    const exam = await Exam.findById(req.params.examId).populate('classId timetable.subjectId');
    const reg = await ExamRegistration.findOne({
      examId: exam._id, studentId: student._id,
      paymentStatus: { $in: ['paid', 'free'] },
    });

    if (!reg) {
      req.flash('error_msg', 'Hall ticket not available. Please complete payment first.');
      return res.redirect('/student/exams');
    }

    const pdfBuffer = await generateHallTicket({
      student,
      exam,
      registration: reg,
      institution: student.institutionId,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="hall-ticket-${student.regNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to generate hall ticket');
    res.redirect('/student/exams');
  }
};

exports.viewResult = async (req, res) => {
  try {
    const student = await getStudent(req);
    const markSheet = await MarkSheet.findOne({
      examId: req.params.examId,
      studentId: student._id,
      isPublished: true,
    }).populate('examId marks.subjectId classId');

    if (!markSheet) {
      req.flash('error_msg', 'Results not published yet');
      return res.redirect('/student/exams');
    }

    res.render('student/exams/result', {
      title: 'My Result | MISC', layout: 'student',
      student, markSheet, exam: markSheet.examId,
    });
  } catch (err) {
    res.redirect('/student/exams');
  }
};

exports.downloadMarkSheet = async (req, res) => {
  try {
    const student = await getStudent(req);
    const markSheet = await MarkSheet.findOne({
      examId: req.params.examId,
      studentId: student._id,
      isPublished: true,
    }).populate('examId marks.subjectId classId');

    if (!markSheet) return res.redirect('/student/exams');

    const pdfBuffer = await generateMarkSheet({
      student,
      exam: markSheet.examId,
      markSheet,
      institution: student.institutionId,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="marksheet-${student.regNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.redirect('/student/exams');
  }
};

exports.revaluationList = async (req, res) => {
  try {
    const student = await getStudent(req);
    const exams = await Exam.find({ isPublished: true }).populate('classId');
    const myApplications = await Revaluation.find({ studentId: student._id })
      .populate('examId subjectId');

    const subjects = await Subject.find({ classId: student.classId, isActive: true });
    const exam = await Exam.findOne({ classId: student.classId, isPublished: true }).sort('-createdAt');

    res.render('student/exams/revaluation', {
      title: 'Revaluation | MISC', layout: 'student',
      student, exams, myApplications, subjects, exam,
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.applyRevaluation = async (req, res) => {
  try {
    const student = await getStudent(req);
    const { examId, subjectId } = req.body;
    const exam = await Exam.findById(examId);
    if (!exam) return res.json({ success: false, error: 'Exam not found' });

    const existing = await Revaluation.findOne({ studentId: student._id, examId, subjectId });
    if (existing) return res.json({ success: false, error: 'Already applied for revaluation' });

    const ms = await MarkSheet.findOne({ examId, studentId: student._id, isPublished: true });
    const subjectMark = ms?.marks?.find(m => m.subjectId.toString() === subjectId);

    const rev = await Revaluation.create({
      studentId: student._id,
      examId,
      subjectId,
      originalMarks: subjectMark?.finalMarks || 0,
      paymentStatus: exam.fee > 0 ? 'pending' : 'free',
    });

    // If fee required, initiate payment
    const revFee = 50; // Standard revaluation fee
    const paymentData = await initiatePayment({
      studentName: student.nameEnglish,
      studentEmail: `${student.regNumber}@misc.markaz.in`,
      studentPhone: student.contactNumber || '9999999999',
      amount: revFee,
      productInfo: `Revaluation: ${exam.title}`,
      purpose: 'revaluation',
      referenceId: rev._id.toString(),
    });

    res.json({ success: true, paymentData, requiresPayment: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
};

exports.paymentHistory = async (req, res) => {
  try {
    const student = await getStudent(req);
    const payments = await Payment.find({ studentId: student._id, status: 'success' }).sort('-createdAt');
    res.render('student/payments', {
      title: 'Payment History | MISC', layout: 'student', student, payments,
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.downloadReceipt = async (req, res) => {
  try {
    const student = await getStudent(req);
    const payment = await Payment.findById(req.params.id);
    if (!payment || payment.studentId.toString() !== student._id.toString()) {
      return res.redirect('/student/payments');
    }

    const pdfBuffer = await generateReceipt({
      student,
      payment: { ...payment.toObject(), amountPaid: payment.amount, paymentId: payment.txnId, receiptNumber: payment.receiptNumber },
      purpose: payment.purpose,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${payment.txnId}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.redirect('/student/payments');
  }
};

exports.eventList = async (req, res) => {
  try {
    const student = await getStudent(req);
    const events = await Event.find({ status: 'active' }).sort('startDate');
    const myRegistrations = await EventRegistration.find({ studentId: student._id });
    const regMap = {};
    myRegistrations.forEach(r => { regMap[r.eventId.toString()] = r; });

    res.render('student/events/list', {
      title: 'Camps & Seminars | MISC', layout: 'student',
      student, events, regMap: JSON.stringify(regMap),
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.registerForEvent = async (req, res) => {
  try {
    const student = await getStudent(req);
    const event = await Event.findById(req.params.eventId);
    if (!event || event.status !== 'active') {
      return res.json({ success: false, error: 'Event not found or inactive' });
    }

    const existing = await EventRegistration.findOne({ eventId: event._id, studentId: student._id });
    if (existing) return res.json({ success: false, error: 'Already registered' });

    const now = new Date();
    if (event.lastDateToApply && now > event.lastDateToApply) {
      return res.json({ success: false, error: 'Registration deadline has passed' });
    }

    const reg = await EventRegistration.create({
      eventId: event._id,
      studentId: student._id,
      institutionId: student.institutionId,
      paymentStatus: event.isFree ? 'free' : 'pending',
      amountPaid: event.isFree ? 0 : 0,
    });

    if (!event.isFree && event.registrationFee > 0) {
      const paymentData = await initiatePayment({
        studentName: student.nameEnglish,
        studentEmail: `${student.regNumber}@misc.markaz.in`,
        studentPhone: student.contactNumber || '9999999999',
        amount: event.registrationFee,
        productInfo: `Camp Registration: ${event.title}`,
        purpose: 'event',
        referenceId: reg._id.toString(),
      });

      await Payment.create({
        txnId: paymentData.txnid,
        studentId: student._id,
        amount: event.registrationFee,
        purpose: 'event',
        referenceId: reg._id,
        referenceModel: 'EventRegistration',
        easebuzzHash: paymentData.params.hash,
      });

      return res.json({ success: true, requiresPayment: true, paymentData });
    }

    res.json({ success: true, requiresPayment: false, message: 'Registered for free event!' });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
};

exports.eventHistory = async (req, res) => {
  try {
    const student = await getStudent(req);
    const registrations = await EventRegistration.find({ studentId: student._id })
      .populate('eventId').sort('-registeredAt');
    res.render('student/events/history', {
      title: 'My Events | MISC', layout: 'student', student, registrations,
    });
  } catch (err) {
    res.redirect('/student/dashboard');
  }
};

exports.downloadEventReceipt = async (req, res) => {
  try {
    const student = await getStudent(req);
    const reg = await EventRegistration.findById(req.params.registrationId).populate('eventId');
    if (!reg) return res.redirect('/student/events/history');

    const payment = await Payment.findOne({ referenceId: reg._id, status: 'success' });

    const pdfBuffer = await generateReceipt({
      student,
      payment: payment || { txnId: reg._id, amountPaid: reg.amountPaid, paidAt: reg.paidAt, receiptNumber: reg._id.toString().substring(0, 8).toUpperCase() },
      purpose: `Camp: ${reg.eventId?.title}`,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="event-receipt-${reg._id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.redirect('/student/events/history');
  }
};
