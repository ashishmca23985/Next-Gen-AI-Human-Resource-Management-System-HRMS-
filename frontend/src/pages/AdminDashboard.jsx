import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebase';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Users, 
  UserCheck, 
  BarChart3, 
  PieChart as PieChartIcon, 
  LogOut,
  Plus,
  X
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell 
} from 'recharts';

const AdminDashboard = () => {
  const { logout, user } = useAuth();
  const [stats, setStats] = useState({ totalEmployees: 0, departmentDistribution: [] });
  const [employees, setEmployees] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', department: '', role: '' });
  const [loading, setLoading] = useState(false);
  const [isPerformanceModalOpen, setIsPerformanceModalOpen] = useState(false);
  const [performanceTargetId, setPerformanceTargetId] = useState('');
  const [performanceInput, setPerformanceInput] = useState({ metric: '', score: '', feedback: '' });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [payrolls, setPayrolls] = useState([]);
  const [payrollForm, setPayrollForm] = useState({ employeeId: '', month: '', baseSalary: '', hra: '0', bonus: '0', taxDeduction: '0', otherDeductions: '0', notes: '' });
  const [payrollLoading, setPayrollLoading] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState('');
  const [editEmployee, setEditEmployee] = useState({ name: '', email: '', department: '', role: '', phone: '', location: '', about: '' });

  const fetchData = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const [statsRes, empRes] = await Promise.all([
        axios.get('http://localhost:5000/api/employees/stats', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:5000/api/employees', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setStats(statsRes.data);
      setEmployees(empRes.data);
    } catch (error) {
      console.error("Error fetching admin data", error);
    }
  };

  const fetchPayrolls = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.get('http://localhost:5000/api/payroll', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPayrolls(res.data);
    } catch (error) {
      console.error('Failed to fetch payroll records', error);
    }
  };

  useEffect(() => {
    fetchData();
    fetchPayrolls();
  }, [user]);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      const token = await currentUser.getIdToken();
      await axios.post('http://localhost:5000/api/employees', newEmployee, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsModalOpen(false);
      setNewEmployee({ name: '', email: '', department: '', role: '' });
      fetchData(); // Refresh data after adding
      toast.success('Employee added successfully');
    } catch (error) {
      console.error("Error adding employee", error);
      toast.error(error.response?.data?.message || "Error adding employee");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayroll = async (e) => {
    e.preventDefault();
    setPayrollLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.post('http://localhost:5000/api/payroll', payrollForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Payroll record created');
      setPayrollForm({ employeeId: '', month: '', baseSalary: '', hra: '0', bonus: '0', taxDeduction: '0', otherDeductions: '0', notes: '' });
      fetchPayrolls();
    } catch (error) {
      console.error('Error creating payroll', error);
      toast.error(error.response?.data?.message || 'Failed to create payroll');
    } finally {
      setPayrollLoading(false);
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

  const openPerformanceModal = (employeeId) => {
    setPerformanceTargetId(employeeId);
    setPerformanceInput({ metric: '', score: '', feedback: '' });
    setIsPerformanceModalOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployeeId(employee._id);
    setEditEmployee({
      name: employee.name || '',
      email: employee.email || '',
      department: employee.department || '',
      role: employee.role || '',
      phone: employee.phone || '',
      location: employee.location || '',
      about: employee.about || ''
    });
    setIsEditModalOpen(true);
  };

  const handleEditEmployee = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.put(
        `http://localhost:5000/api/employees/${editingEmployeeId}`,
        editEmployee,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Employee updated successfully');
      setIsEditModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to update employee');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    if (!window.confirm('Delete this employee record?')) return;
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.delete(`http://localhost:5000/api/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Employee deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete employee');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPerformance = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      await axios.post(
        `http://localhost:5000/api/employees/${performanceTargetId}/performance`,
        {
          metric: performanceInput.metric,
          score: Number(performanceInput.score),
          feedback: performanceInput.feedback
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Performance entry added');
      setIsPerformanceModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to add performance');
    } finally {
      setLoading(false);
    }
  };

  const activeRolesCount = new Set(employees.map(e => e.role)).size;

  const COLORS = ['#0ea5e9', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e'];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar / Header */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <BarChart3 className="text-primary-600" />
          <span className="text-xl font-bold">Admin Panel</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-600">{user.email}</span>
          <button onClick={logout} className="text-slate-400 hover:text-red-500 transition-colors">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Total Employees</p>
              <h3 className="text-2xl font-bold">{stats.totalEmployees}</h3>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-green-100 text-green-600 rounded-xl">
              <UserCheck size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Active Roles</p>
              <h3 className="text-2xl font-bold">{activeRolesCount} Roles</h3>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-purple-100 text-purple-600 rounded-xl">
              <BarChart3 size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Departments</p>
              <h3 className="text-2xl font-bold">{stats.departmentDistribution.length}</h3>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-6">Department Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.departmentDistribution}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="_id" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <h3 className="text-lg font-semibold mb-6">Roles Distribution</h3>
            <div className="h-64">
              {employees.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={Array.from(new Set(employees.map(e => e.role))).map(role => ({
                        name: role,
                        value: employees.filter(e => e.role === role).length
                      }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {COLORS.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  No role data available
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Payroll Management */}
        <div className="grid gap-6">
          <div className="card">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-semibold">Payroll Management</h3>
                <p className="text-sm text-slate-500">Create payroll records and download employee payslips.</p>
              </div>
            </div>

            <form onSubmit={handleCreatePayroll} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <select
                className="input"
                value={payrollForm.employeeId}
                onChange={(e) => setPayrollForm({ ...payrollForm, employeeId: e.target.value })}
                required
              >
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>{emp.name} — {emp.role}</option>
                ))}
              </select>
              <input
                type="month"
                className="input"
                value={payrollForm.month}
                onChange={(e) => setPayrollForm({ ...payrollForm, month: e.target.value })}
                required
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Base Salary"
                value={payrollForm.baseSalary}
                onChange={(e) => setPayrollForm({ ...payrollForm, baseSalary: e.target.value })}
                required
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="HRA"
                value={payrollForm.hra}
                onChange={(e) => setPayrollForm({ ...payrollForm, hra: e.target.value })}
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Bonus"
                value={payrollForm.bonus}
                onChange={(e) => setPayrollForm({ ...payrollForm, bonus: e.target.value })}
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Tax Deduction"
                value={payrollForm.taxDeduction}
                onChange={(e) => setPayrollForm({ ...payrollForm, taxDeduction: e.target.value })}
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Other Deductions"
                value={payrollForm.otherDeductions}
                onChange={(e) => setPayrollForm({ ...payrollForm, otherDeductions: e.target.value })}
              />
              <textarea
                className="input md:col-span-2"
                placeholder="Notes (optional)"
                value={payrollForm.notes}
                onChange={(e) => setPayrollForm({ ...payrollForm, notes: e.target.value })}
              />
              <button type="submit" className="btn-primary h-12 md:col-span-2" disabled={payrollLoading}>
                {payrollLoading ? 'Saving payroll...' : 'Create Payroll Record'}
              </button>
            </form>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Net Pay</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payrolls.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No payroll records available yet.</td>
                    </tr>
                  )}
                  {payrolls.map((pay) => (
                    <tr key={pay._id} className="border-t border-slate-200">
                      <td className="px-4 py-3 font-medium text-slate-900">{pay.employeeId?.name}</td>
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
          </div>
        </div>

        {/* Employee Table */}
        <div className="card overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold">Recent Employees</h3>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="btn-primary text-sm flex items-center gap-1"
            >
              <Plus size={16} /> Add Employee
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-4 font-semibold">Name</th>
                  <th className="px-6 py-4 font-semibold">Department</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium">{emp.name}</td>
                    <td className="px-6 py-4 text-slate-600">{emp.department}</td>
                    <td className="px-6 py-4 text-slate-600">{emp.role}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">Active</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openPerformanceModal(emp._id)}
                          className="text-primary-600 text-sm font-semibold hover:underline"
                        >
                          Add Performance
                        </button>
                        <button
                          onClick={() => openEditModal(emp)}
                          className="text-slate-600 text-sm font-semibold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(emp._id)}
                          className="text-red-600 text-sm font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Add Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Add New Employee</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input 
                  type="text" 
                  required 
                  className="input w-full" 
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input 
                  type="email" 
                  required 
                  className="input w-full" 
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                <input 
                  type="text" 
                  required 
                  className="input w-full" 
                  value={newEmployee.department}
                  onChange={(e) => setNewEmployee({...newEmployee, department: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <input 
                  type="text" 
                  required 
                  className="input w-full" 
                  value={newEmployee.role}
                  onChange={(e) => setNewEmployee({...newEmployee, role: e.target.value})}
                />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? 'Adding...' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPerformanceModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-6">Add Performance Entry</h3>
            <form onSubmit={handleAddPerformance} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Metric</label>
                <input
                  className="input w-full"
                  required
                  value={performanceInput.metric}
                  onChange={(e) => setPerformanceInput({ ...performanceInput, metric: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Score (0-100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="input w-full"
                  required
                  value={performanceInput.score}
                  onChange={(e) => setPerformanceInput({ ...performanceInput, score: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Feedback</label>
                <textarea
                  className="input w-full h-24 resize-none"
                  value={performanceInput.feedback}
                  onChange={(e) => setPerformanceInput({ ...performanceInput, feedback: e.target.value })}
                />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsPerformanceModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn-primary">
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-6">Edit Employee</h3>
            <form onSubmit={handleEditEmployee} className="space-y-4">
              <input className="input w-full" placeholder="Name" value={editEmployee.name} onChange={(e) => setEditEmployee({ ...editEmployee, name: e.target.value })} required />
              <input type="email" className="input w-full" placeholder="Email" value={editEmployee.email} onChange={(e) => setEditEmployee({ ...editEmployee, email: e.target.value })} required />
              <input className="input w-full" placeholder="Department" value={editEmployee.department} onChange={(e) => setEditEmployee({ ...editEmployee, department: e.target.value })} required />
              <input className="input w-full" placeholder="Role" value={editEmployee.role} onChange={(e) => setEditEmployee({ ...editEmployee, role: e.target.value })} required />
              <input className="input w-full" placeholder="Phone" value={editEmployee.phone} onChange={(e) => setEditEmployee({ ...editEmployee, phone: e.target.value })} />
              <input className="input w-full" placeholder="Location" value={editEmployee.location} onChange={(e) => setEditEmployee({ ...editEmployee, location: e.target.value })} />
              <textarea className="input w-full h-20 resize-none" placeholder="About" value={editEmployee.about} onChange={(e) => setEditEmployee({ ...editEmployee, about: e.target.value })} />
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
                <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
