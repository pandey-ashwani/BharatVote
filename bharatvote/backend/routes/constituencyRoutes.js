const express = require('express');
const router = express.Router();
const constituencyController = require('../controllers/constituencyController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');

router.get('/', constituencyController.listConstituencies);
router.get('/:id', constituencyController.getConstituencyById);
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(constituencyController.constituencySchema),
  constituencyController.createConstituency
);
router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  constituencyController.updateConstituency
);

module.exports = router;
