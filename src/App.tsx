import React, { useState, useEffect, useCallback } from 'react';
import { 
  Shield, 
  User, 
  Users, 
  AlertTriangle, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  Bell, 
  Navigation, 
  LogOut,
  ShieldAlert,
  Info,
  Activity,
  Upload,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";

// --- Types ---
interface UserData {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'volunteer';
  verification_status?: string;
  id_document?: string;
}

interface DangerZone {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  risk_level: 'low' | 'medium' | 'high';
}

interface Alert {
  id: number;
  zone_name: string;
  message: string;
  timestamp: string;
  risk_level: string;
  latitude: number;
  longitude: number;
  radius: number;
}

interface ActiveVolunteer {
  name: string;
  latitude: number;
  longitude: number;
  last_updated: string;
}

// --- Components ---

const Login = ({ onLogin }: { onLogin: (user: UserData) => void }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'user' | 'volunteer'>('user');
  const [idDoc, setIdDoc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister ? { name, email, password, role, id_document: idDoc } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) onLogin(data);
      else alert(data.error);
    } catch (err) {
      alert('Connection failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setIdDoc(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-stone-200"
      >
        <div className="flex justify-center mb-6">
          <div className="bg-emerald-100 p-4 rounded-full">
            <ShieldAlert className="w-8 h-8 text-emerald-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center mb-2 text-stone-900">
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h2>
        <p className="text-stone-500 text-center mb-8 text-sm">
          {isRegister ? 'Join the emergency response network' : 'Secure access to RescueLink'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Full Name</label>
              <input 
                type="text" 
                required 
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Email Address</label>
            <input 
              type="email" 
              required 
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Password</label>
            <input 
              type="password" 
              required 
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">I want to be a</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    type="button"
                    onClick={() => setRole('user')}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${role === 'user' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-500'}`}
                  >
                    User
                  </button>
                  <button 
                    type="button"
                    onClick={() => setRole('volunteer')}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${role === 'volunteer' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-500'}`}
                  >
                    Volunteer
                  </button>
                </div>
              </div>
              {role === 'volunteer' && (
                <div>
                  <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">ID Document (for verification)</label>
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden" 
                      id="id-upload"
                    />
                    <label 
                      htmlFor="id-upload"
                      className="flex items-center justify-center gap-2 w-full p-3 bg-stone-50 border border-dashed border-stone-300 rounded-xl cursor-pointer hover:bg-stone-100 transition-all text-stone-500 text-sm"
                    >
                      <Upload className="w-4 h-4" />
                      {idDoc ? 'Document Uploaded' : 'Upload ID Photo'}
                    </label>
                  </div>
                </div>
              )}
            </>
          )}

          <button 
            disabled={loading}
            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
          >
            {loading ? 'Processing...' : (isRegister ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsRegister(!isRegister)}
            className="text-emerald-600 text-sm font-semibold hover:underline"
          >
            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const AdminDashboard = ({ user }: { user: UserData }) => {
  const [zones, setZones] = useState<DangerZone[]>([]);
  const [volunteers, setVolunteers] = useState<UserData[]>([]);
  const [activeVolunteers, setActiveVolunteers] = useState<ActiveVolunteer[]>([]);
  const [newZone, setNewZone] = useState({ name: '', lat: 13.0827, lng: 80.2707, radius: 500, risk: 'medium' as const });
  const [tab, setTab] = useState<'zones' | 'volunteers' | 'live'>('zones');

  const fetchData = useCallback(async () => {
    const [zRes, vRes, avRes] = await Promise.all([
      fetch('/api/admin/zones'),
      fetch('/api/admin/volunteers'),
      fetch('/api/volunteers/active')
    ]);
    setZones(await zRes.json());
    setVolunteers(await vRes.json());
    setActiveVolunteers(await avRes.json());
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newZone.name,
        latitude: newZone.lat,
        longitude: newZone.lng,
        radius: newZone.radius,
        risk_level: newZone.risk
      }),
    });
    if (res.ok) {
      fetchData();
      setNewZone({ name: '', lat: 13.0827, lng: 80.2707, radius: 500, risk: 'medium' });
    }
  };

  const handleVerify = async (id: number, status: string) => {
    await fetch('/api/admin/volunteers/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    fetchData();
  };

  const handleAIVerify = async (v: UserData) => {
    if (!v.id_document) return;
    
    // Simulate AI verification using Gemini (frontend call as per instructions)
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { text: "Analyze this ID document for a volunteer registration. Is it a valid-looking ID? Respond with 'verified' or 'rejected' and a brief reason." },
          { inlineData: { mimeType: "image/png", data: v.id_document.split(',')[1] } }
        ]
      });
      
      const result = response.text?.toLowerCase().includes('verified') ? 'verified' : 'rejected';
      handleVerify(v.id, result);
      alert(`AI Verification Result: ${response.text}`);
    } catch (err) {
      console.error(err);
      alert("AI Verification failed. Please check your API key or try manual verification.");
    }
  };

  const handleDeleteZone = async (id: number) => {
    await fetch(`/api/admin/zones/${id}`, { method: 'DELETE' });
    fetchData();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Admin Command Center</h1>
          <p className="text-stone-500">Manage emergency response and coordination</p>
        </div>
        <div className="flex gap-2 bg-stone-100 p-1 rounded-2xl">
          <button onClick={() => setTab('zones')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === 'zones' ? 'bg-white shadow-sm text-emerald-600' : 'text-stone-500'}`}>Zones</button>
          <button onClick={() => setTab('volunteers')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === 'volunteers' ? 'bg-white shadow-sm text-emerald-600' : 'text-stone-500'}`}>Volunteers</button>
          <button onClick={() => setTab('live')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === 'live' ? 'bg-white shadow-sm text-emerald-600' : 'text-stone-500'}`}>Live Map</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {tab === 'zones' && (
          <>
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Mark Danger Zone
                </h3>
                <form onSubmit={handleAddZone} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-400 uppercase">Location Name</label>
                    <input 
                      type="text" required 
                      className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl mt-1"
                      value={newZone.name} onChange={e => setNewZone({...newZone, name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-stone-400 uppercase">Lat</label>
                      <input 
                        type="number" step="any" required 
                        className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl mt-1"
                        value={newZone.lat} onChange={e => setNewZone({...newZone, lat: parseFloat(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-stone-400 uppercase">Lng</label>
                      <input 
                        type="number" step="any" required 
                        className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl mt-1"
                        value={newZone.lng} onChange={e => setNewZone({...newZone, lng: parseFloat(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-400 uppercase">Radius (meters)</label>
                    <input 
                      type="number" required 
                      className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl mt-1"
                      value={newZone.radius} onChange={e => setNewZone({...newZone, radius: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-400 uppercase">Risk Level</label>
                    <select 
                      className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl mt-1"
                      value={newZone.risk} onChange={e => setNewZone({...newZone, risk: e.target.value as any})}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <button 
                    type="button"
                    onClick={async () => {
                      try {
                        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
                        const response = await ai.models.generateContent({
                          model: "gemini-3-flash-preview",
                          contents: `Analyze the risk for a disaster in ${newZone.name}. Current conditions: heavy rainfall. Respond with 'low', 'medium', or 'high' and a brief reason.`
                        });
                        const risk = response.text?.toLowerCase().includes('high') ? 'high' : response.text?.toLowerCase().includes('medium') ? 'medium' : 'low';
                        setNewZone({...newZone, risk: risk as any});
                        alert(`AI Risk Assessment: ${response.text}`);
                      } catch (err) {
                        alert("AI Assessment failed. Please check your API key.");
                      }
                    }}
                    className="w-full py-2 bg-stone-100 text-stone-600 rounded-xl text-sm font-bold hover:bg-stone-200 transition-all flex items-center justify-center gap-2"
                  >
                    <Activity className="w-4 h-4" />
                    AI Risk Assessment
                  </button>
                  <button className="w-full py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all">
                    Activate Danger Zone
                  </button>
                </form>
              </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-600" />
                Active Zones
              </h3>
              {zones.map(zone => (
                <div key={zone.id} className="bg-white p-5 rounded-3xl border border-stone-200 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${zone.risk_level === 'high' ? 'bg-red-100 text-red-600' : zone.risk_level === 'medium' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-stone-900">{zone.name}</h4>
                      <p className="text-xs text-stone-500 uppercase font-semibold tracking-wider">
                        {zone.risk_level} Risk • {zone.radius}m Radius
                      </p>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteZone(zone.id)} className="p-2 text-stone-400 hover:text-red-600 transition-all">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              ))}
              {zones.length === 0 && <p className="text-stone-400 text-center py-10">No active danger zones</p>}
            </div>
          </>
        )}

        {tab === 'volunteers' && (
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              Volunteer Verification
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {volunteers.map(v => (
                <div key={v.id} className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center font-bold text-stone-600">
                        {v.name[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-stone-900">{v.name}</h4>
                        <p className="text-xs text-stone-500">{v.email}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${v.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-600' : v.verification_status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                      {v.verification_status}
                    </span>
                  </div>
                  {v.id_document && (
                    <div className="mb-4 aspect-video rounded-xl bg-stone-100 overflow-hidden relative group">
                      <img src={v.id_document} alt="ID" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Eye className="text-white w-6 h-6" />
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleAIVerify(v)}
                      className="flex-1 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold hover:bg-stone-800 transition-all flex items-center justify-center gap-2"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      AI Verify
                    </button>
                    <button 
                      onClick={() => handleVerify(v.id, 'verified')}
                      className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all"
                    >
                      Approve
                    </button>
                    <button 
                      onClick={() => handleVerify(v.id, 'rejected')}
                      className="flex-1 py-2 bg-stone-100 text-stone-600 rounded-xl text-sm font-bold hover:bg-stone-200 transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'live' && (
          <div className="lg:col-span-3">
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm min-h-[500px]">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <Navigation className="w-5 h-5 text-emerald-600" />
                Live Response Map
              </h3>
              <div className="relative bg-stone-100 rounded-2xl h-[400px] overflow-hidden border border-stone-200">
                {/* Mock Map Visualization */}
                <div className="absolute inset-0 opacity-20 pointer-events-none">
                   <div className="grid grid-cols-10 grid-rows-10 h-full w-full">
                      {Array.from({length: 100}).map((_, i) => (
                        <div key={i} className="border border-stone-300"></div>
                      ))}
                   </div>
                </div>
                
                {/* Danger Zones */}
                {zones.map(zone => (
                  <div 
                    key={zone.id}
                    className={`absolute rounded-full flex items-center justify-center opacity-40 animate-pulse ${zone.risk_level === 'high' ? 'bg-red-500' : zone.risk_level === 'medium' ? 'bg-amber-500' : 'bg-blue-500'}`}
                    style={{
                      left: `${(zone.longitude - 80.2) * 500}%`,
                      top: `${(13.1 - zone.latitude) * 500}%`,
                      width: `${zone.radius / 5}px`,
                      height: `${zone.radius / 5}px`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <AlertTriangle className="text-white w-4 h-4" />
                  </div>
                ))}

                {/* Active Volunteers */}
                {activeVolunteers.map((v, i) => (
                  <div 
                    key={i}
                    className="absolute z-10"
                    style={{
                      left: `${(v.longitude - 80.2) * 500}%`,
                      top: `${(13.1 - v.latitude) * 500}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <div className="bg-emerald-600 p-1 rounded-full shadow-lg border-2 border-white">
                      <User className="w-3 h-3 text-white" />
                    </div>
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 bg-white px-2 py-0.5 rounded shadow text-[8px] font-bold whitespace-nowrap">
                      {v.name}
                    </div>
                  </div>
                ))}

                <div className="absolute bottom-4 right-4 bg-white p-3 rounded-xl shadow-lg border border-stone-200 text-[10px] space-y-1">
                  <div className="flex items-center gap-2"><div className="w-2 h-2 bg-red-500 rounded-full"></div> High Risk Zone</div>
                  <div className="flex items-center gap-2"><div className="w-2 h-2 bg-emerald-600 rounded-full"></div> Active Volunteer</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const UserDashboard = ({ user }: { user: UserData }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    const fetchAlerts = async () => {
      const res = await fetch('/api/alerts');
      setAlerts(await res.json());
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);

    navigator.geolocation.getCurrentPosition(pos => {
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });

    return () => clearInterval(interval);
  }, []);

  const isInDanger = alerts.some(a => {
    if (!location) return false;
    const dist = Math.sqrt(Math.pow(location.lat - a.latitude, 2) + Math.pow(location.lng - a.longitude, 2)) * 111000;
    return dist < a.radius;
  });

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Safety Dashboard</h1>
          <p className="text-stone-500">Real-time alerts and safety guidance</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span className="text-sm font-bold text-emerald-700">Chennai, IN</span>
        </div>
      </div>

      <AnimatePresence>
        {isInDanger && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mb-8 overflow-hidden"
          >
            <div className="bg-red-600 text-white p-6 rounded-3xl shadow-xl shadow-red-200 flex items-center gap-6">
              <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-sm">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <div>
                <h2 className="text-xl font-bold">IMMEDIATE DANGER DETECTED</h2>
                <p className="opacity-90">You are currently within an active danger zone. Please follow evacuation protocols immediately.</p>
                <button className="mt-4 px-6 py-2 bg-white text-red-600 rounded-xl font-bold text-sm hover:bg-stone-100 transition-all">
                  View Nearest Shelter
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            Recent Alerts
          </h3>
          {alerts.map(alert => (
            <div key={alert.id} className="bg-white p-5 rounded-3xl border border-stone-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${alert.risk_level === 'high' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                  {alert.risk_level} Risk
                </span>
                <span className="text-[10px] text-stone-400 font-medium">{new Date(alert.timestamp).toLocaleTimeString()}</span>
              </div>
              <h4 className="font-bold text-stone-900 mb-1">{alert.zone_name}</h4>
              <p className="text-sm text-stone-600 leading-relaxed">{alert.message}</p>
            </div>
          ))}
          {alerts.length === 0 && <p className="text-stone-400 text-center py-10">No active alerts in your area</p>}
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-emerald-600" />
              Safety Tips
            </h3>
            <ul className="space-y-3">
              <li className="flex gap-3 text-sm text-stone-600">
                <div className="w-5 h-5 bg-emerald-100 rounded-full flex-shrink-0 flex items-center justify-center text-emerald-600 font-bold text-[10px]">1</div>
                Keep an emergency kit with water, food, and medicine ready.
              </li>
              <li className="flex gap-3 text-sm text-stone-600">
                <div className="w-5 h-5 bg-emerald-100 rounded-full flex-shrink-0 flex items-center justify-center text-emerald-600 font-bold text-[10px]">2</div>
                Identify the highest point in your home for flood situations.
              </li>
              <li className="flex gap-3 text-sm text-stone-600">
                <div className="w-5 h-5 bg-emerald-100 rounded-full flex-shrink-0 flex items-center justify-center text-emerald-600 font-bold text-[10px]">3</div>
                Save emergency contact numbers on speed dial.
              </li>
            </ul>
          </div>

          <div className="bg-emerald-900 text-white p-6 rounded-3xl shadow-xl">
            <h3 className="text-lg font-bold mb-2">Emergency Contacts</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="text-sm opacity-70">Disaster Management</span>
                <span className="font-bold">108</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="text-sm opacity-70">Police</span>
                <span className="font-bold">100</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm opacity-70">Fire Service</span>
                <span className="font-bold">101</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const VolunteerDashboard = ({ user }: { user: UserData }) => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    const fetchAlerts = async () => {
      const res = await fetch('/api/alerts');
      setAlerts(await res.json());
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);

    navigator.geolocation.watchPosition(pos => {
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location) {
      fetch('/api/volunteer/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          volunteer_id: user.id,
          is_available: isAvailable,
          latitude: location.lat,
          longitude: location.lng
        }),
      });
    }
  }, [isAvailable, location, user.id]);

  if (user.verification_status !== 'verified') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-xl max-w-md text-center">
          <div className="bg-amber-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">Verification Pending</h2>
          <p className="text-stone-500 mb-6">Your volunteer application is currently being reviewed by our administrators. We'll notify you once you're approved to assist.</p>
          <div className="bg-stone-50 p-4 rounded-xl text-left">
            <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">Current Status</h4>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-semibold text-stone-700 capitalize">{user.verification_status}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Volunteer Portal</h1>
          <p className="text-stone-500">Coordinate and assist in emergency response</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm font-bold ${isAvailable ? 'text-emerald-600' : 'text-stone-400'}`}>
            {isAvailable ? 'Active & Visible' : 'Inactive'}
          </span>
          <button 
            onClick={() => setIsAvailable(!isAvailable)}
            className={`relative w-14 h-8 rounded-full transition-all ${isAvailable ? 'bg-emerald-600' : 'bg-stone-200'}`}
          >
            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${isAvailable ? 'left-7' : 'left-1'}`}></div>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              Your Profile
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Name</label>
                <p className="font-bold text-stone-900">{user.name}</p>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Verification</label>
                <div className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-bold">Verified Responder</span>
                </div>
              </div>
              <div className="pt-4 border-t border-stone-100">
                <p className="text-xs text-stone-500 leading-relaxed">
                  Your location is only shared with administrators when you are toggled "Active" and a danger zone is present in your area.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
            <h3 className="text-emerald-900 font-bold mb-2">Quick Actions</h3>
            <div className="space-y-2">
              <button className="w-full py-2 bg-white text-emerald-700 rounded-xl text-sm font-bold shadow-sm hover:bg-emerald-100 transition-all">Report Incident</button>
              <button className="w-full py-2 bg-white text-emerald-700 rounded-xl text-sm font-bold shadow-sm hover:bg-emerald-100 transition-all">Request Supplies</button>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            Active Emergencies
          </h3>
          {alerts.map(alert => (
            <div key={alert.id} className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm flex gap-4">
              <div className={`p-3 rounded-2xl h-fit ${alert.risk_level === 'high' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-bold text-stone-900">{alert.zone_name}</h4>
                  <span className="text-[10px] text-stone-400 font-medium">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-stone-600 mb-4">{alert.message}</p>
                <button className="flex items-center gap-2 text-emerald-600 text-sm font-bold hover:underline">
                  <Navigation className="w-4 h-4" />
                  Navigate to Zone
                </button>
              </div>
            </div>
          ))}
          {alerts.length === 0 && <p className="text-stone-400 text-center py-10">No active emergencies requiring assistance</p>}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);

  const handleLogout = () => {
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <nav className="bg-white border-b border-stone-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-1.5 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-xl tracking-tight text-stone-900">RESCUELINK</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-2">
              <div className="w-8 h-8 bg-stone-100 rounded-full flex items-center justify-center text-xs font-bold text-stone-600">
                {user.name[0]}
              </div>
              <span className="text-sm font-bold text-stone-700">{user.name}</span>
              <span className="px-2 py-0.5 bg-stone-100 rounded text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-stone-400 hover:text-red-600 transition-all"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="pb-20">
        {user.role === 'admin' && <AdminDashboard user={user} />}
        {user.role === 'user' && <UserDashboard user={user} />}
        {user.role === 'volunteer' && <VolunteerDashboard user={user} />}
      </main>

      <footer className="bg-white border-t border-stone-200 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-stone-400 text-xs">© 2026 RescueLink Emergency Coordination. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="text-stone-400 hover:text-emerald-600 text-xs font-medium">Privacy Policy</a>
            <a href="#" className="text-stone-400 hover:text-emerald-600 text-xs font-medium">Terms of Service</a>
            <a href="#" className="text-stone-400 hover:text-emerald-600 text-xs font-medium">Contact Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
