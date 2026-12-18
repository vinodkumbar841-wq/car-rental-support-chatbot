const express = require('express');
const chatController = require('../controllers/chatController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { chatLimiter } = require('../middleware/securityMiddleware');
const { uploadChatAttachment } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/sessions', optionalAuth, chatController.createOrGetSession);
router.get('/sessions', protect, chatController.listSessions);
router.get('/sessions/:sessionId', optionalAuth, chatController.getHistory);
router.delete('/sessions/:sessionId', optionalAuth, chatController.clearSessionMessages);

router.post(
  '/message',
  chatLimiter,
  optionalAuth,
  uploadChatAttachment.array('attachments', 4),
  chatController.sendMessage
);
router.get('/history', optionalAuth, chatController.getHistory);
router.post('/escalate', optionalAuth, chatController.escalateSession);
router.post('/feedback', optionalAuth, chatController.submitFeedback);
router.post('/messages/:messageId/react', protect, chatController.reactToMessage);

router.post('/sessions/:sessionId/join', protect, authorize('admin', 'dealer'), chatController.agentJoinSession);
router.post('/sessions/:sessionId/reply', protect, authorize('admin', 'dealer'), chatController.agentReply);
router.post('/sessions/:sessionId/assign', protect, authorize('admin'), chatController.assignSession);
router.post('/sessions/:sessionId/close', optionalAuth, chatController.closeSession);

module.exports = router;
