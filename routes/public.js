const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// Home
router.get('/', publicController.home);

// Academics
router.get('/academics', publicController.academics);
router.get('/academics/calendar', publicController.academicCalendar);
router.get('/academics/programmes', publicController.programmes);
router.get('/academics/syllabus', publicController.syllabus);
router.get('/academics/journals', publicController.journals);
router.get('/academics/admissions', publicController.admissions);

// Institutions
router.get('/institutions', publicController.institutions);
router.get('/institutions/:id', publicController.institutionDetail);

// Downloads
router.get('/downloads', publicController.downloads);

// Examination (public)
router.get('/examination', publicController.examination);
router.get('/examination/results', publicController.publicResults);

// Contact
router.get('/contact', publicController.contact);
router.post('/contact', publicController.submitContact);

// Journal / Articles
router.get('/journal', publicController.journalList);
router.get('/journal/:slug', publicController.journalArticle);

// 404, 500
router.get('/404', (req, res) => res.status(404).render('public/404', { title: '404 | MISC', layout: 'main' }));

module.exports = router;
