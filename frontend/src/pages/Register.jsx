import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Rocket, Mic, GraduationCap, MailCheck, User, UserCircle } from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import CustomSelect from '../components/CustomSelect';

const Register = () => {
  const { sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  // Multi-step state
  const [step, setStep] = useState(1);

  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'attendee', // Set in Step 1
    college: '',
    city: '',
    organizerType: 'independent',
    organization: '',
    bio: '',
  });

  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Skip step 1
  const handleRoleSelect = (role) => {
    setForm({ ...form, role });
    setStep(2);
  };

  const [demoOtp, setDemoOtp] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSlowWarning(false);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    const slowTimer = setTimeout(() => setSlowWarning(true), 6000);
    try {
      const response = await sendOtp(form);
      if (response && response.demoOtp) {
        setDemoOtp(response.demoOtp);
      }
      setStep(3);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to send OTP. Please try again.';
      setError(msg);
    } finally {
      clearTimeout(slowTimer);
      setSlowWarning(false);
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otpCode.length !== 6) {
      setError('Please enter a 6-digit OTP code');
      return;
    }
    setLoading(true);
    try {
      const data = await verifyOtp({ email: form.email, code: otpCode });
      if (data.user.role === 'organizer') {
        navigate('/dashboard');
      } else {
        navigate('/explore');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-start px-4 py-10 md:pb-30 md:pt-5">
      <div className="absolute top-1/3 right-1/4 w-80 h-80 z-[-5] rounded-full opacity-10 blur-3xl" style={{ background: 'var(--accent)' }} />

      <div className="w-full max-w-2xl animate-slideUp">
        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-8 gap-4 px-4 w-full max-w-sm mx-auto">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>1</div>
          <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-blue-600' : 'bg-slate-200'}`}></div>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2</div>
          <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 3 ? 'bg-blue-600' : 'bg-slate-200'}`}></div>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>3</div>
        </div>

        <div className="card p-6 md:p-8 z-90 relative overflow-hidden">
          {error && (
            <div className="mb-6 animate-fadeIn p-3 rounded-lg text-sm text-red-600 bg-red-50 border border-red-200 font-medium">
              {error}
            </div>
          )}
          {slowWarning && !error && (
            <div className="mb-6 animate-fadeIn p-3 rounded-lg text-sm text-amber-700 bg-amber-50 border border-amber-200">
              Server is warming up, this may take a few seconds...
            </div>
          )}

          {/* Step 1: Select Role */}
          {step === 1 && (
            <div className="animate-fadeIn">
               <div className="text-center mb-8">
                 <h2 className="text-3xl font-black mb-2 text-slate-800">Welcome to Eventify</h2>
                 <p className="text-slate-500 font-medium">How would you like to use the platform?</p>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <button 
                  onClick={() => handleRoleSelect('attendee')}
                  className="flex flex-col items-center justify-center p-8 border-2 border-slate-100 rounded-2xl hover:border-blue-500 hover:bg-blue-50/50 transition-all group shadow-sm hover:shadow-md"
                 >
                   <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-600 transition-colors">
                     <GraduationCap className="text-blue-600 group-hover:text-white transition-colors" size={32} />
                   </div>
                   <h3 className="text-xl font-bold text-slate-800 mb-2">Attendee</h3>
                   <p className="text-sm text-slate-500 text-center">I want to discover, book, and attend awesome local events.</p>
                 </button>

                 <button 
                  onClick={() => handleRoleSelect('organizer')}
                  className="flex flex-col items-center justify-center p-8 border-2 border-slate-100 rounded-2xl hover:border-emerald-500 hover:bg-emerald-50/50 transition-all group shadow-sm hover:shadow-md"
                 >
                   <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-emerald-600 transition-colors">
                     <Mic className="text-emerald-600 group-hover:text-white transition-colors" size={32} />
                   </div>
                   <h3 className="text-xl font-bold text-slate-800 mb-2">Organizer</h3>
                   <p className="text-sm text-slate-500 text-center">I want to create, manage, and host professional events.</p>
                 </button>
               </div>
               
               <p className="mt-8 text-center text-sm text-[var(--text-muted)]">
                 Already have an account?{' '}
                 <Link to="/login" className="text-[var(--primary)] hover:underline no-underline font-bold text-[12px] uppercase">
                   Sign in instead
                 </Link>
               </p>
            </div>
          )}

          {/* Step 2: User Details */}
          {step === 2 && (
            <div className="animate-slideUp">
               <div className="flex items-center gap-3 mb-6">
                 <button onClick={() => setStep(1)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors text-sm font-bold">←</button>
                 <h2 className="text-2xl font-black text-slate-800">Profile Details</h2>
               </div>

               <form onSubmit={handleSendOtp} className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 text-slate-300" size={18} />
                        <input type="text" name="name" value={form.name} onChange={handleChange} className="input-field !pl-10" placeholder="John Doe" required />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Email Address</label>
                      <input type="email" name="email" value={form.email} onChange={handleChange} className="input-field" placeholder="you@example.com" required />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Password</label>
                      <PasswordInput name="password" value={form.password} onChange={handleChange} placeholder="Min. 6 characters" />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Confirm Password</label>
                      <PasswordInput name="confirmPassword" value={form.confirmPassword} onChange={handleChange} placeholder="Re-enter password" />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">College / Institution</label>
                      <input type="text" name="college" value={form.college} onChange={handleChange} className="input-field" placeholder="Your college name" required />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">City <span className="text-[var(--text-muted)] opacity-60">(optional)</span></label>
                      <input type="text" name="city" value={form.city} onChange={handleChange} className="input-field" placeholder="Your city" />
                    </div>
                  </div>

                  {/* Organizer-specific fields */}
                  {form.role === 'organizer' && (
                    <div className="p-6 rounded-2xl animate-fadeIn flex flex-col gap-5 mt-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center gap-2 pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
                        <UserCircle size={16} className="text-emerald-500" />
                        <p className="text-[10px] text-emerald-600 uppercase tracking-widest font-black">Organizer Portfolio</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Organizing as</label>
                          <CustomSelect name="organizerType" value={form.organizerType} onChange={handleChange} options={[{ value: 'independent', label: 'Independent' }, { value: 'organization', label: 'Organization' }]} />
                        </div>

                        {form.organizerType === 'organization' && (
                          <div className="animate-fadeIn">
                            <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Company / Org Name</label>
                            <input type="text" name="organization" value={form.organization} onChange={handleChange} className="input-field" placeholder="e.g., Tech Club" required />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2 ml-1">Short Bio</label>
                        <textarea name="bio" value={form.bio} onChange={handleChange} className="input-field !py-3" rows="2" placeholder="Tell attendees a bit about yourself..." />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full !py-4 text-sm font-black uppercase tracking-widest mt-4"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center gap-2">
                         <div className="w-5 h-5 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                         <span>Sending...</span>
                      </div>
                    ) : (
                      <>Continue to Email Verification</>
                    )}
                  </button>
               </form>
            </div>
          )}

          {/* Step 3: Validate OTP */}
          {step === 3 && (
            <div className="animate-slideUp max-w-sm mx-auto py-4 text-center">
               <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                 <MailCheck size={40} />
               </div>
               <h2 className="text-2xl font-black text-slate-800 mb-2">Check your email</h2>
               <p className="text-sm text-slate-500 mb-8 font-medium">We've sent a 6-digit verification code to <span className="font-bold text-slate-800">{form.email}</span></p>

               {demoOtp && (
                 <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-left animate-fadeIn">
                   <p className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-1">Demo Mode Active</p>
                   <p className="text-sm text-amber-700 mb-2">Render blocked the email. Use this code instead:</p>
                   <div className="bg-white px-4 py-2 rounded-lg font-mono text-2xl font-black text-center text-slate-800 tracking-[0.2em] shadow-sm">
                     {demoOtp}
                   </div>
                 </div>
               )}

               <form onSubmit={handleVerifyOtp} className="flex flex-col gap-6">
                 <div>
                   <input 
                     type="text" 
                     maxLength="6"
                     value={otpCode}
                     onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                     className="w-full text-center text-4xl font-black tracking-[0.5em] py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-500 focus:bg-white transition-all outline-none" 
                     placeholder="000000" 
                     required
                   />
                 </div>
                 <button
                    type="submit"
                    disabled={loading || otpCode.length !== 6}
                    className="btn-primary w-full !py-4 text-sm font-black uppercase tracking-widest"
                  >
                    {loading ? (
                       <div className="w-5 h-5 border-[3px] border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                    ) : (
                      <>Complete Setup & Login</>
                    )}
                 </button>
               </form>
               
               <button 
                onClick={() => setStep(2)} 
                className="mt-6 text-xs text-slate-400 font-bold uppercase tracking-wider hover:text-slate-600 transition-colors"
               >
                 ← Back to Details
               </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Register;
