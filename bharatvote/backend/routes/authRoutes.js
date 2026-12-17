const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, validateBody(authController.registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(authController.loginSchema), authController.login);
router.get('/me', requireAuth, authController.getMe);
router.put(
  '/password',
  requireAuth,
  validateBody(authController.changePasswordSchema),
  authController.changePassword
);

module.exports = router;
