import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('eventify_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const sendRegisterOtp = (data) => API.post('/auth/send-register-otp', data);
export const verifyRegisterOtp = (data) => API.post('/auth/verify-register-otp', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');

// Events API
export const getEvents = (params) => API.get('/events', { params });
export const getMyEvents = () => API.get('/events/my');
export const getEventById = (id) => API.get(`/events/${id}`);
export const createEvent = (formData) =>
  API.post('/events/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const updateEvent = (id, formData) =>
  API.put(`/events/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const deleteEvent = (id) => API.delete(`/events/${id}`);
export const addEventNotice = (id, message) => API.post(`/events/${id}/notice`, { message });
export const editEventNotice = (id, noticeId, message) => API.put(`/events/${id}/notice/${noticeId}`, { message });
export const deleteEventNotice = (id, noticeId) => API.delete(`/events/${id}/notice/${noticeId}`);

// Admin API
export const getPendingEvents = () => API.get('/events/admin/pending');
export const approveEvent = (id) => API.put(`/events/admin/approve/${id}`);
export const rejectEvent = (id, comment) => API.put(`/events/admin/reject/${id}`, { comment });

// Bookings API
export const bookTicket = (data) => API.post('/bookings/book', data);
export const getMyBookings = () => API.get('/bookings/my');
export const getEventAttendees = (eventId) => API.get(`/bookings/event/${eventId}`);
export const updateBookingStatus = (id, status) => API.put(`/bookings/${id}/status`, { status });

// QR API
export const verifyQR = (data) => API.post('/qr/verify', data);

// AI Chatbot API
export const askChatbot = (message, area, category) => API.post('/chat', { message, area, category });

// Analytics API
export const getEventAnalytics = (eventId) => API.get(`/events/${eventId}/analytics`);

export default API;
