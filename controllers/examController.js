const Exam = require('../models/Exam');
const ExamRegistration = require('../models/ExamRegistration');
const MarkSheet = require('../models/MarkSheet');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Institution = require('../models/Institution');
const Faculty = require('../models/Faculty');
const Revaluation = require('../models/Revaluation');
const { generateHallTicket, generateMarkSheet } = require('../utils/pdfGenerator');

// ─── Grading Helpers ─────────────────────────────────────────────────────────
const PASS_MARK_PCT = 35;

function computeSubjectGrade(marks, maxMarks) {
  if (maxMarks === 0) return { grade: '-', isPassed: false };
  const pct = (marks / maxMarks) * 100;
  let grade;
  if (pct >= 90) grade = 'ممتاز';
  else if (pct >= 80) grade = 'جيد جداً';
  else if (pct >= 65) grade = 'جيد';
  else if (pct >= 50) grade = 'مقبول';
  else if (pct >= 35) grade = 'ضعيف';
  else grade = 'ضعيف جداً';
  return { grade, isPassed: pct >= PASS_MARK_PCT };
}

function computeOverallGrade(pct) {
  if (pct >= 90) return 'ممتاز';
  if (pct >= 80) return 'جيد جداً';
  if (pct >= 65) return 'جيد';
  if (pct >= 50) return 'مقبول';
  if (pct >= 35) return 'ضعيف';
  return 'ضعيف جداً';
}

function computeResultStatus(marks) {
  const failedCount = marks.filter(m => !m.isMalpractice && !m.isPassed).length;
  if (failedCount >= 4) return { status: 'راسب', failedCount };
  if (failedCount >= 1) return { status: 'موقوف', failedCount };
  return { status: 'ناجح', failedCount };
}

// ─── Admin: List Exams ────────────────────────────────────────────────────────
exports.adminListExams = async (req, res) => {
  try {
    const exams = await Exam.find().populate('classId').sort('-createdAt');
    res.render('admin/exams/list', { title: 'Exams | Admin', layout: 'admin', exams });
  } catch (err) {
    req.flash('error_msg', 'Failed to load exams');
    res.redirect('/admin/dashboard');
  }
};

exports.adminNewExamForm = async (req, res) => {
  const classes = await Class.find({ isActive: true }).sort('order');
  res.render('admin/exams/form', { title: 'New Exam | Admin', layout: 'admin', isNew: true, classes });
};

exports.adminCreateExam = async (req, res) => {
  try {
    const { title, type, academicYear, classId, startDate, endDate,
      registrationStartDate, registrationEndDate, fee, hallTicketDate } = req.body;

    await Exam.create({
      title, type, academicYear, classId, startDate, endDate,
      registrationStartDate, registrationEndDate,
      fee: Number(fee) || 0, hallTicketDate,
    });
    req.flash('success_msg', 'Exam created successfully');
    res.redirect('/admin/exams');
  } catch (err) {
    req.flash('error_msg', err.message);
    res.redirect('/admin/exams/new');
  }
};

exports.adminViewExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('classId timetable.subjectId');
    if (!exam) return res.redirect('/admin/exams');
    const regCount = await ExamRegistration.countDocuments({ examId: exam._id });
    const subjects = await Subject.find({ classId: exam.classId?._id, isActive: true }).sort('order');
    res.render('admin/exams/view', {
      title: `${exam.title} | Admin`, layout: 'admin', exam, regCount, subjects,
    });
  } catch (err) {
    res.redirect('/admin/exams');
  }
};

exports.adminEditExamForm = async (req, res) => {
  try {
    const [exam, classes] = await Promise.all([
      Exam.findById(req.params.id).populate('classId'),
      Class.find({ isActive: true }).sort('order'),
    ]);
    if (!exam) return res.redirect('/admin/exams');
    res.render('admin/exams/form', {
      title: 'Edit Exam | Admin', layout: 'admin', isNew: false, exam, classes,
    });
  } catch (err) {
    res.redirect('/admin/exams');
  }
};

exports.adminUpdateExam = async (req, res) => {
  try {
    await Exam.findByIdAndUpdate(req.params.id, {
      ...req.body,
      fee: Number(req.body.fee) || 0,
    });
    req.flash('success_msg', 'Exam updated');
    res.redirect(`/admin/exams/${req.params.id}`);
  } catch (err) {
    req.flash('error_msg', 'Failed to update');
    res.redirect(`/admin/exams/${req.params.id}/edit`);
  }
};

