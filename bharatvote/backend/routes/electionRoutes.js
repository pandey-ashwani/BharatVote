const express = require('express');
const router = express.Router();
const electionController = require('../controllers/electionController');
const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, electionController.listElections);
router.get('/:id', optionalAuth, electionController.getElectionById);
router.get('/:id/statistics', electionController.getElectionPublicStatistics);

module.exports = router;
