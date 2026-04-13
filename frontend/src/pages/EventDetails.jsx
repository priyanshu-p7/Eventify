import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getEventById, bookTicket, getMyBookings, getEventAnalytics, addEventNotice, editEventNotice, deleteEventNotice } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LocationPicker from '../components/LocationPicker';
import { Frown, ShieldCheck, PartyPopper, Clock4, GraduationCap, Globe, Calendar, Clock, MapPin, User, Ticket, AlertTriangle, CheckCircle, Users, ExternalLink, BellRing, Plus, Send, Pencil, Trash2, X, Check } from 'lucide-react';

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasBooked, setHasBooked] = useState(false);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [attendees, setAttendees] = useState([]);
  const [noticeText, setNoticeText] = useState('');
  const [addingNotice, setAddingNotice] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null); // { id, text }
  const [deletingNotice, setDeletingNotice] = useState(null);

  useEffect(() => {
    fetchEvent();
    if (user && user.role === 'attendee') {
      checkBookingStatus();
    }
    // eslint-disable-next-line
  }, [id, user]);

  const fetchEvent = async () => {
    try {
      const { data } = await getEventById(id);
      setEvent(data);
      
      // If user is organizer of this event, fetch analytics peek
      if (user && user.role === 'organizer' && (data.organizerId?._id === user._id || data.organizerId?._id === user.id || data.organizerId === user._id || data.organizerId === user.id)) {
        fetchOrganizerAnalytics();
      }
    } catch (error) {
      console.error('Error fetching event:', error);
    } finally {
      if (!user || user.role !== 'attendee') {
        setLoading(false);
      }
    }
  };

  const fetchOrganizerAnalytics = async () => {
    try {
      const { data } = await getEventAnalytics(id);
      setAttendees(data.attendees || []);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  const checkBookingStatus = async () => {
    try {
      const { data } = await getMyBookings();
      // Check if any of the user's bookings correspond to this event
      const alreadyBooked = data.some(b => b.eventId?._id === id || b.eventId === id);
      setHasBooked(alreadyBooked);
    } catch (err) {
      console.error('Error checking bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const isEligible = () => {
    if (!user) return false;
    if (user.role === 'organizer' && isOrganizer) return false;
    if (user.role === 'admin') return false;
    if (event.eventType === 'collegeOnlyEvent') {
      return user.college === event.allowedCollege;
    }
    return true;
  };

  const handleAddNotice = async (e) => {
    e.preventDefault();
    if (!noticeText.trim()) return;
    setAddingNotice(true);
    try {
      const { data } = await addEventNotice(id, noticeText);
      setEvent({ ...event, notices: data.notices });
      setNoticeText('');
    } catch (err) {
      alert('Failed to add notice');
    } finally {
      setAddingNotice(false);
    }
  };

  const handleEditNotice = async (noticeId) => {
    if (!editingNotice?.text?.trim()) return;
    try {
      const { data } = await editEventNotice(id, noticeId, editingNotice.text);
      setEvent({ ...event, notices: data.notices });
      setEditingNotice(null);
    } catch (err) {
      alert('Failed to update notice');
    }
  };

  const handleDeleteNotice = async (noticeId) => {
    setDeletingNotice(noticeId);
    try {
      const { data } = await deleteEventNotice(id, noticeId);
      setEvent({ ...event, notices: data.notices });
    } catch (err) {
      alert('Failed to delete notice');
    } finally {
      setDeletingNotice(null);
    }
  };

  const handleBook = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBooking(true);
    setMessage({ type: '', text: '' });
    try {
      const { data } = await bookTicket({ eventId: id, ticketCount: 1 });
      setMessage({ type: 'success', text: data.message + ' Check your email for the QR ticket.' });
      setHasBooked(true);
      fetchEvent(); // refresh seats
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Booking failed' });
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin shadow-sm" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center card p-10 bg-white shadow-sm">
          <div className="flex justify-center mb-5">
             <div className="w-20 h-20 rounded-2xl bg-red-50 flex items-center justify-center text-[var(--error)]">
               <Frown size={40} />
             </div>
          </div>
          <h2 className="text-3xl font-black mb-2 text-[var(--text-primary)]">Event not found</h2>
          <p className="text-[var(--text-secondary)]">The event you are looking for does not exist.</p>
        </div>
      </div>
    );
  }

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const isCollegeOnly = event.eventType === 'collegeOnlyEvent';
  const isExpired = new Date(event.date) < new Date(new Date().setHours(0,0,0,0));
  const isOrganizer = user?.role === 'organizer' && (event.organizerId?._id === user?.id || event.organizerId?._id === user?._id || event.organizerId === user?.id || event.organizerId === user?._id);

  return (
    <div className="min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Status Banners for Organizer */}
        {isOrganizer && event.adminStatus === 'pending' && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-4">
            <div className="text-amber-500 mt-1"><ShieldCheck size={24} /></div>
            <div>
              <h3 className="text-amber-800 font-bold text-lg">Awaiting Admin Validation</h3>
              <p className="text-amber-700 text-sm">This event is currently hidden from the public explore page until it is approved by an administrator.</p>
            </div>
          </div>
        )}

        {isOrganizer && event.adminStatus === 'rejected' && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-4">
            <div className="text-red-500 mt-1"><Frown size={24} /></div>
            <div>
              <h3 className="text-red-800 font-bold text-lg">Event Rejected</h3>
              <p className="text-red-700 text-sm font-medium mb-1">An admin has reviewed this event and rejected it with the following comment:</p>
              <p className="text-red-900 text-sm italic bg-red-100/50 p-2 rounded-lg border border-red-100">"{event.adminComment}"</p>
            </div>
          </div>
        )}
        <div className="animate-slideUp">
          
          {/* Poster */}
          <div className="relative h-[300px] md:h-[450px] rounded-3xl overflow-hidden mb-8 shadow-sm">
            {event.poster ? (
              <img src={event.poster} alt={event.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
                <PartyPopper size={120} className="text-white opacity-40" />
              </div>
            )}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(10,10,15,0.9) 0%, transparent 60%)' }} />
            
            <div className="absolute bottom-8 left-8 right-8">
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                {isExpired && (
                  <span className="badge px-4 py-2" style={{ background: 'rgba(239,68,68,0.9)', color: '#fff', border: 'none' }}>
                    <Clock4 size={14} className="mr-1.5" /> Event Expired
                  </span>
                )}
                <span className={`badge px-4 py-2 shadow-sm`} style={{ background: 'rgba(255,255,255,0.95)', color: isCollegeOnly ? '#d97706' : '#059669' }}>
                   {isCollegeOnly ? <><GraduationCap size={14} className="mr-1.5" /> {event.allowedCollege}</> : <><Globe size={14} className="mr-1.5" /> Open for All</>}
                </span>
                <span className="badge px-4 py-2 backdrop-blur-md" style={{ background: 'rgba(0,0,0,0.5)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>
                  {event.category}
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black text-white leading-tight">{event.title}</h1>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Main content */}
            <div className="lg:col-span-2 space-y-8">
              
              <div className="card p-8 bg-white shadow-sm">
                <h2 className="text-2xl font-bold mb-5 flex items-center gap-2"><MapPin className="text-[var(--primary)]" size={24}/> About this event</h2>
                <div className="prose prose-blue max-w-none text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap font-medium">
                  {event.description}
                </div>
              </div>

              <div className="card p-8 bg-white shadow-sm">
                <h2 className="text-2xl font-bold mb-6">Event Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="flex items-start gap-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--primary-light)] transition-colors">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 text-[var(--primary)] shrink-0">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-0.5">Date</p>
                      <p className="font-semibold text-[var(--text-primary)]">{formatDate(event.date)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--primary-light)] transition-colors">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 text-[var(--primary)] shrink-0">
                      <Clock size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-0.5">Time</p>
                      <p className="font-semibold text-[var(--text-primary)]">{event.time}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--primary-light)] transition-colors">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 text-[var(--primary)] shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-0.5">Location</p>
                      <p className="font-semibold text-[var(--text-primary)]">{event.location}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--primary-light)] transition-colors">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50 text-[var(--primary)] shrink-0">
                      <User size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-bold mb-0.5">Organized by</p>
                      <p className="font-semibold text-[var(--text-primary)]">{event.organizerId?.name}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Event Notices */}
              {(event.notices?.length > 0 || isOrganizer) && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  
                  {/* Notice Header */}
                  <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                      <BellRing size={16} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 m-0 uppercase tracking-wider">Official Notices</h2>
                      <p className="text-gray-500 text-xs font-medium m-0">Updates from the event organizer</p>
                    </div>
                    {event.notices?.length > 0 && (
                      <span className="ml-auto bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full border border-blue-100">
                        {event.notices.length} {event.notices.length === 1 ? 'Notice' : 'Notices'}
                      </span>
                    )}
                  </div>
                  
                  {/* Notice Cards */}
                  <div className="p-5 space-y-3">
                    {event.notices?.length > 0 ? (
                      [...event.notices].reverse().map((notice, i) => (
                        <div key={notice._id || i} className="group relative bg-gray-50 border border-gray-200 rounded-lg p-4 animate-fadeIn hover:border-gray-300 hover:shadow-sm transition-all">
                          
                          {/* Left accent bar */}
                          <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-blue-600 rounded-full" />

                          {/* Timestamp row */}
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider pl-3">
                              {new Date(notice.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · {new Date(notice.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            
                            {/* Organizer Controls */}
                            {isOrganizer && editingNotice?.id !== notice._id && (
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => setEditingNotice({ id: notice._id, text: notice.message })}
                                  className="p-1.5 rounded-md hover:bg-gray-200 text-gray-500 transition-colors"
                                  title="Edit notice"
                                >
                                  <Pencil size={13} strokeWidth={2.5} />
                                </button>
                                <button
                                  onClick={() => handleDeleteNotice(notice._id)}
                                  disabled={deletingNotice === notice._id}
                                  className="p-1.5 rounded-md hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40"
                                  title="Delete notice"
                                >
                                  {deletingNotice === notice._id
                                    ? <div className="w-3 h-3 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
                                    : <Trash2 size={13} strokeWidth={2.5} />
                                  }
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Content or Edit Input */}
                          {isOrganizer && editingNotice?.id === notice._id ? (
                            <div className="flex gap-2 mt-1 pl-3">
                              <input
                                autoFocus
                                type="text"
                                value={editingNotice.text}
                                onChange={(e) => setEditingNotice({ ...editingNotice, text: e.target.value })}
                                className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-md text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              />
                              <button
                                onClick={() => handleEditNotice(notice._id)}
                                className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1"
                              >
                                <Check size={14} /> Save
                              </button>
                              <button
                                onClick={() => setEditingNotice(null)}
                                className="px-3 py-2 bg-white border border-gray-200 text-gray-600 rounded-md text-sm hover:bg-gray-50 transition-colors"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-700 font-medium leading-relaxed pl-3">{notice.message}</p>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-lg">
                        <BellRing size={28} className="mx-auto text-gray-300 mb-2" />
                        <p className="text-sm text-gray-500 font-medium">No notices posted yet.</p>
                        <p className="text-xs text-gray-400 mt-1">Check back later for important updates.</p>
                      </div>
                    )}
                  </div>

                  {/* Organizer Compose area */}
                  {isOrganizer && (
                    <form onSubmit={handleAddNotice} className="px-5 pb-5">
                       <div className="border-t border-gray-100 pt-5">
                         <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                           <Plus size={12} /> Post New Notice
                         </label>
                         <div className="flex gap-3">
                           <input 
                             type="text" 
                             value={noticeText}
                             onChange={(e) => setNoticeText(e.target.value)}
                             placeholder="e.g. Venue changed to Hall B, dress code is formal..."
                             className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
                             required
                           />
                           <button 
                             type="submit" 
                             disabled={addingNotice}
                             className="px-5 py-2.5 bg-gray-900 text-white rounded-md text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors flex items-center gap-2 shrink-0"
                           >
                             {addingNotice ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send size={15} /> Post</>}
                           </button>
                         </div>
                       </div>
                    </form>
                  )}
                </div>
              )}

              {/* Map */}
              {event.latitude && event.longitude && (
                <div className="card p-8 bg-white shadow-sm overflow-hidden">
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                    <MapPin size={24} className="text-[var(--primary)]" /> Event Location Map
                  </h2>
                  <div className="rounded-2xl w-full">
                    <LocationPicker
                      latitude={event.latitude}
                      longitude={event.longitude}
                      readOnly={true}
                      height="300px"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar - Booking */}
            <div className="sticky top-28 self-start space-y-6">
              <div className="card p-8 bg-white shadow-sm border border-[var(--border)]">
                
                {/* Seats */}
                <div className="text-center mb-8">
                  <div className="text-6xl font-black mb-2 tracking-tight" style={{ color: event.availableSeats > 0 ? 'var(--success)' : 'var(--error)' }}>
                    {event.availableSeats}
                  </div>
                  <p className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">Seats available of {event.totalSeats}</p>
                  <div className="w-full h-3 rounded-full mt-4 overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-1000 ease-in-out"
                      style={{
                        width: `${((event.totalSeats - event.availableSeats) / event.totalSeats) * 100}%`,
                        background: 'var(--gradient-primary)',
                      }}
                    />
                  </div>
                </div>

                {/* Eligibility warning */}
                {user && isCollegeOnly && !isEligible() && (
                  <div className="mb-6 p-4 rounded-xl flex items-start gap-3 bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                    <span className="text-sm font-semibold">
                      This event is restricted strictly to students of {event.allowedCollege}
                    </span>
                  </div>
                )}

                {message.text && (
                  <div
                    className="mb-6 p-4 rounded-xl text-sm font-medium flex items-center gap-2"
                    style={{
                      background: message.type === 'success' ? '#f0fdf4' : '#fef2f2',
                      border: `1px solid ${message.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                      color: message.type === 'success' ? '#166534' : '#991b1b',
                    }}
                  >
                    {message.type === 'success' ? <PartyPopper size={18} /> : <AlertTriangle size={18} />}
                    {message.text}
                  </div>
                )}

                {/* Ticket selector removed: Attendees can only book 1 ticket */}

                {hasBooked ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl flex items-center justify-center gap-2 bg-blue-50 text-blue-700 border border-blue-200">
                      <CheckCircle size={20} />
                      <span className="font-bold">You have booked this event</span>
                    </div>
                    <Link
                      to="/my-tickets"
                      className="btn-primary w-full flex items-center justify-center gap-2 !py-4 text-lg font-bold shadow-lg shadow-blue-500/20 no-underline"
                    >
                      <Ticket size={24} className="mr-1" /> View Ticket
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={handleBook}
                    disabled={
                      booking ||
                      isExpired ||
                      event.availableSeats <= 0 ||
                      (user && !isEligible())
                    }
                    className="btn-primary w-full flex items-center justify-center gap-2 !py-4 text-lg font-bold shadow-lg shadow-blue-500/20"
                  >
                    {booking ? (
                      <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
                    ) : isExpired ? (
                      <><Clock4 size={20} /> Event Expired</>
                    ) : event.availableSeats <= 0 ? (
                      'Sold Out'
                    ) : !user ? (
                      <><User size={20} /> Login to Book</>
                    ) : (user.role === 'admin') ? (
                      'Admins Cannot Book'
                    ) : (user.role === 'organizer' && isOrganizer) ? (
                      'Cannot Book Own Event'
                    ) : event.shortlistingType === 'manual' ? (
                      <><Ticket size={24} className="mr-1" /> Request to Attend</>
                    ) : (
                      <><Ticket size={24} className="mr-1" /> Book Now</>
                    )}
                  </button>
                )}
              </div>

              {/* Organizer Attendees Preview */}
              {isOrganizer && (
                <div className="card p-6 bg-white shadow-sm border border-[var(--border)]">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg flex items-center gap-2"><Users size={18} className="text-[var(--primary)]" /> Recent Bookings</h3>
                    <span className="text-xs font-bold text-[var(--text-muted)] bg-slate-100 px-2 py-1 rounded-md">{attendees.length} Total</span>
                  </div>
                  
                  {attendees.length === 0 ? (
                     <div className="text-sm text-[var(--text-secondary)] text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                       No tickets booked yet.
                     </div>
                  ) : (
                    <div className="space-y-3 mb-4">
                      {attendees.slice(0, 3).map((attendee, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-[var(--primary)] shrink-0 flex items-center justify-center text-white text-xs font-bold">
                                {(attendee.userName || '').charAt(0).toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-slate-800 leading-tight">{attendee.userName}</span>
                                <span className="text-xs text-slate-500 truncate max-w-[120px]">{attendee.userEmail}</span>
                              </div>
                           </div>
                           <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-md ${attendee.status === 'checked-in' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                             {attendee.status === 'checked-in' ? 'Checked' : 'Booked'}
                           </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <Link to={`/analytics/${event._id}`} className="btn-secondary w-full flex items-center justify-center gap-2 !py-2.5 text-sm !bg-slate-50 hover:!bg-slate-100 !border-slate-200 !text-slate-700 no-underline">
                    View Full Attendee List <ExternalLink size={14} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