exports.adminDeleteExam = async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Exam deleted');
  } catch (err) {
    req.flash('error_msg', 'Failed to delete');
  }
  res.redirect('/admin/exams');
};

// ─── Admin: Mark Entry ────────────────────────────────────────────────────────
exports.adminMarkEntry = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).populate('classId');
    if (!exam) return res.redirect('/admin/exams');

    const { institutionId, search } = req.query;
    const studentQuery = { classId: exam.classId._id, isActive: true };
    if (institutionId) studentQuery.institutionId = institutionId;
    if (search) studentQuery.$or = [
      { nameEnglish: { $regex: search, $options: 'i' } },
      { regNumber: { $regex: search, $options: 'i' } },
    ];

    const [students, subjects, institutions, registrations] = await Promise.all([
      Student.find(studentQuery).populate('institutionId').sort('nameEnglish'),
      Subject.find({ classId: exam.classId._id, isActive: true }).sort('order'),
      Institution.find({ isActive: true }).sort('name'),
      ExamRegistration.find({ examId: exam._id }).select('studentId paymentStatus'),
    ]);

    const regMap = {};
    registrations.forEach(r => { regMap[r.studentId.toString()] = r; });

    const markSheets = await MarkSheet.find({ examId: exam._id }).select('studentId marks');
    const msMap = {};
    markSheets.forEach(ms => { msMap[ms.studentId.toString()] = ms; });

    res.render('admin/exams/mark-entry', {
      title: 'Mark Entry | Admin', layout: 'admin',
      exam, students, subjects, institutions,
      regMap: JSON.stringify(regMap),
      msMap: JSON.stringify(msMap),
      filters: { institutionId, search },
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to load mark entry');
    res.redirect(`/admin/exams/${req.params.examId}`);
  }
};

exports.adminSaveMarks = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).populate('classId');
    const { marksData } = req.body; // JSON string

    const entries = JSON.parse(marksData);

    for (const entry of entries) {
      const { studentId, marks } = entry;
      const student = await Student.findById(studentId);
      if (!student) continue;

      const subjects = await Subject.find({ classId: exam.classId._id, isActive: true }).sort('order');

      const processedMarks = subjects.map(subj => {
        const raw = marks[subj._id.toString()] || {};
        const marksObtained = raw.isMalpractice ? 0 : Number(raw.marksObtained || 0);
        const { grade, isPassed } = raw.isMalpractice
          ? { grade: 'غش', isPassed: false }
          : computeSubjectGrade(marksObtained, subj.maxMarks);

        return {
          subjectId: subj._id,
          marksObtained,
          maxMarks: subj.maxMarks,
          isMalpractice: !!raw.isMalpractice,
          moderationMarks: 0,
          finalMarks: marksObtained,
          grade,
          isPassed,
        };
      });

      const totalMarks = processedMarks.reduce((s, m) => s + (m.isMalpractice ? 0 : m.finalMarks), 0);
      const totalMaxMarks = processedMarks.reduce((s, m) => s + m.maxMarks, 0);
      const percentage = totalMaxMarks > 0 ? (totalMarks / totalMaxMarks) * 100 : 0;
      const overallGrade = computeOverallGrade(percentage);
      const { status, failedCount } = computeResultStatus(processedMarks);

      // Moderation eligibility: all subjects must have >= 20% marks
      const moderationEligible = processedMarks.every(m =>
        m.isMalpractice ? false : (m.marksObtained / m.maxMarks) >= 0.2
      );

      await MarkSheet.findOneAndUpdate(
        { examId: exam._id, studentId },
        {
          examId: exam._id,
          studentId,
          institutionId: student.institutionId,
          classId: student.classId,
          academicYear: exam.academicYear,
          marks: processedMarks,
          totalMarks,
          totalMaxMarks,
          percentage,
          overallGrade,
          resultStatus: status,
          failedSubjectsCount: failedCount,
          moderationEligible,
          isPublished: false,
          enteredBy: req.session.user.id,
          enteredAt: new Date(),
        },
        { upsert: true, new: true }
      );
    }

    req.flash('success_msg', 'Marks saved successfully');
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
};

