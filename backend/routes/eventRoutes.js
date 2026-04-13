const express = require('express');
const router = express.Router();
const {
  createEvent,
  getEvents,
  getMyEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getPendingEvents,
  approveEvent,
  rejectEvent,
  addNotice,
  editNotice,
  deleteNotice,
  upload,
} = require('../controllers/eventController');
const { getEventAnalytics } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.get('/', getEvents);

// Admin Routes
router.get('/admin/pending', protect, authorize('admin'), getPendingEvents);
router.put('/admin/approve/:id', protect, authorize('admin'), approveEvent);
router.put('/admin/reject/:id', protect, authorize('admin'), rejectEvent);

// Organizer-only routes
router.get('/my', protect, authorize('organizer'), getMyEvents);
router.post('/create', protect, authorize('organizer'), upload.single('poster'), createEvent);
router.put('/:id', protect, authorize('organizer'), upload.single('poster'), updateEvent);
router.delete('/:id', protect, authorize('organizer'), deleteEvent);
router.post('/:id/notice', protect, authorize('organizer'), addNotice);
router.put('/:id/notice/:noticeId', protect, authorize('organizer'), editNotice);
router.delete('/:id/notice/:noticeId', protect, authorize('organizer'), deleteNotice);

// Analytics
router.get('/:id/analytics', protect, authorize('organizer'), getEventAnalytics);

router.get('/:id', getEventById); // moved to bottom to allow specific string paths above

module.exports = router;
