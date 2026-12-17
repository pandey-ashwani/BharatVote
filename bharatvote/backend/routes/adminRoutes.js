const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const electionController = require('../controllers/electionController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');

router.use(requireAuth, requireRole('admin'));

router.get('/overview', adminController.getOverview);
router.get('/voters', adminController.listVoters);
router.put(
  '/voters/:userId/status',
  validateBody(adminController.updateUserStatusSchema),
  adminController.updateVoterAccount
);

router.get('/candidates', adminController.listAllCandidatesAdmin);
router.put(
  '/candidates/:id/verify',
  validateBody(adminController.verifyCandidateSchema),
  adminController.verifyCandidate
);

router.get('/nominations', adminController.listAllNominationsAdmin);
router.put(
  '/nominations/:id/review',
  validateBody(adminController.reviewNominationSchema),
  adminController.reviewNomination
);

router.post(
  '/elections',
  validateBody(electionController.createElectionSchema),
  adminController.createElection
);
router.put('/elections/:id', adminController.updateElection);
router.post('/elections/:id/start', adminController.startElection);
router.post('/elections/:id/end', adminController.endElection);
router.get('/elections/:id/turnout', adminController.getLiveTurnoutMonitor);
router.post('/elections/:id/publish-results', adminController.publishResults);
router.get('/elections/:id/report', adminController.getElectionReport);

router.get('/audit-logs', adminController.getAuditLogs);
router.post(
  '/notifications',
  validateBody(adminController.createNotificationSchema),
  adminController.broadcastNotification
);

module.exports = router;
