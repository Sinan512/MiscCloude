const express = require('express');
const router = express.Router();
const { ensureStudent } = require('../middleware/auth');
const studentController = require('../controllers/studentController');
const examController = require('../controllers/examController');
const articleController = require('../controllers/articleController');

router.use(ensureStudent);

// Dashboard
router.get('/dashboard', studentController.dashboard);

// Profile
router.get('/profile', studentController.profile);

// Exams
router.get('/exams', studentController.examList);
router.post('/exams/:examId/register', studentController.registerForExam);
router.get('/exams/:examId/hallticket', studentController.downloadHallTicket);
router.get('/exams/:examId/result', studentController.viewResult);
router.get('/exams/:examId/result/pdf', studentController.downloadMarkSheet);

// Revaluation
router.get('/revaluation', studentController.revaluationList);
router.post('/revaluation', studentController.applyRevaluation);

// Finance
router.get('/payments', studentController.paymentHistory);
router.get('/payments/:id/receipt', studentController.downloadReceipt);

// Events / Camps
router.get('/events', studentController.eventList);
router.post('/events/:eventId/register', studentController.registerForEvent);
router.get('/events/history', studentController.eventHistory);
router.get('/events/:registrationId/receipt', studentController.downloadEventReceipt);

// Articles
router.get('/articles', articleController.studentList);
router.get('/articles/submit', articleController.studentSubmitForm);
router.post('/articles/submit', articleController.studentSubmit);
router.get('/articles/:id', articleController.view);

module.exports = router;