// ─── Admin: Apply Moderation ──────────────────────────────────────────────────
exports.adminApplyModeration = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('classId');
    if (!exam) return res.json({ success: false, error: 'Exam not found' });

    const { moderationData } = req.body; // { subjectId: moderationMarks }
    const modDist = JSON.parse(moderationData || '{}');

    // Validate: total moderation <= 5% of total max marks
    const subjects = await Subject.find({ classId: exam.classId._id, isActive: true });
    const totalMaxMarks = subjects.reduce((s, subj) => s + subj.maxMarks, 0);
    const maxAllowedModeration = Math.floor(totalMaxMarks * 0.05);
    const totalModeration = Object.values(modDist).reduce((s, v) => s + Number(v), 0);

    if (totalModeration > maxAllowedModeration) {
      return res.json({ success: false, error: `Total moderation (${totalModeration}) exceeds 5% limit (${maxAllowedModeration})` });
    }

    // Apply moderation to all eligible mark sheets
    const markSheets = await MarkSheet.find({ examId: exam._id, moderationEligible: true });

    for (const ms of markSheets) {
      let newTotalMarks = 0;
      const updatedMarks = ms.marks.map(m => {
        const subjId = m.subjectId.toString();
        const modMarks = Number(modDist[subjId] || 0);
        const finalMarks = m.isMalpractice ? 0 : Math.min(m.marksObtained + modMarks, m.maxMarks);
        const { grade, isPassed } = m.isMalpractice
          ? { grade: 'غش', isPassed: false }
          : computeSubjectGrade(finalMarks, m.maxMarks);
        newTotalMarks += m.isMalpractice ? 0 : finalMarks;
        return { ...m.toObject(), moderationMarks: modMarks, finalMarks, grade, isPassed };
      });

      const percentage = ms.totalMaxMarks > 0 ? (newTotalMarks / ms.totalMaxMarks) * 100 : 0;
      const overallGrade = computeOverallGrade(percentage);
      const { status, failedCount } = computeResultStatus(updatedMarks);
      const isScholarship = updatedMarks.every(m => !m.isMalpractice && (m.finalMarks / m.maxMarks) >= 0.5);

      await MarkSheet.findByIdAndUpdate(ms._id, {
        marks: updatedMarks,
        totalMarks: newTotalMarks,
        percentage,
        overallGrade,
        resultStatus: status,
        failedSubjectsCount: failedCount,
        isScholarship,
      });
    }

    // Save moderation distribution to exam
    const modDistArr = Object.entries(modDist).map(([subjectId, marks]) => ({ subjectId, moderationMarks: Number(marks) }));
    await Exam.findByIdAndUpdate(exam._id, {
      moderationApplied: true,
      moderationDistribution: modDistArr,
    });

    // Compute ranks (per class, only passed without moderation not enough — actually rank for all who passed)
    await computeRanks(exam._id);

    req.flash('success_msg', 'Moderation applied and ranks computed');
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
};

async function computeRanks(examId) {
  // Get all passed mark sheets (ناجح) grouped by class
  const markSheets = await MarkSheet.find({ examId, resultStatus: 'ناجح' })
    .populate('classId').sort('-percentage');

  // Group by classId
  const byClass = {};
  markSheets.forEach(ms => {
    const cid = ms.classId._id.toString();
    if (!byClass[cid]) byClass[cid] = [];
    byClass[cid].push(ms);
  });

  for (const classId in byClass) {
    const sorted = byClass[classId];
    // Only rank those who passed with NO moderation removed (check moderationEligible)
    // Per SRS: rank only students who passed without moderation (moderationEligible=false means they got moderation)
    // Actually SRS says: rank only those who passed without moderation marks
    const withoutMod = sorted.filter(ms => {
      const totalMod = ms.marks.reduce((s, m) => s + (m.moderationMarks || 0), 0);
      return totalMod === 0; // no moderation applied
    });

    for (let i = 0; i < sorted.length; i++) {
      const ms = sorted[i];
      const totalMod = ms.marks.reduce((s, m) => s + (m.moderationMarks || 0), 0);
      const rank = totalMod === 0 && i < 3 ? i + 1 : null;
      await MarkSheet.findByIdAndUpdate(ms._id, { rank });
    }
  }
}

