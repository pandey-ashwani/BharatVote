const express = require('express');
const router = express.Router();
const partyController = require('../controllers/partyController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');

router.get('/', partyController.listParties);
router.get('/:id', partyController.getPartyById);
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(partyController.createPartySchema),
  partyController.createParty
);

module.exports = router;
