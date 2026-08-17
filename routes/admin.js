const express = require('express');
const router = express.Router();
const { ensureAdmin } = require('../middleware/auth');
const { upload, uploadImage } = require('../middleware/upload');
const adminController = require('../controllers/adminController');
const examController = require('../controllers/examController');
const articleController = require('../controllers/articleController');

router.use(ensureAdmin);

// Dashboard
router.get('/dashboard', adminController.dashboard);

// Institutions
router.get('/institutions', adminController.listInstitutions);
router.get('/institutions/new', adminController.newInstitutionForm);
router.post('/institutions', uploadImage.single('logo'), adminController.createInstitution);
router.get('/institutions/:id/edit', adminController.editInstitutionForm);
router.put('/institutions/:id', uploadImage.single('logo'), adminController.updateInstitution);
router.delete('/institutions/:id', adminController.deleteInstitution);

// Classes
router.get('/classes', adminController.listClasses);
router.post('/classes', adminController.createClass);
router.put('/classes/:id', adminController.updateClass);
router.delete('/classes/:id', adminController.deleteClass);

// Subjects
router.get('/subjects', adminController.listSubjects);
router.post('/subjects', adminController.createSubject);
router.put('/subjects/:id', adminController.updateSubject);
router.delete('/subjects/:id', adminController.deleteSubject);

// Students
router.get('/students', adminController.listStudents);
router.get('/students/new', adminController.newStudentForm);
router.post('/students', uploadImage.single('photo'), adminController.createStudent);
router.get('/students/:id', adminController.viewStudent);
router.get('/students/:id/edit', adminController.editStudentForm);
router.put('/students/:id', uploadImage.single('photo'), adminController.updateStudent);
router.delete('/students/:id', adminController.deleteStudent);

// Faculty
router.get('/faculty', adminController.listFaculty);
router.get('/faculty/new', adminController.newFacultyForm);
router.post('/faculty', uploadImage.single('photo'), adminController.createFaculty);
router.get('/faculty/:id/edit', adminController.editFacultyForm);
router.put('/faculty/:id', uploadImage.single('photo'), adminController.updateFaculty);
router.delete('/faculty/:id', adminController.deleteFaculty);

// Exams
router.get('/exams', examController.adminListExams);
router.get('/exams/new', examController.adminNewExamForm);
router.post('/exams', examController.adminCreateExam);
router.get('/exams/:id', examController.adminViewExam);
router.get('/exams/:id/edit', examController.adminEditExamForm);
router.put('/exams/:id', examController.adminUpdateExam);
router.delete('/exams/:id', examController.adminDeleteExam);
router.post('/exams/:id/publish', examController.adminPublishResults);
router.post('/exams/:id/moderation', examController.adminApplyModeration);
router.get('/exams/:examId/marks', examController.adminMarkEntry);
router.post('/exams/:examId/marks', examController.adminSaveMarks);
router.get('/exams/:examId/results', examController.adminViewResults);
router.get('/exams/:examId/results/pdf', examController.adminDownloadResultsPDF);
router.get('/exams/:examId/halltickets', examController.adminBulkHallTickets);

// Revaluation
router.get('/revaluation', examController.adminRevaluationList);
router.post('/revaluation/:id/marks', examController.adminRevaluationMarkEntry);

// Events / Camps
router.get('/events', adminController.listEvents);
router.get('/events/new', adminController.newEventForm);
router.post('/events', upload.single('syllabusFile'), adminController.createEvent);
router.get('/events/:id/edit', adminController.editEventForm);
router.put('/events/:id', upload.single('syllabusFile'), adminController.updateEvent);
router.delete('/events/:id', adminController.deleteEvent);
router.post('/events/:id/toggle', adminController.toggleEventStatus);
router.get('/events/:id/registrations', adminController.eventRegistrations);
router.get('/events/:id/registrations/export', adminController.exportEventRegistrations);

// Monthly Reports
router.get('/reports', adminController.listMonthlyReports);
router.get('/reports/:id', adminController.viewMonthlyReport);
router.post('/reports/:id/acknowledge', adminController.acknowledgeReport);

// Articles
router.get('/articles', articleController.adminList);
router.get('/articles/:id', articleController.adminView);
router.post('/articles/:id/approve', articleController.adminApprove);
router.post('/articles/:id/reject', articleController.adminReject);
router.delete('/articles/:id', articleController.adminDelete);

// Enquiries
router.get('/enquiries', adminController.listEnquiries);
router.get('/enquiries/:id', adminController.viewEnquiry);
router.put('/enquiries/:id/status', adminController.updateEnquiryStatus);

// Analytics
router.get('/analytics', examController.adminAnalytics);

module.exports = router;
