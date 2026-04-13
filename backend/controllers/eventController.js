const Event = require('../models/Event');
const User = require('../models/User');
const { GoogleGenAI } = require('@google/genai');
const multer = require('multer');
const path = require('path');
const imagekit = require('../config/imagekit');
const { sendEmail, buildEventValidationEmail } = require('../utils/sendEmail');

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const extname = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowed.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files (jpeg, jpg, png, webp) are allowed'));
  },
});

// @desc    Create a new event
// @route   POST /api/events/create
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      location,
      latitude,
      longitude,
      date,
      time,
      eventType,
      totalSeats,
      posterUrl,
      shortlistingType,
    } = req.body;

    const organizer = await User.findById(req.user.id);
    let allowedCollege = null;
    if (eventType === 'collegeOnlyEvent') {
      allowedCollege = organizer.college;
    }

    const eventDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (eventDate < today) {
      return res.status(400).json({ message: 'Event date cannot be in the past' });
    }

    let finalPoster = (posterUrl && typeof posterUrl === 'string') ? posterUrl.trim() : null;
    if (req.file) {
      const uniqueName = `\${Date.now()}-\${Math.round(Math.random() * 1e9)}\${path.extname(req.file.originalname)}`;
      const response = await imagekit.upload({
        file: req.file.buffer,
        fileName: uniqueName,
        folder: '/eventify_posters'
      });
      finalPoster = response.url;
    }

    const event = await Event.create({
      title,
      description,
      category,
      location,
      latitude: latitude || null,
      longitude: longitude || null,
      date,
      time,
      organizerId: req.user.id,
      eventType: eventType || 'openEvent',
      allowedCollege,
      totalSeats,
      availableSeats: totalSeats,
      poster: finalPoster,
      shortlistingType: shortlistingType || 'fcfs',
      adminStatus: 'pending',
      adminComment: null,
      isApproved: false, // Must be approved by admin explicitly
    });

    res.status(201).json(event);
  } catch (error) {
    console.error('Create event error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all APPROVED public events with filters
// @route   GET /api/events
const getEvents = async (req, res) => {
  try {
    const { city, category, date, eventType, search, timeStatus } = req.query;
    const filter = { adminStatus: 'approved' };

    if (city) filter.location = { $regex: city, $options: 'i' };
    if (category) filter.category = category;
    if (eventType) filter.eventType = eventType;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    if (timeStatus) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dateFilter = filter.date || {};
      if (timeStatus === 'upcoming') {
        filter.date = { ...dateFilter, $gte: today };
      } else if (timeStatus === 'past') {
        filter.date = { ...dateFilter, $lt: today };
      }
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const events = await Event.find(filter)
      .populate('organizerId', 'name college')
      .sort({ date: 1 });

    res.json(events);
  } catch (error) {
    console.error('Get events error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get organizer's own events
// @route   GET /api/events/my
const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user.id })
      .populate('organizerId', 'name college')
      .sort({ createdAt: -1 });
    res.json(events);
  } catch (error) {
    console.error('Get my events error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get event by ID
// @route   GET /api/events/:id
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      'organizerId',
      'name email college'
    );
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
const updateEvent = async (req, res) => {
  try {
    let event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.organizerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this event' });
    }

    const updateData = { ...req.body };
    if (updateData.date) {
      const eventDate = new Date(updateData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (eventDate < today) {
        return res.status(400).json({ message: 'Event date cannot be in the past' });
      }
    }
    if (req.file) {
      const uniqueName = `\${Date.now()}-\${Math.round(Math.random() * 1e9)}\${path.extname(req.file.originalname)}`;
      const response = await imagekit.upload({ file: req.file.buffer, fileName: uniqueName, folder: '/eventify_posters' });
      updateData.poster = response.url;
    } else if (req.body.posterUrl) {
      updateData.poster = req.body.posterUrl.trim();
    }

    if (updateData.eventType === 'collegeOnlyEvent') {
      const organizer = await User.findById(req.user.id);
      updateData.allowedCollege = organizer.college;
    } else if (updateData.eventType === 'openEvent') {
      updateData.allowedCollege = null;
    }

    event = await Event.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    res.json(event);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.organizerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this event' });
    }
    await Event.findByIdAndDelete(req.params.id);
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Admin: get all unapproved events
// @route   GET /api/events/admin/pending
const getPendingEvents = async (req, res) => {
  try {
    const events = await Event.find({ adminStatus: 'pending' })
      .populate('organizerId', 'name email college')
      .sort({ createdAt: -1 });
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Admin: approve event
// @route   PUT /api/events/admin/approve/:id
const approveEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizerId', 'email name');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    event.isApproved = true;
    event.adminStatus = 'approved';
    await event.save();
    
    if (event.organizerId && event.organizerId.email) {
      await sendEmail({
        to: event.organizerId.email,
        subject: `Eventify: Event Approved! [${event.title}]`,
        html: buildEventValidationEmail(event.title, 'approved', null)
      });
    }

    res.json({ message: 'Event approved completely.', event });
  } catch (error) {
    console.error('Approve Event Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Admin: reject event
// @route   PUT /api/events/admin/reject/:id
const rejectEvent = async (req, res) => {
  try {
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ message: 'Rejection reason is required.' });

    const event = await Event.findById(req.params.id).populate('organizerId', 'email name');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    event.isApproved = false;
    event.adminStatus = 'rejected';
    event.adminComment = comment;
    await event.save();
    
    if (event.organizerId && event.organizerId.email) {
      await sendEmail({
        to: event.organizerId.email,
        subject: `Eventify: Event Rejected [Action Required]`,
        html: buildEventValidationEmail(event.title, 'rejected', comment)
      });
    }

    res.json({ message: 'Event officially rejected.', event });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add Notice to Event
// @route   POST /api/events/:id/notice
const addNotice = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.organizerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    event.notices.push({ message: req.body.message, date: Date.now() });
    await event.save();
    res.json({ message: 'Notice added', notices: event.notices });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Edit a Notice
// @route   PUT /api/events/:id/notice/:noticeId
const editNotice = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.organizerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const notice = event.notices.id(req.params.noticeId);
    if (!notice) return res.status(404).json({ message: 'Notice not found' });
    notice.message = req.body.message;
    await event.save();
    res.json({ message: 'Notice updated', notices: event.notices });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a Notice
// @route   DELETE /api/events/:id/notice/:noticeId
const deleteNotice = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.organizerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    event.notices.pull(req.params.noticeId);
    await event.save();
    res.json({ message: 'Notice deleted', notices: event.notices });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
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
};