// ─── Admin: Publish Results ───────────────────────────────────────────────────
exports.adminPublishResults = async (req, res) => {
  try {
    await MarkSheet.updateMany({ examId: req.params.id }, { isPublished: true });
    await Exam.findByIdAndUpdate(req.params.id, { isPublished: true });
    req.flash('success_msg', 'Results published to students');
    res.redirect(`/admin/exams/${req.params.id}`);
  } catch (err) {
    req.flash('error_msg', 'Failed to publish results');
    res.redirect(`/admin/exams/${req.params.id}`);
  }
};

// ─── Admin: View Results ──────────────────────────────────────────────────────
exports.adminViewResults = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).populate('classId');
    if (!exam) return res.redirect('/admin/exams');

    const { institutionId, status, withMod } = req.query;
    const query = { examId: exam._id };
    if (institutionId) query.institutionId = institutionId;
    if (status) query.resultStatus = status;

    const [markSheets, institutions] = await Promise.all([
      MarkSheet.find(query)
        .populate('studentId institutionId marks.subjectId')
        .sort('-percentage'),
      Institution.find({ isActive: true }).sort('name'),
    ]);

    // Analytics
    const total = markSheets.length;
    const passed = markSheets.filter(ms => ms.resultStatus === 'ناجح').length;
    const passPercent = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;
    const scholarships = markSheets.filter(ms => ms.isScholarship).length;
    const rankHolders = markSheets.filter(ms => ms.rank && ms.rank <= 3).length;

    // Institution-wise performance
    const instPerf = {};
    markSheets.forEach(ms => {
      const instId = ms.institutionId?._id?.toString();
      const instName = ms.institutionId?.name || 'Unknown';
      if (!instPerf[instId]) instPerf[instId] = { name: instName, total: 0, passed: 0, scholarships: 0 };
      instPerf[instId].total++;
      if (ms.resultStatus === 'ناجح') instPerf[instId].passed++;
      if (ms.isScholarship) instPerf[instId].scholarships++;
    });

    const instPerfArr = Object.values(instPerf).map(p => ({
      ...p,
      passPercent: p.total > 0 ? ((p.passed / p.total) * 100).toFixed(1) : 0,
    })).sort((a, b) => b.passPercent - a.passPercent);

    // Rank holders (top 3 per class)
    const rankHoldersList = markSheets.filter(ms => ms.rank && ms.rank <= 3).sort((a, b) => a.rank - b.rank);

    res.render('admin/exams/results', {
      title: `Results: ${exam.title} | Admin`,
      layout: 'admin',
      exam,
      markSheets,
      institutions,
      filters: { institutionId, status, withMod },
      analytics: { total, passed, passPercent, scholarships, rankHolders },
      instPerfArr,
      rankHoldersList,
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to load results');
    res.redirect('/admin/exams');
  }
};

