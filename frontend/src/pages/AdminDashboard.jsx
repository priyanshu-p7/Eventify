import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPendingEvents, approveEvent, rejectEvent } from '../services/api';
import { ShieldCheck, CheckCircle, XCircle, FileText, Loader2, X } from 'lucide-react';
import HorizontalEventCard from '../components/HorizontalEventCard';

const AdminDashboard = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(null);
  
  // Custom Reject Modal State
  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    eventId: null,
    comment: ''
  });
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    fetchPendingEvents();
  }, []);

  const fetchPendingEvents = async () => {
    try {
      const { data } = await getPendingEvents();
      setEvents(data);
    } catch (error) {
      console.error('Error fetching pending events', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setApproving(id);
    try {
      await approveEvent(id);
      setEvents(events.filter(ev => ev._id !== id));
    } catch (error) {
      alert('Failed to approve the event.');
    } finally {
      setApproving(null);
    }
  };

  const openRejectModal = (id, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setRejectModal({ isOpen: true, eventId: id, comment: '' });
  };

  const closeRejectModal = () => {
    setRejectModal({ isOpen: false, eventId: null, comment: '' });
  };

  const submitReject = async () => {
    if (!rejectModal.comment.trim()) {
      alert("A compelling reason is strictly required to reject an event.");
      return;
    }

    setRejecting(true);
    try {
      await rejectEvent(rejectModal.eventId, rejectModal.comment);
      setEvents(events.filter(e => e._id !== rejectModal.eventId));
      closeRejectModal();
    } catch (error) {
      alert('Failed to reject the event.');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-10 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fadeIn">
        
        <div className="flex items-center gap-4 mb-8 border-b border-slate-200 pb-6">
          <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm">
            <ShieldCheck size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Admin Validation Center</h1>
            <p className="text-slate-500 font-medium mt-1">Review full event details before approving them to the public Explore feed.</p>
          </div>
          <div className="ml-auto flex items-center justify-center px-4 py-2 bg-amber-100 text-amber-800 font-black rounded-xl border border-amber-200 shadow-sm">
            <span className="text-xl mr-2">{events.length}</span> Pending
          </div>
        </div>

        {events.length === 0 ? (
          <div className="text-center py-32 px-4 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldCheck className="text-slate-300" size={50} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 tracking-tight">Queue is Empty</h3>
            <p className="text-slate-500 max-w-sm mx-auto">There are no pending events waiting for validation. Time for a coffee break!</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full px-4 sm:px-6 lg:px-8">
            {events.map((event) => (
              <div key={event._id} className="relative group">
                {/* Visual Event Card just like Explore Page */}
                <HorizontalEventCard 
                  event={event} 
                  renderActions={(evt) => (
                    <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-gray-100">
                      <Link 
                        onClick={(e)=>e.stopPropagation()} 
                        to={`/events/${evt._id}`} 
                        className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 flex items-center gap-2 text-[13px] font-semibold hover:bg-gray-50 transition-colors bg-white shadow-sm"
                      >
                        <FileText size={16} /> Inspect
                      </Link>
                      
                      <button 
                        onClick={(e) => handleApprove(evt._id, e)}
                        disabled={approving === evt._id}
                        className="px-4 py-2 rounded-md border border-transparent bg-emerald-600 text-white flex items-center gap-2 text-[13px] font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm"
                      >
                        {approving === evt._id ? <Loader2 size={16} className="animate-spin" /> : <><CheckCircle size={16} /> Approve Event</>}
                      </button>
                      
                      <button 
                        onClick={(e) => openRejectModal(evt._id, e)}
                        disabled={approving === evt._id}
                        className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 flex items-center gap-2 text-[13px] font-semibold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors bg-white shadow-sm"
                      >
                        <XCircle size={16} /> Reject Event
                      </button>
                    </div>
                  )}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modern React Modal for Rejection */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-slate-100 overflow-hidden animate-slideUp">
            
            {/* Header */}
            <div className="bg-red-50 p-6 flex items-start justify-between border-b border-red-100">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center shrink-0">
                  <XCircle size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-red-900 tracking-tight">Reject Event</h3>
                  <p className="text-red-700 text-sm font-medium mt-0.5">Please provide actionable feedback.</p>
                </div>
              </div>
              <button 
                onClick={closeRejectModal}
                className="w-8 h-8 flex items-center justify-center text-red-400 hover:bg-red-100 hover:text-red-600 rounded-full transition-colors"
              >
                 <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2 uppercase tracking-wide">
                <FileText size={16} className="text-slate-400" />
                Reason for Rejection
              </label>
              <textarea
                value={rejectModal.comment}
                onChange={(e) => setRejectModal({ ...rejectModal, comment: e.target.value })}
                placeholder="e.g., The poster image violates community guidelines, or the location details are fake..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-700 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white transition-all min-h-[120px] resize-y"
              ></textarea>
              <p className="text-xs font-bold text-slate-400 mt-3 flex gap-2">
                <span className="text-red-500">Notice:</span> This exact text will be automatically emailed to the event organizer.
              </p>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
               <button 
                 onClick={closeRejectModal}
                 className="px-6 py-3 font-bold text-slate-600 hover:bg-slate-200 bg-slate-100 rounded-xl transition-colors"
                 disabled={rejecting}
               >
                 Cancel
               </button>
               <button 
                 onClick={submitReject}
                 disabled={rejecting || !rejectModal.comment.trim()}
                 className="px-6 py-3 font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-md shadow-red-500/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
               >
                 {rejecting ? <Loader2 size={18} className="animate-spin" /> : 'Confirm Rejection'}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
