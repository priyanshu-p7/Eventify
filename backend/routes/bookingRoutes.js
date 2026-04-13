const express = require('express');
const router = express.Router();
const { bookTicket, getMyBookings, updateBookingStatus, getEventAttendees } = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.post('/book', protect, bookTicket); // allow both attendee and organizer
router.get('/my', protect, getMyBookings);
router.put('/:id/status', protect, authorize('organizer'), updateBookingStatus);
router.get('/event/:eventId', protect, authorize('organizer'), getEventAttendees);

module.exports = router;
