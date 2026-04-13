import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyEvents, deleteEvent, getEventAnalytics } from '../services/api';
import HorizontalEventCard from '../components/HorizontalEventCard';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, Eye, Settings, ClipboardList, Pencil, Trash2, LayoutDashboard, Calendar, Ticket, CheckSquare, Users } from 'lucide-react';

const OrganizerDashboard = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalEvents: 0,
    totalSeats: 0,
    bookedSeats: 0,
    checkedIn: 0,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data } = await getMyEvents();
      // data is already filtered by backend
      const myEvents = data;
      setEvents(myEvents);

      // Aggregate dashboard stats
      let totalCheckedIn = 0;
      
      // Fetch analytics for each event to get check-in counts
      if (myEvents.length > 0) {
        try {
          const analyticsPromises = myEvents.map(e => getEventAnalytics(e._id));
          const analyticsResults = await Promise.all(analyticsPromises);
          
          analyticsResults.forEach(res => {
            const checkedInCount = res.data.attendees.filter(a => a.status === 'checked-in').length;
            totalCheckedIn += checkedInCount;
          });
        } catch (err) {
          console.error("Error fetching event analytics counts", err);
        }
      }

      const stats = myEvents.reduce(
        (acc, event) => {
          acc.totalEvents += 1;
          acc.totalSeats += event.totalSeats;
          acc.bookedSeats += (event.totalSeats - event.availableSeats);
          return acc;
        },
        { totalEvents: 0, totalSeats: 0, bookedSeats: 0, checkedIn: 0 }
      );
      
      stats.checkedIn = totalCheckedIn;
      setAnalytics(stats);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      try {
        await deleteEvent(eventId);
        setEvents(events.filter((e) => e._id !== eventId));
        fetchDashboardData(); // Refresh analytics
      } catch (error) {
        console.error('Error deleting event:', error);
        alert('Failed to delete event');
      }
    }
  };

  const isEventExpired = (dateStr) => {
    const eventDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize today to midnight
    return eventDate < today;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header spanning exactly like the reference UI top section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl font-black mb-2 flex items-center gap-3">
              <LayoutDashboard size={32} className="text-[var(--primary)]" />
              Dashboard
            </h1>
            <p className="text-[var(--text-secondary)]">Manage your events and track analytics in real-time.</p>
          </div>
          <Link to="/create-event" className="btn-primary !py-3 !px-6 no-underline flex items-center justify-center gap-2 shrink-0">
            <PlusCircle size={20} /> Create New Event
          </Link>
        </div>

        {/* Analytics (Styled like Reference Clean Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 animate-slideUp">
          {[
            { label: 'Total Events', value: analytics.totalEvents, icon: <Calendar className="text-blue-500" size={24} />, bg: 'bg-blue-50' },
            { label: 'Total Capacity', value: analytics.totalSeats, icon: <Users className="text-indigo-500" size={24} />, bg: 'bg-indigo-50' },
            { label: 'Tickets Booked', value: analytics.bookedSeats, icon: <Ticket className="text-emerald-500" size={24} />, bg: 'bg-emerald-50' },
            { label: 'Checked In', value: analytics.checkedIn, icon: <CheckSquare className="text-amber-500" size={24} />, bg: 'bg-amber-50' },
          ].map((stat, i) => (
            <div key={i} className="card p-6 flex flex-col justify-between bg-white shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wide">{stat.label}</p>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${stat.bg}`}>
                   {stat.icon}
                </div>
              </div>
              <h2 className="text-4xl font-black text-[var(--text-primary)]">{stat.value}</h2>
            </div>
          ))}
        </div>

        {/* My Events List */}
        <div className="animate-fadeIn">
          <h2 className="text-2xl font-bold mb-6">Your Organized Events</h2>

          {events.length === 0 ? (
            <div className="text-center py-24 card bg-white">
              <div className="flex justify-center mb-4">
                 <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
                   <Calendar size={32} className="text-[var(--primary)]" />
                 </div>
              </div>
              <h3 className="text-xl font-bold mb-2">No events created yet</h3>
              <p className="text-[var(--text-secondary)] mb-6">Create your first event and start managing attendees.</p>
              <Link to="/create-event" className="btn-primary !py-2.5 !px-6 no-underline inline-flex items-center gap-2">
                <PlusCircle size={18} /> Create Event
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full px-4 sm:px-6 lg:px-8">
              {events.map((event) => {
                const expired = isEventExpired(event.date);
                
                return (
                  <div key={event._id} className="relative group">

                    
                    <HorizontalEventCard 
                      event={event} 
                      renderActions={(evt) => (
                        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-gray-100">
                           <Link 
                             onClick={(e)=>e.stopPropagation()} 
                             to={`/events/${evt._id}`} 
                             className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 flex items-center gap-2 text-[13px] font-semibold hover:bg-gray-50 transition-colors bg-white shadow-sm"
                           >
                             <Eye size={16} /> View
                           </Link>
                           
                           <Link 
                             onClick={(e)=>e.stopPropagation()} 
                             to={`/analytics/${evt._id}`} 
                             className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 flex items-center gap-2 text-[13px] font-semibold hover:bg-gray-50 transition-colors bg-white shadow-sm"
                           >
                             <Settings size={16} /> Manage
                           </Link>
                           
                           <Link 
                             onClick={(e)=>e.stopPropagation()} 
                             to={`/edit-event/${evt._id}`} 
                             className="px-4 py-2 rounded-md border border-blue-600 text-blue-600 flex items-center gap-2 text-[13px] font-semibold hover:bg-blue-50 transition-colors bg-white shadow-sm"
                           >
                             <Pencil size={16} /> Edit
                           </Link>
                           
                           <button 
                             onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(evt._id); }} 
                             className="px-4 py-2 rounded-md border border-red-500 text-red-600 flex items-center gap-2 text-[13px] font-semibold hover:bg-red-50 transition-colors bg-white shadow-sm ml-auto"
                           >
                             <Trash2 size={16} /> Delete
                           </button>
                        </div>
                      )}
                    />

                    

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;