// ─── Admin: Download Results PDF ──────────────────────────────────────────────
exports.adminDownloadResultsPDF = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).populate('classId');
    const markSheets = await MarkSheet.find({ examId: exam._id })
      .populate('studentId institutionId marks.subjectId').sort('-percentage');

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ size: 'A4', margin: 40, layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="results-${exam.academicYear}.pdf"`);
    doc.pipe(res);

    const GREEN = '#1a7a4a';
    doc.rect(0, 0, doc.page.width, 70).fill(GREEN);
    doc.fillColor('white').fontSize(16).font('Helvetica-Bold')
      .text(`Results: ${exam.title}`, 40, 20);
    doc.fontSize(10).font('Helvetica')
      .text(`Academic Year: ${exam.academicYear} | Class: ${exam.classId?.nameEnglish}`, 40, 45);

    doc.moveDown(3);

    // Table header
    const cols = [30, 90, 230, 380, 480, 540, 600, 660];
    doc.fillColor('white').rect(20, doc.y, doc.page.width - 40, 20).fill(GREEN);
    const hy = doc.y + 5;
    ['#', 'Reg No.', 'Name', 'Institution', 'Total', '%', 'Grade', 'Result'].forEach((h, i) => {
      doc.fillColor('white').fontSize(8).font('Helvetica-Bold').text(h, cols[i], hy);
    });
    doc.moveDown(1.5);

    markSheets.forEach((ms, i) => {
      if (i % 2 === 0) doc.rect(20, doc.y - 3, doc.page.width - 40, 16).fill('#f0f8f5');
      const isFail = ms.resultStatus === 'راسب';
      doc.fillColor(isFail ? 'red' : '#222').fontSize(8).font('Helvetica')
        .text(String(i + 1), cols[0], doc.y)
        .text(ms.studentId?.regNumber || '-', cols[1], doc.y)
        .text(ms.studentId?.nameEnglish?.substring(0, 30) || '-', cols[2], doc.y)
        .text(ms.institutionId?.name?.substring(0, 25) || '-', cols[3], doc.y)
        .text(`${ms.totalMarks}/${ms.totalMaxMarks}`, cols[4], doc.y)
        .text(`${(ms.percentage || 0).toFixed(1)}%`, cols[5], doc.y)
        .text(ms.overallGrade || '-', cols[6], doc.y)
        .text(ms.resultStatus || '-', cols[7], doc.y);
      doc.moveDown(0.6);

      if (doc.y > doc.page.height - 60) doc.addPage({ layout: 'landscape' });
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('PDF generation failed');
  }
};

// ─── Admin: Bulk Hall Tickets ─────────────────────────────────────────────────
exports.adminBulkHallTickets = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).populate('classId timetable.subjectId');
    if (!exam) return res.redirect('/admin/exams');

    const registrations = await ExamRegistration.find({
      examId: exam._id,
      paymentStatus: { $in: ['paid', 'free'] },
    }).populate('studentId institutionId');

    // Generate sequential hall ticket numbers
    const PDFDocument = require('pdfkit');
    const { generateHallTicket } = require('../utils/pdfGenerator');

    // We'll generate one big PDF
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="hall-tickets-${exam._id}.pdf"`);
    doc.pipe(res);

    for (let i = 0; i < registrations.length; i++) {
      const reg = registrations[i];
      if (!reg.hallTicketNumber) {
        reg.hallTicketNumber = `HT${exam._id.toString().substring(0, 4).toUpperCase()}${String(i + 1).padStart(4, '0')}`;
        await ExamRegistration.findByIdAndUpdate(reg._id, {
          hallTicketNumber: reg.hallTicketNumber,
          hallTicketGenerated: true,
        });
      }

      if (i > 0) doc.addPage();

      const GREEN = '#1a7a4a';
      const GOLD = '#c49a1a';
      const fs = require('fs');
      const path = require('path');
      const LOGO_PATH = path.join(__dirname, '../public/images/logo.png');

      doc.rect(0, 0, doc.page.width, 90).fill(GREEN);
      if (fs.existsSync(LOGO_PATH)) doc.image(LOGO_PATH, 35, 12, { width: 65 });
      doc.fillColor('white').fontSize(17).font('Helvetica-Bold').text('HALL TICKET', 120, 22);
      doc.fontSize(10).font('Helvetica').text('Markaz Integrated Studies Council', 120, 46);
      doc.fontSize(9).text('misc@jamiamarkaz.in | misc.markaz.in', 120, 62);

      doc.moveDown(3);
      doc.fillColor(GREEN).fontSize(13).font('Helvetica-Bold').text(exam.title, { align: 'center' });
      doc.fillColor('#555').fontSize(10).font('Helvetica').text(`Academic Year: ${exam.academicYear}`, { align: 'center' });

      doc.moveDown(0.5);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor(GREEN).lineWidth(2).stroke();
      doc.moveDown(0.5);

      const infoY = doc.y;
      const fields = [
        ['Candidate Name', reg.studentId?.nameEnglish],
        ['Arabic Name', reg.studentId?.nameArabic || '-'],
        ['Reg. Number', reg.studentId?.regNumber],
        ['Class', exam.classId?.nameEnglish || '-'],
        ['Institution', reg.institutionId?.name || '-'],
        ['Hall Ticket No.', reg.hallTicketNumber],
      ];
      fields.forEach(([label, value], idx) => {
        const y = infoY + idx * 27;
        doc.fillColor('#555').fontSize(9).font('Helvetica').text(label, 45, y);
        doc.fillColor('#111').fontSize(10).font('Helvetica-Bold').text(value || '-', 175, y);
      });

      doc.rect(435, infoY, 90, 110).strokeColor(GREEN).lineWidth(1).stroke();
      doc.fillColor('#aaa').fontSize(8).text('Photo', 462, infoY + 50);

      doc.moveDown(8.5);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ccc').lineWidth(1).stroke();
      doc.moveDown(0.5);

      doc.fillColor(GREEN).fontSize(11).font('Helvetica-Bold').text('Instructions:');
      ['1. Bring this Hall Ticket to the examination hall.',
       '2. Report 30 minutes before exam starts.',
       '3. Mobile phones and electronic devices are not allowed.',
       '4. Malpractice will result in disqualification.',
       '5. This Hall Ticket is mandatory for entry.'
      ].forEach(ins => {
        doc.fillColor('#333').fontSize(8.5).font('Helvetica').text(ins);
      });

      const fY = doc.page.height - 50;
      doc.rect(0, fY, doc.page.width, 50).fill(GREEN);
      doc.fillColor('white').fontSize(8)
        .text('MISC – Markaz Integrated Studies Council | misc@jamiamarkaz.in | misc.markaz.in',
          0, fY + 18, { align: 'center', width: doc.page.width });
    }

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to generate hall tickets');
  }
};

