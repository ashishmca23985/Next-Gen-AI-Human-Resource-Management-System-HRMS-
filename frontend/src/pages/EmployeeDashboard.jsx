import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebase';
import axios from 'axios';
import { 
  User, 
  Calendar, 
  Trophy, 
  Clock,
  ChevronRight,
  LogOut,
  CheckCircle,
  Save
} from 'lucide-react';
import toast from 'react-hot-toast';

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [marking, setMarking] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [payrolls, setPayrolls] = useState([]);
  const [loadingPayrolls, setLoadingPayrolls] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', location: '', about: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchPayrolls();
  }, [user]);

  const fetchProfile = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.get('http://localhost:5000/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(res.data);
      setProfileForm({
        name: res.data?.profileId?.name || '',
        phone: res.data?.profileId?.phone || '',
        location: res.data?.profileId?.location || '',
        about: res.data?.profileId?.about || ''
      });
    } catch (error) {
      console.error("Failed to fetch profile", error);
    }
  };

  const fetchPayrolls = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      setLoadingPayrolls(true);
      const res = await axios.get('http://localhost:5000/api/payroll/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPayrolls(res.data);
    } catch (error) {
      console.error('Failed to fetch payroll history', error);
    } finally {
      setLoadingPayrolls(false);
    }
  };

  const downloadPayslip = async (payrollId, month) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const response = await axios.get(`http://localhost:5000/api/payroll/${payrollId}/payslip`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `payslip-${month}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download payslip');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.put('http://localhost:5000/api/employees/me/profile', profileForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Profile updated');
      fetchProfile();
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleMarkAttendance = async () => {
    if (!profile?.profileId?._id) return toast.error("Profile not linked");
    
    setMarking(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.post(`http://localhost:5000/api/employees/${profile.profileId._id}/attendance`, 
        { status: 'Present' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Attendance marked for today!");
      fetchProfile();
    } catch (error) {
      toast.error("Failed to mark attendance");
    } finally {
      setMarking(false);
    }
  };

  const attendanceRecords = profile?.profileId?.attendance || [];
  const currentDate = new Date();
  const monthlyAttendanceRecords = attendanceRecords.filter((record) => {
    const recordDate = new Date(record.date);
    return (
      recordDate.getMonth() === currentDate.getMonth() &&
      recordDate.getFullYear() === currentDate.getFullYear()
    );
  });
  const presentDays = monthlyAttendanceRecords.filter((a) => a.status === 'Present').length;
  const attendancePercentage = monthlyAttendanceRecords.length === 0 ? 0 : Math.round((presentDays / monthlyAttendanceRecords.length) * 100);

  const recentActivity = attendanceRecords
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5)
    .map(record => ({
      title: `Attendance: ${record.status}`,
      date: new Date(record.date).toLocaleString(),
      type: "Attendance",
      status: record.status
    }));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-primary-900 text-white pb-32 pt-8 px-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-800 rounded-full flex items-center justify-center border-2 border-primary-700">
              <User size={32} className="text-primary-100" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Welcome, {profile?.profileId?.name || "Employee"}</h1>
              <p className="text-primary-300">{profile?.profileId?.department || "Department"} • {profile?.profileId?.role || "Role"}</p>
            </div>
          </div>
          <button onClick={logout} className="p-2 hover:bg-primary-800 rounded-lg transition-colors">
            <LogOut size={24} />
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto -mt-24 px-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Action Card */}
          <div className="card h-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Clock className="text-primary-600" /> Attendance
            </h3>
            <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center">
              {profile?.profileId?.department === 'Unassigned' && (
                <p className="text-xs text-amber-600 mb-3">
                  Your profile is auto-created. Ask Admin/HR to update your department and role details.
                </p>
              )}
              <p className="text-sm text-slate-500 mb-4">Mark your attendance for today, {new Date().toLocaleDateString()}</p>
              <button 
                onClick={handleMarkAttendance}
                disabled={marking}
                className="w-full btn-primary"
              >
                {marking ? "Marking..." : "Punch In Now"}
              </button>
            </div>
            <div className="mt-6 space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Monthly Attendance</span>
                <span className="font-bold text-slate-900">{attendancePercentage}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-green-500 h-full transition-all duration-500" style={{ width: `${attendancePercentage}%` }}></div>
              </div>
            </div>
          </div>

          {/* Performance Card */}
          <div className="lg:col-span-2 space-y-8">
            <div className="card">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <Trophy className="text-yellow-500" /> Performance Overview
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile?.profileId?.performance?.length > 0 ? (
                  profile.profileId.performance.map((p, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-semibold text-slate-700">{p.metric}</span>
                        <span className="text-primary-600 font-bold">{p.score}%</span>
                      </div>
                      <p className="text-xs text-slate-500">{p.feedback}</p>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-8 text-slate-400">
                    No performance data available yet.
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <User className="text-sky-600" /> Payroll History
              </h3>
              {loadingPayrolls ? (
                <div className="text-slate-500 py-10 text-center">Loading payroll records...</div>
              ) : payrolls.length === 0 ? (
                <div className="text-slate-400 py-10 text-center">No payroll slips available yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm text-slate-700">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Month</th>
                        <th className="px-4 py-3">Net Pay</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payrolls.map((pay) => (
                        <tr key={pay._id} className="border-t border-slate-200">
                          <td className="px-4 py-3">{pay.month}</td>
                          <td className="px-4 py-3">₹{Number(pay.netSalary).toFixed(2)}</td>
                          <td className="px-4 py-3">{pay.status}</td>
                          <td className="px-4 py-3">
                            <button
                              className="text-primary-600 hover:underline"
                              onClick={() => downloadPayslip(pay._id, pay.month)}
                            >
                              Download
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Upcoming Schedule */}
            <div className="card">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <Calendar className="text-purple-600" /> Recent Activity
              </h3>
              <div className="space-y-4">
                {recentActivity.length > 0 ? (
                  recentActivity.map((item, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setSelectedActivity(item)}
                      className="w-full flex items-center justify-between p-4 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer group text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 group-hover:text-primary-600 group-hover:border-primary-200 transition-colors">
                          <CheckCircle size={20} />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900">{item.title}</h4>
                          <p className="text-xs text-slate-500">{item.date}</p>
                        </div>
                      </div>
                      <ChevronRight size={20} className="text-slate-300" />
                    </button>
                  ))
                ) : (
                  <div className="text-center py-4 text-slate-400 text-sm">
                    No recent activity found.
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <User className="text-sky-600" /> Profile Management
              </h3>
              <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleProfileSave}>
                <input
                  className="input"
                  placeholder="Full Name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
                <input
                  className="input"
                  placeholder="Phone"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                />
                <input
                  className="input"
                  placeholder="Location"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                />
                <div></div>
                <textarea
                  className="input md:col-span-2 h-24 resize-none"
                  placeholder="About"
                  value={profileForm.about}
                  onChange={(e) => setProfileForm({ ...profileForm, about: e.target.value })}
                />
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={savingProfile} className="btn-primary flex items-center gap-2">
                    <Save size={16} />
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      {selectedActivity && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <h4 className="text-lg font-bold text-slate-900 mb-4">Activity Details</h4>
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold text-slate-700">Type:</span> {selectedActivity.type}</p>
              <p><span className="font-semibold text-slate-700">Status:</span> {selectedActivity.status}</p>
              <p><span className="font-semibold text-slate-700">Date:</span> {selectedActivity.date}</p>
            </div>
            <div className="mt-6 flex justify-end">
              <button className="btn-primary" onClick={() => setSelectedActivity(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;
