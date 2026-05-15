import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebase';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FileText, 
  Upload, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  BrainCircuit,
  Search,
  Filter,
  LogOut
} from 'lucide-react';

const RecruiterDashboard = () => {
  const { user, logout } = useAuth();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterRecommendation, setFilterRecommendation] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleApplications, setVisibleApplications] = useState([]);
  const [jobForm, setJobForm] = useState({ title: '', department: '', location: '', description: '' });
  const [showJobForm, setShowJobForm] = useState(false);

  const [voiceFile, setVoiceFile] = useState(null);
  const [voiceCandidateName, setVoiceCandidateName] = useState('');
  const [voiceCandidateEmail, setVoiceCandidateEmail] = useState('');
  const [voiceJobTitle, setVoiceJobTitle] = useState('');
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const [voiceResult, setVoiceResult] = useState(null);
  const [voiceScreenings, setVoiceScreenings] = useState([]);

  useEffect(() => {
    fetchApplications();
    fetchJobs();
    fetchVoiceScreenings();
  }, [user]);

  useEffect(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const filtered = applications.filter((app) => {
      const candidateNameValue = app.candidateId?.name?.toLowerCase() || '';
      const appJobTitle = app.jobTitle?.toLowerCase() || '';
      const recommendation = app.aiResult?.recommendation || '';
      const recommendationMatches = filterRecommendation === 'All' || recommendation === filterRecommendation;
      const searchMatches =
        !normalizedSearch ||
        candidateNameValue.includes(normalizedSearch) ||
        appJobTitle.includes(normalizedSearch) ||
        recommendation.toLowerCase().includes(normalizedSearch);

      return recommendationMatches && searchMatches;
    });
    setVisibleApplications(filtered);
  }, [applications, searchTerm, filterRecommendation]);

  const fetchApplications = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.get('http://localhost:5000/api/ai/applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setApplications(res.data);
    } catch (error) {
      console.error("Failed to fetch applications", error);
    }
  };

  const fetchJobs = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.get('http://localhost:5000/api/jobs', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJobs(res.data);
    } catch (error) {
      console.error('Failed to fetch jobs', error);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleVoiceFileChange = (e) => {
    setVoiceFile(e.target.files[0]);
  };

  const fetchVoiceScreenings = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.get('http://localhost:5000/api/ai/voice-screenings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVoiceScreenings(res.data);
    } catch (error) {
      console.error('Failed to fetch voice screenings', error);
    }
  };

  const handleVoiceScreening = async (e) => {
    e.preventDefault();
    if (!voiceFile || !voiceCandidateName || !voiceCandidateEmail || !voiceJobTitle) {
      return toast.error('Please provide audio, candidate name, email, and job title');
    }

    setVoiceProcessing(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const formData = new FormData();
      formData.append('audio', voiceFile);
      formData.append('candidateName', voiceCandidateName);
      formData.append('candidateEmail', voiceCandidateEmail);
      formData.append('jobTitle', voiceJobTitle);

      const res = await axios.post('http://localhost:5000/api/ai/voice-screening', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });

      setVoiceResult(res.data.analysis);
      toast.success('Voice screening completed successfully');
      setVoiceFile(null);
      setVoiceCandidateName('');
      setVoiceCandidateEmail('');
      setVoiceJobTitle('');
      fetchVoiceScreenings();
    } catch (error) {
      console.error('Voice screening failed', error);
      toast.error(error.response?.data?.message || 'Voice screening failed');
    } finally {
      setVoiceProcessing(false);
    }
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!file || !jobDescription || !candidateName || !candidateEmail || !jobTitle) {
      return toast.error("Please provide candidate details, job title, JD, and resume");
    }

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', jobDescription);
    formData.append('name', candidateName);
    formData.append('email', candidateEmail);
    formData.append('jobTitle', jobTitle);

    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await axios.post('http://localhost:5000/api/ai/evaluate', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}` 
        }
      });
      setResult(res.data.aiResult);
      toast.success("AI Evaluation Complete!");
      setFile(null);
      setCandidateName('');
      setCandidateEmail('');
      setJobTitle('');
      setJobDescription('');
      fetchApplications();
    } catch (error) {
      toast.error("Evaluation failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setSearchTerm(searchInput);
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      await axios.post('http://localhost:5000/api/jobs', jobForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Job posted successfully');
      setJobForm({ title: '', department: '', location: '', description: '' });
      setShowJobForm(false);
      fetchJobs();
    } catch (error) {
      toast.error('Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  const selectJobForEvaluation = (job) => {
    setJobTitle(job.title);
    setJobDescription(job.description);
    toast.success('Job details loaded into evaluator');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Recruiter Portal</h1>
            <p className="text-slate-500">AI-Powered Resume Evaluation System</p>
          </div>
          <div className="flex gap-4 items-center">
            <button
              className="btn-secondary flex items-center gap-2"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              <Filter size={18} /> Filters
            </button>
            <div className="flex items-center gap-2">
              <input
                className="input h-10 w-52"
                placeholder="Search candidate/job"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
              />
              <button className="btn-primary flex items-center gap-2" onClick={handleSearch}>
                <Search size={18} /> Search
              </button>
            </div>
            <button onClick={logout} className="text-slate-400 hover:text-red-500 transition-colors ml-4" title="Logout">
              <LogOut size={24} />
            </button>
          </div>
        </header>

        {showFilters && (
          <div className="card p-4 flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700">Recommendation</label>
            <select
              className="input h-10 w-56"
              value={filterRecommendation}
              onChange={(e) => setFilterRecommendation(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Highly Recommended">Highly Recommended</option>
              <option value="Shortlist">Shortlist</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        )}

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Job Postings</h2>
            <button className="btn-secondary" onClick={() => setShowJobForm((prev) => !prev)}>
              {showJobForm ? 'Close' : 'Create Job'}
            </button>
          </div>

          {showJobForm && (
            <form onSubmit={handleCreateJob} className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <input className="input" placeholder="Job Title" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} required />
              <input className="input" placeholder="Department" value={jobForm.department} onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })} required />
              <input className="input" placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} required />
              <div></div>
              <textarea className="input md:col-span-2 h-24 resize-none" placeholder="Job Description" value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} required />
              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Posting...' : 'Post Job'}</button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {jobs.length === 0 ? (
              <p className="text-sm text-slate-400">No jobs posted yet.</p>
            ) : (
              jobs.slice(0, 5).map((job) => (
                <div key={job._id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-xs text-slate-500">{job.department} • {job.location}</p>
                  </div>
                  <button className="text-primary-600 text-sm font-semibold hover:underline" onClick={() => selectJobForEvaluation(job)}>
                    Use in Evaluation
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* AI Evaluator Section */}
          <div className="lg:col-span-1 space-y-6">
            <div className="card">
              <div className="flex items-center gap-2 mb-6">
                <BrainCircuit className="text-primary-600" />
                <h2 className="text-xl font-bold">New Evaluation</h2>
              </div>
              <form onSubmit={handleEvaluate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Candidate Name</label>
                  <input
                    className="input"
                    placeholder="Enter candidate name"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Candidate Email</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="candidate@email.com"
                    value={candidateEmail}
                    onChange={(e) => setCandidateEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
                  <input
                    className="input"
                    placeholder="e.g. Software Engineer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Job Description</label>
                  <textarea 
                    className="input h-32 resize-none" 
                    placeholder="Paste the job requirements here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Upload Resume (PDF)</label>
                  <div className="relative group">
                    <input 
                      type="file" 
                      accept=".pdf" 
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center group-hover:border-primary-500 transition-all">
                      <Upload className="mx-auto text-slate-400 mb-2 group-hover:text-primary-500" />
                      <p className="text-sm text-slate-600">
                        {file ? file.name : "Click to upload or drag & drop"}
                      </p>
                    </div>
                  </div>
                </div>
                <button 
                  type="submit" 
                  className="w-full btn-primary h-12 flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  {loading ? "AI is thinking..." : <><BrainCircuit size={20} /> Evaluate with AI</>}
                </button>
              </form>
            </div>

            {/* AI Result Summary (Quick View) */}
            {result && (
              <div className="card bg-primary-900 text-white animate-in slide-in-from-left duration-500">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="text-primary-400" /> AI Score: {result.matchScore}%
                </h3>
                <p className="text-primary-100 text-sm mb-4 leading-relaxed">
                  {result.experienceEvaluation}
                </p>
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-primary-300">Recommendation</div>
                  <div className={`text-lg font-bold ${result.recommendation === 'Rejected' ? 'text-red-400' : 'text-green-400'}`}>
                    {result.recommendation}
                  </div>
                </div>
              </div>
            )}

            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <Search className="text-primary-600" />
                <h3 className="text-xl font-bold">Voice Screening</h3>
              </div>
              <form onSubmit={handleVoiceScreening} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Candidate Name</label>
                  <input
                    className="input"
                    value={voiceCandidateName}
                    onChange={(e) => setVoiceCandidateName(e.target.value)}
                    placeholder="Candidate name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Candidate Email</label>
                  <input
                    type="email"
                    className="input"
                    value={voiceCandidateEmail}
                    onChange={(e) => setVoiceCandidateEmail(e.target.value)}
                    placeholder="candidate@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Interview Role</label>
                  <input
                    className="input"
                    value={voiceJobTitle}
                    onChange={(e) => setVoiceJobTitle(e.target.value)}
                    placeholder="e.g. Backend Engineer"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Upload Audio (WAV/MP3)</label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleVoiceFileChange}
                    className="input"
                  />
                </div>
                <button type="submit" className="w-full btn-primary h-12 flex items-center justify-center gap-2" disabled={voiceProcessing}>
                  {voiceProcessing ? 'Processing audio...' : 'Generate Voice Insights'}
                </button>
              </form>

              {voiceResult && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-lg font-semibold mb-3">Latest Voice Screening Summary</h4>
                  <p className="text-sm text-slate-600 mb-2"><span className="font-semibold">Recommendation:</span> {voiceResult.recommendation}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-white p-4 border border-slate-200">
                      <p className="text-sm text-slate-500">Communication Quality</p>
                      <p className="text-2xl font-bold text-slate-900">{voiceResult.communicationQuality}%</p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-slate-200">
                      <p className="text-sm text-slate-500">Confidence</p>
                      <p className="text-2xl font-bold text-slate-900">{voiceResult.confidence}%</p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-slate-200">
                      <p className="text-sm text-slate-500">Technical Match</p>
                      <p className="text-2xl font-bold text-slate-900">{voiceResult.technicalMatch}%</p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-slate-200">
                      <p className="text-sm text-slate-500">Sentiment</p>
                      <p className="text-2xl font-bold text-slate-900">{voiceResult.sentiment}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Candidate Pipeline */}
          <div className="lg:col-span-2 card">
            <h2 className="text-xl font-bold mb-6">Evaluation History</h2>
            <div className="space-y-4">
              {visibleApplications.length === 0 && <p className="text-slate-400 text-center py-12">No matching applications found.</p>}
              {visibleApplications.map((app) => (
                <div key={app._id} className="p-4 border border-slate-100 rounded-xl hover:border-primary-200 transition-all bg-slate-50/50">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-slate-200 text-primary-600 shadow-sm">
                        <FileText size={24} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{app.candidateId?.name || "Unknown Applicant"}</h4>
                        <p className="text-sm text-slate-500">{app.jobTitle}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                            app.aiResult.matchScore > 70 ? 'bg-green-100 text-green-700' : 
                            app.aiResult.matchScore > 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                          }`}>
                            Score: {app.aiResult.matchScore}%
                          </span>
                          <span className="text-slate-300 text-xs">•</span>
                          <span className="text-xs text-slate-400">{new Date(app.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      className="text-primary-600 text-sm font-semibold hover:underline"
                      onClick={() => setSelectedApplication(app)}
                    >
                      View Details
                    </button>
                  </div>
                  
                  {/* Skill Badges */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {app.aiResult.skillMatches.matched.slice(0, 5).map(skill => (
                      <span key={skill} className="bg-white border border-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded-full uppercase font-bold">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card mt-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold">Voice Screening History</h2>
              <p className="text-sm text-slate-500">Recent audio evaluations by the recruiting team.</p>
            </div>
          </div>

          {voiceScreenings.length === 0 ? (
            <p className="text-slate-400 py-8 text-center">No voice screenings processed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Job</th>
                    <th className="px-4 py-3">Recommendation</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {voiceScreenings.map((screen) => (
                    <tr key={screen._id} className="border-b border-slate-200">
                      <td className="px-4 py-3 font-medium text-slate-900">{screen.candidateName}</td>
                      <td className="px-4 py-3">{screen.jobTitle || 'N/A'}</td>
                      <td className="px-4 py-3">{screen.analysis?.recommendation || 'Pending'}</td>
                      <td className="px-4 py-3">{screen.status}</td>
                      <td className="px-4 py-3">{new Date(screen.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedApplication && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Application Details</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold text-slate-700">Candidate:</span> {selectedApplication.candidateId?.name}</p>
              <p><span className="font-semibold text-slate-700">Email:</span> {selectedApplication.candidateId?.email}</p>
              <p><span className="font-semibold text-slate-700">Job Title:</span> {selectedApplication.jobTitle}</p>
              <p><span className="font-semibold text-slate-700">Score:</span> {selectedApplication.aiResult?.matchScore}%</p>
              <p><span className="font-semibold text-slate-700">Recommendation:</span> {selectedApplication.aiResult?.recommendation}</p>
              <p><span className="font-semibold text-slate-700">Experience Summary:</span> {selectedApplication.aiResult?.experienceEvaluation}</p>
              <p><span className="font-semibold text-slate-700">Reasoning:</span> {selectedApplication.aiResult?.reasoning}</p>
              <p><span className="font-semibold text-slate-700">Matched Skills:</span> {(selectedApplication.aiResult?.skillMatches?.matched || []).join(', ') || 'N/A'}</p>
              <p><span className="font-semibold text-slate-700">Missing Skills:</span> {(selectedApplication.aiResult?.skillMatches?.missing || []).join(', ') || 'N/A'}</p>
            </div>
            <div className="mt-6 flex justify-end">
              <button className="btn-primary" onClick={() => setSelectedApplication(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterDashboard;