// ─── Admin: Revaluation ───────────────────────────────────────────────────────
exports.adminRevaluationList = async (req, res) => {
  try {
    const revaluations = await Revaluation.find()
      .populate('studentId examId subjectId').sort('-createdAt');
    res.render('admin/exams/revaluation-list', {
      title: 'Revaluation Applications | Admin', layout: 'admin', revaluations,
    });
  } catch (err) {
    res.redirect('/admin/dashboard');
  }
};

exports.adminRevaluationMarkEntry = async (req, res) => {
  try {
    const { revaluatedMarks, remarks } = req.body;
    const rev = await Revaluation.findById(req.params.id).populate('subjectId');
    if (!rev) return res.json({ success: false });

    rev.revaluatedMarks = Number(revaluatedMarks);
    rev.remarks = remarks;
    rev.status = 'completed';
    rev.enteredBy = req.session.user.id;
    rev.completedAt = new Date();
    await rev.save();

    // Update mark sheet
    const ms = await MarkSheet.findOne({ examId: rev.examId, studentId: rev.studentId });
    if (ms) {
      const subjIdx = ms.marks.findIndex(m => m.subjectId.toString() === rev.subjectId._id.toString());
      if (subjIdx !== -1) {
        ms.marks[subjIdx].finalMarks = Number(revaluatedMarks);
        const { grade, isPassed } = computeSubjectGrade(Number(revaluatedMarks), ms.marks[subjIdx].maxMarks);
        ms.marks[subjIdx].grade = grade;
        ms.marks[subjIdx].isPassed = isPassed;

        const newTotal = ms.marks.reduce((s, m) => s + (m.isMalpractice ? 0 : m.finalMarks), 0);
        const pct = ms.totalMaxMarks > 0 ? (newTotal / ms.totalMaxMarks) * 100 : 0;
        const { status, failedCount } = computeResultStatus(ms.marks);
        ms.totalMarks = newTotal;
        ms.percentage = pct;
        ms.overallGrade = computeOverallGrade(pct);
        ms.resultStatus = status;
        ms.failedSubjectsCount = failedCount;
        await ms.save();
      }
    }

    req.flash('success_msg', 'Revaluation marks entered and mark sheet updated');
    res.redirect('/admin/revaluation');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Failed to enter revaluation marks');
    res.redirect('/admin/revaluation');
  }
};

