const express = require('express');
const router = express.Router();
const voterController = require('../controllers/voterController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');

router.use(requireAuth, requireRole('voter'));

router.get('/dashboard', voterController.getVoterDashboard);
router.get('/profile', voterController.getMyProfile);
router.put(
  '/profile',
  validateBody(voterController.upsertVoterProfileSchema),
  voterController.upsertMyProfile
);
router.get('/history', voterController.getVotingHistory);

module.exports = router;
