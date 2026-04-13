import { useNavigate } from 'react-router-dom';
import { MapPin, Image as ImageIcon, Calendar, Clock4, Users, CheckCircle2, AlertCircle, XCircle, ClipboardList } from 'lucide-react';

const HorizontalEventCard = ({ event, renderActions }) => {
  const navigate = useNavigate();
  const isExpired = new Date(event.date) < new Date(new Date().setHours(0,0,0,0));

  const booked = event.totalSeats - event.availableSeats;
  const fillPercentage = Math.min((booked / event.totalSeats) * 100, 100);

  const statusConfig = {
    approved: { color: 'text-emerald-600', border: 'border-emerald-200', bg: 'bg-emerald-50/50', icon: CheckCircle2, text: 'Approved' },
    pending: { color: 'text-amber-600', border: 'border-amber-200', bg: 'bg-amber-50/50', icon: AlertCircle, text: 'Pending' },
    rejected: { color: 'text-red-500', border: 'border-red-200', bg: 'bg-red-50/50', icon: XCircle, text: 'Rejected' }
  };
  const StatusObj = statusConfig[event.adminStatus || 'approved'] || statusConfig.approved;
  const StatusIcon = StatusObj.icon;

  const formattedDate = new Date(event.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric'});

  return (
    <div 
      onClick={() => navigate(`/events/${event._id}`)}
      className={`group flex flex-col sm:flex-row bg-white border border-gray-200 shadow-sm rounded-lg overflow-hidden cursor-pointer hover:border-gray-300 transition-colors h-auto ${isExpired ? 'opacity-75 grayscale-[0.3]' : ''}`}
    >
      
      {/* Left Flush Image (Blade hard grid) */}
      <div className="w-full sm:w-[260px] shrink-0 h-56 sm:h-auto relative overflow-hidden bg-gray-50 border-r border-gray-100">
        {event.poster ? (
           <img
             src={event.poster}
             alt={event.title}
             className="absolute inset-0 w-full h-full object-cover"
           />
        ) : (
           <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-gray-800">
             <ImageIcon size={32} className="text-gray-500" />
           </div>
        )}
      </div>

      {/* Right Content */}
      <div className="flex-1 px-8 py-7 flex flex-col justify-between overflow-hidden relative">
        
        <div className="flex flex-col gap-4">
          
          {/* Top Line: Title & Status */}
          <div className="flex justify-between items-start">
             <div className="flex items-center gap-4">
                <h3 className="text-xl font-bold text-gray-900 line-clamp-1 tracking-tight">
                  {event.title}
                </h3>
                <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide border ${StatusObj.border} ${StatusObj.color} ${StatusObj.bg}`}>
                  <StatusIcon size={14} strokeWidth={2.5} />
                  {StatusObj.text}
                </div>
             </div>
          </div>

          {/* Second Line: Minimal Meta Info */}
          <div className="flex flex-wrap items-center gap-6 text-[13px] font-medium text-gray-500 mt-1">
             <div className="flex items-center gap-2"><Calendar size={15} className="text-gray-400" /> {formattedDate}</div>
             <div className="flex items-center gap-2"><Clock4 size={15} className="text-gray-400" /> {event.time || 'TBD'}</div>
             <div className="flex items-center gap-2"><MapPin size={15} className="text-gray-400" /> <span className="max-w-[140px] truncate">{event.location}</span></div>
             <div className="font-semibold text-gray-400 tracking-wider uppercase ml-2">{event.category}</div>
             
             {event.shortlistingType === 'manual' && (
               <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] uppercase font-bold bg-purple-50 text-purple-700 border border-purple-200 ml-2">
                 <ClipboardList size={14} strokeWidth={2.5} /> Manual
               </div>
             )}
          </div>

          {/* Third Line: Strict Blade Progress Bar */}
          <div className="flex items-center gap-5 mt-4">
             <div className="flex-1 bg-gray-100 h-2 rounded-full overflow-hidden">
               <div 
                 className={`h-full bg-blue-600 transition-all duration-500 rounded-full`}
                 style={{ width: `${Math.max(fillPercentage, 1)}%` }}
               />
             </div>
             <div className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-gray-900">
                <Users size={16} className="text-gray-400" />
                {booked} <span className="text-gray-400">/ {event.totalSeats}</span>
             </div>
          </div>

        </div>

        {/* Bottom Actions Row */}
        {renderActions && (
          <div className="mt-5">
            {renderActions(event)}
          </div>
        )}

      </div>
    </div>
  );
};

export default HorizontalEventCard;