// ─── Admin: Analytics ─────────────────────────────────────────────────────────
exports.adminAnalytics = async (req, res) => {
  try {
    const { examId } = req.query;
    const exams = await Exam.find({ isPublished: true }).populate('classId').sort('-createdAt');
    let analytics = null;

    if (examId) {
      const exam = await Exam.findById(examId).populate('classId');
      const markSheets = await MarkSheet.find({ examId })
        .populate('studentId institutionId');

      const total = markSheets.length;
      const passed = markSheets.filter(ms => ms.resultStatus === 'ناجح').length;
      const failed = markSheets.filter(ms => ms.resultStatus === 'راسب').length;
      const withheld = markSheets.filter(ms => ms.resultStatus === 'موقوف').length;
      const scholarships = markSheets.filter(ms => ms.isScholarship).length;
      const rankHolders = markSheets.filter(ms => ms.rank && ms.rank <= 3);

      const instMap = {};
      markSheets.forEach(ms => {
        const id = ms.institutionId?._id?.toString();
        const name = ms.institutionId?.name || 'Unknown';
        if (!instMap[id]) instMap[id] = { name, total: 0, passed: 0, scholarships: 0 };
        instMap[id].total++;
        if (ms.resultStatus === 'ناجح') instMap[id].passed++;
        if (ms.isScholarship) instMap[id].scholarships++;
      });

      const instPerf = Object.values(instMap).map(p => ({
        ...p,
        passPercent: p.total > 0 ? ((p.passed / p.total) * 100).toFixed(1) : 0,
      })).sort((a, b) => parseFloat(b.passPercent) - parseFloat(a.passPercent));

      analytics = {
        exam,
        total,
        passed,
        failed,
        withheld,
        scholarships,
        passPercent: total > 0 ? ((passed / total) * 100).toFixed(1) : 0,
        rankHolders,
        instPerf,
      };
    }

    res.render('admin/analytics', {
      title: 'Analytics | Admin', layout: 'admin', exams, analytics, selectedExam: examId,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/admin/dashboard');
  }
};

// ─── Institution: Results ─────────────────────────────────────────────────────
exports.institutionResults = async (req, res) => {
  try {
    const institutionId = req.session.institution.id;
    const exams = await Exam.find({ isPublished: true }).populate('classId').sort('-createdAt');
    res.render('institution/results/list', {
      title: 'Results | Institution', layout: 'institution', exams,
    });
  } catch (err) {
    res.redirect('/institution/dashboard');
  }
};

exports.institutionExamResult = async (req, res) => {
  try {
    const institutionId = req.session.institution.id;
    const exam = await Exam.findById(req.params.examId).populate('classId');
    if (!exam) return res.redirect('/institution/results');

    const markSheets = await MarkSheet.find({
      examId: exam._id,
      institutionId,
      isPublished: true,
    }).populate('studentId marks.subjectId').sort('-percentage');

    const total = markSheets.length;
    const passed = markSheets.filter(ms => ms.resultStatus === 'ناجح').length;

    res.render('institution/results/exam', {
      title: `${exam.title} Results | Institution`, layout: 'institution',
      exam, markSheets,
      analytics: {
        total,
        passed,
        passPercent: total > 0 ? ((passed / total) * 100).toFixed(1) : 0,
        scholarships: markSheets.filter(ms => ms.isScholarship).length,
      },
    });
  } catch (err) {
    res.redirect('/institution/results');
  }
};

// ─── Faculty: Mark Entry ──────────────────────────────────────────────────────
exports.facultyMarkEntryList = async (req, res) => {
  try {
    const facultyId = req.session.faculty?.institutionId;
    const exams = await Exam.find({ isActive: true }).populate('classId').sort('-createdAt');
    res.render('faculty/mark-entry/list', {
      title: 'Mark Entry | Faculty', layout: 'faculty', exams,
    });
  } catch (err) {
    res.redirect('/faculty/dashboard');
  }
};

exports.facultyMarkEntry = async (req, res) => {
  try {
    const institutionId = req.session.faculty?.institutionId;
    const exam = await Exam.findById(req.params.examId).populate('classId');
    if (!exam) return res.redirect('/faculty/mark-entry');

    const [students, subjects, registrations] = await Promise.all([
      Student.find({ classId: exam.classId._id, institutionId, isActive: true }).sort('nameEnglish'),
      Subject.find({ classId: exam.classId._id, isActive: true }).sort('order'),
      ExamRegistration.find({ examId: exam._id }).select('studentId'),
    ]);

    const regSet = new Set(registrations.map(r => r.studentId.toString()));
    const markSheets = await MarkSheet.find({ examId: exam._id, institutionId }).select('studentId marks');
    const msMap = {};
    markSheets.forEach(ms => { msMap[ms.studentId.toString()] = ms; });

    res.render('faculty/mark-entry/entry', {
      title: 'Mark Entry | Faculty', layout: 'faculty',
      exam, students, subjects, regSet: [...regSet], msData: JSON.stringify(msMap),
    });
  } catch (err) {
    res.redirect('/faculty/mark-entry');
  }
};

exports.facultySaveMarks = async (req, res) => {
  return exports.adminSaveMarks(req, res);
};
