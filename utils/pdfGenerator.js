const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

const LOGO_PATH = path.join(__dirname, '../public/images/logo.png');
const GREEN = '#1a7a4a';
const GOLD = '#c49a1a';
const DARK = '#1a1a2e';
const LIGHT_GRAY = '#f8f9fa';

/**
 * Generate Hall Ticket PDF
 */
const generateHallTicket = async (data) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const buffers = [];
    doc.on('data', b => buffers.push(b));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const { student, exam, registration, institution } = data;

    // Header bar
    doc.rect(0, 0, doc.page.width, 100).fill(GREEN);

    // Logo
    if (fs.existsSync(LOGO_PATH)) {
      doc.image(LOGO_PATH, 40, 15, { width: 70, height: 70 });
    }

    // Institution name
    doc.fillColor('white').fontSize(18).font('Helvetica-Bold')
      .text('MISC Portal', 120, 25);
    doc.fontSize(10).font('Helvetica')
      .text('Markaz Integrated Studies Council', 120, 48);
    doc.fontSize(9).text('misc@jamiamarkaz.in | misc.markaz.in', 120, 63);

    // Title
    doc.moveDown(3);
    doc.fillColor(GREEN).fontSize(16).font('Helvetica-Bold')
      .text('HALL TICKET', { align: 'center' });
    doc.fillColor(DARK).fontSize(11).font('Helvetica')
      .text(exam.title || 'Examination', { align: 'center' });
    doc.fillColor('#555').fontSize(10)
      .text(`Academic Year: ${exam.academicYear}`, { align: 'center' });

    // Divider
    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor(GREEN).lineWidth(2).stroke();
    doc.moveDown(0.5);

    // Photo box + student info
    const infoY = doc.y;
    const photoBoxX = 430;
    const photoBoxY = infoY;

    // Student info table
    const fields = [
      ['Candidate Name', student.nameEnglish],
      ['Arabic Name', student.nameArabic || '-'],
      ['Reg. Number', student.regNumber],
      ['Class', exam.classId?.nameEnglish || '-'],
      ['Institution', institution?.name || '-'],
      ['Hall Ticket No.', registration.hallTicketNumber || '-'],
    ];

    fields.forEach(([label, value], i) => {
      const y = infoY + i * 28;
      doc.fillColor('#555').fontSize(9).font('Helvetica').text(label, 45, y);
      doc.fillColor(DARK).fontSize(10).font('Helvetica-Bold').text(value || '-', 170, y);
    });

    // Photo box
    doc.rect(photoBoxX, photoBoxY, 90, 110).strokeColor(GREEN).lineWidth(1).stroke();
    doc.fillColor('#aaa').fontSize(8).text('Photo', photoBoxX + 28, photoBoxY + 50);

    doc.moveDown(8);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ccc').lineWidth(1).stroke();
    doc.moveDown(0.5);

    // Exam timetable
    doc.fillColor(GREEN).fontSize(12).font('Helvetica-Bold').text('Examination Timetable');
    doc.moveDown(0.3);

    if (exam.timetable && exam.timetable.length > 0) {
      // Table header
      const cols = [45, 200, 320, 430];
      doc.fillColor('white').rect(40, doc.y, 515, 20).fill(GREEN);
      const hY = doc.y + 5;
      doc.fillColor('white').fontSize(9).font('Helvetica-Bold')
        .text('Subject', cols[0], hY)
        .text('Date', cols[1], hY)
        .text('Start', cols[2], hY)
        .text('End', cols[3], hY);
      doc.moveDown(1.2);

      exam.timetable.forEach((tt, i) => {
        const rowY = doc.y;
        if (i % 2 === 0) doc.rect(40, rowY - 3, 515, 18).fill('#f0f8f5');
        doc.fillColor(DARK).fontSize(9).font('Helvetica')
          .text(tt.subjectId?.name || '-', cols[0], rowY)
          .text(tt.date ? new Date(tt.date).toLocaleDateString('en-GB') : '-', cols[1], rowY)
          .text(tt.startTime || '-', cols[2], rowY)
          .text(tt.endTime || '-', cols[3], rowY);
        doc.moveDown(0.7);
      });
    } else {
      doc.fillColor('#777').fontSize(9).text('Timetable will be announced separately.');
    }

    doc.moveDown(1);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ccc').lineWidth(1).stroke();
    doc.moveDown(1);

    // Instructions
    doc.fillColor(GREEN).fontSize(11).font('Helvetica-Bold').text('Instructions:');
    const instructions = [
      '1. Candidates must bring this Hall Ticket to the examination hall.',
      '2. Report 30 minutes before the exam starts.',
      '3. Mobile phones and electronic devices are not permitted.',
      '4. Any form of malpractice will result in disqualification.',
      '5. This Hall Ticket must be produced for verification.',
    ];
    instructions.forEach(ins => {
      doc.fillColor(DARK).fontSize(8.5).font('Helvetica').text(ins);
    });

    // Footer
    const footerY = doc.page.height - 60;
    doc.rect(0, footerY, doc.page.width, 60).fill(GREEN);
    doc.fillColor('white').fontSize(8).font('Helvetica')
      .text('MISC - Markaz Integrated Studies Council | misc@jamiamarkaz.in | misc.markaz.in',
        0, footerY + 20, { align: 'center', width: doc.page.width });

    doc.end();
  });
};

