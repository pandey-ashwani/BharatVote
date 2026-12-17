const express = require('express');
const router = express.Router();
const resultController = require('../controllers/resultController');
const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, resultController.listResultsOverview);
router.get('/:electionId', optionalAuth, resultController.getElectionResults);

module.exports = router;
