const express = require('express');
const router = express.Router();
const nominationController = require('../controllers/nominationController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');

router.get('/', requireAuth, requireRole('candidate', 'admin'), nominationController.listNominations);
router.post(
  '/',
  requireAuth,
  requireRole('candidate'),
  validateBody(nominationController.submitNominationSchema),
  nominationController.submitNomination
);
router.put(
  '/:id/withdraw',
  requireAuth,
  requireRole('candidate'),
  nominationController.withdrawNomination
);

module.exports = router;
