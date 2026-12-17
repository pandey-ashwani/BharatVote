const express = require('express');
const router = express.Router();
const candidateController = require('../controllers/candidateController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { uploadImage } = require('../middleware/upload');

router.get('/', optionalAuth, candidateController.listCandidates);
router.get('/compare', candidateController.compareCandidates);
router.get('/me/profile', requireAuth, requireRole('candidate'), candidateController.getMyCandidateProfile);
router.post(
  '/me/profile',
  requireAuth,
  requireRole('candidate'),
  validateBody(candidateController.candidateProfileSchema),
  candidateController.upsertMyCandidateProfile
);
router.post(
  '/me/photo',
  requireAuth,
  requireRole('candidate'),
  uploadImage.single('photo'),
  candidateController.uploadCandidatePhoto
);
router.get('/:id', candidateController.getCandidateById);

module.exports = router;
