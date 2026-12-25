const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const generateQR = require('../utils/generateQR');
const { sendEmail, buildTicketEmail } = require('../utils/sendEmail');
const imagekit = require('../config/imagekit');

const normalizeImageUrl = (url) => {
  if (!url) return null;
  const trimmedUrl = url.trim();
  if (trimmedUrl.startsWith('http')) return trimmedUrl;
  if (trimmedUrl.startsWith('//')) return `https:${trimmedUrl}`;
  const baseUrl = process.env.IMAGEKIT_URL_ENDPOINT || process.env.FRONTEND_URL || '';
  const separator = (baseUrl.endsWith('/') || trimmedUrl.startsWith('/')) ? '' : '/';
  return `${baseUrl}${separator}${trimmedUrl}`;
};

// Generates QR, updates Event seats, and sends Email (Used for FCFS and Manual Approval)
const processConfirmedBooking = async (booking, user, event, res) => {
  // Atomic seat deduction
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      availableSeats: { $gte: booking.ticketCount },
    },
    {
      $inc: { availableSeats: -booking.ticketCount },
    },
    { new: true }
  );

  if (!updatedEvent) {
    if (res) return res.status(400).json({ message: 'Not enough seats available.' });
    throw new Error('Not enough seats available');
  }

  // Generate QR code base64
  const { qrCodeData, qrCodeImage: qrBase64 } = await generateQR(user._id, event._id);

  // Upload QR code to ImageKit
  let qrCodeUrl = qrBase64;
  try {
    const qrUploadResponse = await imagekit.upload({
      file: qrBase64.split('base64,')[1],
      fileName: `qr-${Date.now()}-${user._id}.png`,
      folder: '/eventify_qrcodes',
    });
    qrCodeUrl = qrUploadResponse.url;
  } catch (uploadError) {
    console.error('QR ImageKit upload failed, falling back to base64');
  }

  // Update booking
  booking.qrCodeData = qrCodeData;
  booking.qrCodeImage = qrCodeUrl;
  booking.status = 'confirmed';
  await booking.save();

  let mapLink = '';
  if (event.latitude && event.longitude) {
    mapLink = `https://www.google.com/maps/search/?api=1&query=${event.latitude},${event.longitude}`;
  } else if (event.location) {
    mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
  }

  const emailHtml = buildTicketEmail({
    eventTitle: event.title,
    eventDate: event.date,
    eventTime: event.time,
    eventLocation: event.location,
    eventDescription: event.description,
    mapLink: mapLink,
    ticketCount: booking.ticketCount,
    qrCodeCid: 'cid:qrcode@eventify',
    posterUrl: normalizeImageUrl(event.poster),
    userName: user.name,
    bookingId: booking._id,
  });

  const emailPromise = sendEmail({
    to: user.email,
    subject: `${event.title} Ticket Confirmation`,
    html: emailHtml,
    attachments: [{
      filename: 'qrcode.png',
      content: qrBase64.split("base64,")[1],
      encoding: 'base64',
      cid: 'qrcode@eventify'
    }]
  });

  const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 7000));
  await Promise.race([
    emailPromise.catch((error) => {
      console.error('Ticket confirmation email failed:', error.message);
    }),
    timeoutPromise,
  ]);

  if (res) {
    res.status(201).json({
      message: 'Booking confirmed!',
      booking: {
        id: booking._id,
        eventId: booking.eventId,
        status: booking.status,
      },
    });
  }
};

// @desc    Book tickets for an event
// @route   POST /api/bookings/book
const bookTicket = async (req, res) => {
  try {
    const { eventId } = req.body;
    const ticketCount = 1;

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.adminStatus !== 'approved') {
      return res.status(400).json({ message: 'This event is not open for bookings yet.' });
    }
    
    // Organizers CANNOT book their OWN event
    if (event.organizerId.toString() === req.user.id) {
       return res.status(403).json({ message: 'You cannot book tickets for your own event' });
    }

    const user = await User.findById(req.user.id);

    if (event.eventType === 'collegeOnlyEvent' && user.college !== event.allowedCollege) {
      return res.status(403).json({ message: `Restricted to students of ${event.allowedCollege}` });
    }

    const existingBooking = await Booking.findOne({ userId: req.user.id, eventId });
    if (existingBooking) {
      return res.status(400).json({ message: 'You have already booked this event' });
    }

    // Handle Manual Shortlisting
    if (event.shortlistingType === 'manual') {
      const booking = await Booking.create({
        userId: req.user.id,
        eventId,
        ticketCount,
        qrCodeData: 'pending',
        qrCodeImage: 'pending',
        status: 'pending',
      });

      // Send pending email
      const emailHtml = `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Registration Request Received</h2>
          <p>Hi ${user.name}, you have requested to attend <strong>${event.title}</strong>.</p>
          <p>This event uses manual shortlisting. The organizer will review your request and you will receive a confirmation email once accepted.</p>
        </div>
      `;
      await sendEmail({ to: user.email, subject: `Pending Request: ${event.title}`, html: emailHtml }).catch((error) => {
        console.error('Pending booking email failed:', error.message);
      });

      return res.status(201).json({ message: 'Request sent to organizer for approval.', booking });
    }

    // Handle FCFS
    const booking = new Booking({ userId: req.user.id, eventId, ticketCount, qrCodeData: 'tbd', qrCodeImage: 'tbd' });
    await processConfirmedBooking(booking, user, event, res);

  } catch (error) {
    console.error('Booking error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user's bookings
// @route   GET /api/bookings/my
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate({
        path: 'eventId',
        select: 'title date time location poster status latitude longitude shortlistingType',
      })
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Organizer accept/reject booking
// @route   PUT /api/bookings/:id/status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['confirmed', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking || booking.status !== 'pending') {
      return res.status(404).json({ message: 'Pending booking not found' });
    }

    const event = await Event.findById(booking.eventId);
    if (event.organizerId.toString() !== req.user.id) {
       return res.status(403).json({ message: 'Unauthorized' });
    }

    const user = await User.findById(booking.userId);

    if (status === 'rejected') {
      booking.status = 'rejected';
      await booking.save();
      const emailHtml = `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Status Update</h2>
          <p>Hi ${user.name}, unfortunately your request to attend <strong>${event.title}</strong> could not be accommodated at this time.</p>
        </div>
      `;
      await sendEmail({ to: user.email, subject: `Update on ${event.title}`, html: emailHtml }).catch((error) => {
        console.error('Booking status email failed:', error.message);
      });
      return res.json({ message: 'Booking rejected' });
    }

    if (status === 'confirmed') {
      await processConfirmedBooking(booking, user, event, res);
    }
  } catch (error) {
    console.error('Update booking status error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get attendees for organizer's event
// @route   GET /api/bookings/event/:eventId
const getEventAttendees = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (event.organizerId.toString() !== req.user.id) {
       return res.status(403).json({ message: 'Unauthorized' });
    }
    const bookings = await Booking.find({ eventId: req.params.eventId }).populate('userId', 'name email college');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { bookTicket, getMyBookings, updateBookingStatus, getEventAttendees };
