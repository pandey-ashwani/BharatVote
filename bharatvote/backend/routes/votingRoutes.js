const express = require('express');
const router = express.Router();
const votingController = require('../controllers/votingController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { votingLimiter } = require('../middleware/rateLimiter');

router.use(requireAuth, requireRole('voter'));

router.get('/status/:electionId', votingController.getVotingBallotInfo);
router.post(
  '/cast',
  votingLimiter,
  validateBody(votingController.castVoteSchema),
  votingController.submitDemoVote
);

module.exports = router;