/**
 * Generate Mark Sheet PDF (Arabic RTL layout)
 */
const generateMarkSheet = async (data) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const buffers = [];
    doc.on('data', b => buffers.push(b));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const { student, exam, markSheet, institution } = data;

    // Header
    doc.rect(0, 0, doc.page.width, 100).fill(GREEN);
    if (fs.existsSync(LOGO_PATH)) {
      doc.image(LOGO_PATH, 40, 15, { width: 70, height: 70 });
    }
    doc.fillColor('white').fontSize(16).font('Helvetica-Bold')
      .text('MISC - Mark Sheet', 0, 30, { align: 'center' });
    doc.fillColor(GOLD).fontSize(11).font('Helvetica')
      .text('Markaz Integrated Studies Council', 0, 52, { align: 'center' });
    doc.fillColor('white').fontSize(9)
      .text('misc@jamiamarkaz.in | misc.markaz.in', 0, 68, { align: 'center' });

    doc.moveDown(3);

    // Exam title
    doc.fillColor(GREEN).fontSize(14).font('Helvetica-Bold')
      .text(exam.title || 'Examination Result', { align: 'center' });
    doc.fillColor('#555').fontSize(10).font('Helvetica')
      .text(`Academic Year: ${exam.academicYear}`, { align: 'center' });

    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor(GREEN).lineWidth(2).stroke();
    doc.moveDown(0.5);

    // Student info
    const sFields = [
      ['Student Name', student.nameEnglish, 'Arabic Name', student.nameArabic || '-'],
      ['Registration No.', student.regNumber, 'Class', exam.classId?.nameEnglish || '-'],
      ['Institution', institution?.name || '-', 'Father Name', student.fatherName || '-'],
    ];

    sFields.forEach(([l1, v1, l2, v2]) => {
      const y = doc.y;
      doc.fillColor('#666').fontSize(9).font('Helvetica').text(l1, 45, y);
      doc.fillColor(DARK).fontSize(9).font('Helvetica-Bold').text(v1, 160, y);
      doc.fillColor('#666').fontSize(9).font('Helvetica').text(l2, 320, y);
      doc.fillColor(DARK).fontSize(9).font('Helvetica-Bold').text(v2, 440, y);
      doc.moveDown(0.8);
    });

    doc.moveDown(0.3);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ccc').lineWidth(1).stroke();
    doc.moveDown(0.5);

    // Marks table
    doc.fillColor(GREEN).fontSize(12).font('Helvetica-Bold').text('Mark Statement / كشف الدرجات');
    doc.moveDown(0.3);

    // Table header
    const cols = [45, 60, 320, 390, 460, 510];
    doc.fillColor('white').rect(40, doc.y, 515, 22).fill(GREEN);
    const hY = doc.y + 6;
    doc.fillColor('white').fontSize(9).font('Helvetica-Bold')
      .text('No.', cols[0], hY)
      .text('Subject', cols[1], hY)
      .text('Max', cols[2], hY)
      .text('Marks', cols[3], hY)
      .text('Grade', cols[4], hY)
      .text('Status', cols[5] - 15, hY);
    doc.moveDown(1.5);

    if (markSheet.marks && markSheet.marks.length > 0) {
      markSheet.marks.forEach((m, i) => {
        const rowY = doc.y;
        if (i % 2 === 0) doc.rect(40, rowY - 2, 515, 18).fill('#f0f8f5');
        const isFail = !m.isMalpractice && !m.isPassed;
        const marksDisplay = m.isMalpractice ? 'غش' : String(m.finalMarks ?? m.marksObtained);
        doc.fillColor(isFail ? 'red' : DARK).fontSize(9).font(isFail ? 'Helvetica-Bold' : 'Helvetica')
          .text(String(i + 1), cols[0], rowY)
          .text(m.subjectId?.name || m.subjectId?.nameArabic || '-', cols[1], rowY, { width: 250 })
          .text(String(m.maxMarks), cols[2], rowY)
          .text(marksDisplay, cols[3], rowY)
          .text(m.grade || '-', cols[4], rowY)
          .text(m.isPassed && !m.isMalpractice ? 'ناجح' : 'راسب', cols[5] - 15, rowY);
        doc.moveDown(0.7);
      });
    }

    // Totals row
    doc.rect(40, doc.y, 515, 22).fill('#e8f5ee');
    const tY = doc.y + 5;
    doc.fillColor(GREEN).fontSize(10).font('Helvetica-Bold')
      .text('Total / المجموع', cols[1], tY)
      .text(String(markSheet.totalMaxMarks || 0), cols[2], tY)
      .text(String(markSheet.totalMarks || 0), cols[3], tY)
      .text(`${(markSheet.percentage || 0).toFixed(1)}%`, cols[4], tY);
    doc.moveDown(1.8);

    // Summary box
    doc.rect(40, doc.y, 515, 55).fill('#f8fffe').strokeColor(GREEN).stroke();
    const sY = doc.y + 10;
    doc.fillColor(DARK).fontSize(10).font('Helvetica-Bold')
      .text(`Overall Grade: ${markSheet.overallGrade || '-'}`, 55, sY)
      .text(`Result: ${markSheet.resultStatus || '-'}`, 55, sY + 18)
      .text(`Percentage: ${(markSheet.percentage || 0).toFixed(2)}%`, 300, sY)
      .text(`Rank: ${markSheet.rank ? `#${markSheet.rank}` : 'N/A'}`, 300, sY + 18);
    if (markSheet.isScholarship) {
      doc.fillColor(GOLD).fontSize(10).font('Helvetica-Bold')
        .text('★ Scholarship Holder', 55, sY + 36);
    }

    doc.moveDown(5);

    // Signature line
    doc.moveTo(60, doc.y).lineTo(200, doc.y).strokeColor('#999').lineWidth(1).stroke();
    doc.moveTo(380, doc.y).lineTo(520, doc.y).strokeColor('#999').lineWidth(1).stroke();
    doc.fillColor('#666').fontSize(8).font('Helvetica')
      .text('Principal Signature', 60, doc.y + 3)
      .text('Controller of Examinations', 380, doc.y + 3);

    // Footer
    const footerY = doc.page.height - 50;
    doc.rect(0, footerY, doc.page.width, 50).fill(GREEN);
    doc.fillColor('white').fontSize(7.5).font('Helvetica')
      .text(`Generated on: ${new Date().toLocaleDateString('en-GB')} | MISC Portal | misc.markaz.in`,
        0, footerY + 18, { align: 'center', width: doc.page.width });

    doc.end();
  });
};

