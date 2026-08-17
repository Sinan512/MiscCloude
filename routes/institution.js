const express = require('express');
const router = express.Router();
const { ensureInstitution } = require('../middleware/auth');
const { uploadImage, upload } = require('../middleware/upload');
const institutionController = require('../controllers/institutionController');
const examController = require('../controllers/examController');

router.use(ensureInstitution);

// Dashboard
router.get('/dashboard', institutionController.dashboard);

// Profile
router.get('/profile', institutionController.profile);
router.put('/profile', uploadImage.single('logo'), institutionController.updateProfile);

// Students
router.get('/students', institutionController.listStudents);
router.get('/students/new', institutionController.newStudentForm);
router.post('/students', uploadImage.single('photo'), institutionController.createStudent);
router.get('/students/:id', institutionController.viewStudent);
router.get('/students/:id/edit', institutionController.editStudentForm);
router.put('/students/:id', uploadImage.single('photo'), institutionController.updateStudent);

// Exam registration (bulk)
router.get('/exams', institutionController.examList);
router.post('/exams/:examId/register', institutionController.bulkExamRegister);
router.get('/exams/:examId/registrations', institutionController.examRegistrations);

// Results
router.get('/results', examController.institutionResults);
router.get('/results/:examId', examController.institutionExamResult);

// Monthly reports
router.get('/reports', institutionController.listReports);
router.get('/reports/new', institutionController.newReportForm);
router.post('/reports', institutionController.submitReport);

// Events / Camps
router.get('/events', institutionController.listEvents);
router.get('/events/:id/registrations', institutionController.eventRegistrations);
router.get('/events/:id/registrations/export', institutionController.exportRegistrations);

module.exports = router;
