const express = require('express');
const router = express.Router();
const { ensureFaculty } = require('../middleware/auth');
const facultyController = require('../controllers/facultyController');
const examController = require('../controllers/examController');
const articleController = require('../controllers/articleController');

router.use(ensureFaculty);

// Dashboard
router.get('/dashboard', facultyController.dashboard);

// Profile
router.get('/profile', facultyController.profile);

// Mark Entry
router.get('/mark-entry', examController.facultyMarkEntryList);
router.get('/mark-entry/:examId', examController.facultyMarkEntry);
router.post('/mark-entry/:examId', examController.facultySaveMarks);

// Daily Syllabus
router.get('/syllabus', facultyController.syllabusLog);
router.post('/syllabus', facultyController.addSyllabusEntry);

// Articles
router.get('/articles', articleController.facultyList);
router.get('/articles/submit', articleController.facultySubmitForm);
router.post('/articles/submit', articleController.facultySubmit);
router.get('/articles/:id', articleController.view);

module.exports = router;