/**
 * Generate Payment Receipt PDF
 */
const generateReceipt = async (data) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', margin: 30 });
    const buffers = [];
    doc.on('data', b => buffers.push(b));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const { student, payment, purpose, details } = data;

    doc.rect(0, 0, doc.page.width, 80).fill(GREEN);
    if (fs.existsSync(LOGO_PATH)) {
      doc.image(LOGO_PATH, 20, 10, { width: 55, height: 55 });
    }
    doc.fillColor('white').fontSize(14).font('Helvetica-Bold')
      .text('Payment Receipt', 0, 20, { align: 'center' });
    doc.fillColor(GOLD).fontSize(9)
      .text('Markaz Integrated Studies Council', 0, 40, { align: 'center' });

    doc.moveDown(3.5);
    doc.fillColor(GREEN).fontSize(12).font('Helvetica-Bold').text('Receipt Details');
    doc.moveDown(0.3);
    doc.moveTo(30, doc.y).lineTo(390, doc.y).strokeColor(GREEN).lineWidth(1).stroke();
    doc.moveDown(0.3);

    const rows = [
      ['Receipt No.', payment.receiptNumber || payment.txnId],
      ['Date', new Date(payment.paidAt || payment.createdAt).toLocaleDateString('en-GB')],
      ['Student Name', student.nameEnglish],
      ['Reg. Number', student.regNumber],
      ['Purpose', purpose],
      ['Amount Paid', `₹ ${Number(payment.amountPaid || payment.amount).toFixed(2)}`],
      ['Payment ID', payment.paymentId || payment.txnId],
      ['Status', 'PAID'],
    ];

    rows.forEach(([label, value]) => {
      const y = doc.y;
      doc.fillColor('#555').fontSize(9).font('Helvetica').text(label, 35, y, { width: 130 });
      doc.fillColor(DARK).fontSize(9).font('Helvetica-Bold').text(value || '-', 175, y);
      doc.moveDown(0.7);
    });

    if (details) {
      doc.moveDown(0.3);
      doc.fillColor('#666').fontSize(8).text(details);
    }

    doc.moveDown(1);
    doc.rect(30, doc.y, 350, 25).fill('#e8f5ee');
    doc.fillColor(GREEN).fontSize(10).font('Helvetica-Bold')
      .text('Thank you for your payment!', 0, doc.y + 7, { align: 'center' });

    doc.moveDown(3);
    doc.fillColor('#aaa').fontSize(7)
      .text('This is a computer-generated receipt. No signature required.', { align: 'center' });

    const fY = doc.page.height - 35;
    doc.rect(0, fY, doc.page.width, 35).fill(GREEN);
    doc.fillColor('white').fontSize(7)
      .text('misc@jamiamarkaz.in | misc.markaz.in', 0, fY + 12, { align: 'center', width: doc.page.width });

    doc.end();
  });
};

module.exports = { generateHallTicket, generateMarkSheet, generateReceipt };
