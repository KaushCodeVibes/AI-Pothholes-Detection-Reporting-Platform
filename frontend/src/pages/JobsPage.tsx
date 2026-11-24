import React, { useState, useEffect, useCallback } from 'react';
import { jobsApi } from '@/api/jobs';
import type { JobResponse } from '@/api/types';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { Table, type Column } from '@/components/common/Table';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { 
  Cpu, 
  RefreshCw, 
  Activity,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const JobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval] = useState(5000);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [selectedJob, setSelectedJob] = useState<JobResponse | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const data = await jobsApi.list();
      setJobs(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchJobs, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, fetchJobs]);

  const columns: Column<JobResponse>[] = [
    {
      header: 'Job ID',
      render: (job: JobResponse) => (
        <span className="font-mono text-xs font-semibold text-purple-200">
          {job.job_id.substring(0, 8)}...
        </span>
      ),
    },
    {
      header: 'Target Video',
      render: (job: JobResponse) => (
        <span className="font-mono text-xs text-slate-300">
          {job.video_id ? `${job.video_id.substring(0, 16)}` : 'N/A'}
        </span>
      ),
    },
    {
      header: 'Status',
      render: (job: JobResponse) => (
        <StatusBadge status={job.job_status} />
      ),
    },
    {
      header: 'Pipeline Progress',
      render: (job: JobResponse) => {
        const progress = Math.min(100, Math.max(0, Math.round(job.progress_percentage || 0)));
        return (
          <div className="w-40">
            <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-mono">
              <span className="text-purple-300 font-semibold">{job.job_status === 'COMPLETED' ? '100%' : `${progress}%`}</span>
              <span className="text-[10px] uppercase text-purple-400/80">{job.processing_stage}</span>
            </div>
            <div className="w-full bg-[#18162b] rounded-full h-2 overflow-hidden border border-purple-500/20">
              <div 
                className={`h-full transition-all duration-300 ${
                  job.job_status === 'COMPLETED' ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                  job.job_status === 'FAILED' ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]' :
                  job.job_status === 'WAITING_FOR_MODEL' ? 'bg-amber-500' : 'bg-gradient-to-r from-purple-600 to-indigo-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]'
                }`}
                style={{ width: `${job.job_status === 'COMPLETED' ? 100 : progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      header: 'Submitted At',
      render: (job: JobResponse) => (
        <span className="text-xs text-slate-400 font-mono">
          {new Date(job.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (job: JobResponse) => (
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setSelectedJob(job)}
          >
            Details
          </Button>
          {job.job_status === 'COMPLETED' && (
            <Link to={`/observations?video_id=${job.video_id}`}>
              <Button variant="ghost" size="sm" className="text-purple-300 hover:text-white">
                Detections
              </Button>
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner: YOLO26s Active Model Status */}
      <div className="glass-panel rounded-2xl p-4.5 flex items-start gap-3.5 border border-purple-500/30 bg-gradient-to-r from-purple-950/30 via-[#0e0d1c] to-indigo-950/30 shadow-xl">
        <div className="p-2.5 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300 shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.25)]">
          <Sparkles className="w-5 h-5 text-purple-300 animate-pulse" />
        </div>
        <div className="text-xs text-slate-300 leading-relaxed">
          <p className="font-bold text-white text-sm mb-1 flex items-center gap-2">
            <span>Inference Pipeline Engine: Baseline YOLO26s Active</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
              Weights Verified
            </span>
          </p>
          <p className="text-slate-400">
            Phase 2 custom-trained checkpoint <code className="bg-purple-950/60 px-1.5 py-0.5 rounded font-mono text-[11px] text-purple-200 border border-purple-500/30">weights/best.pt</code> is active in the inference pipeline. Runs execute with confidence threshold <strong className="text-purple-200">0.70</strong> and NMS IoU <strong className="text-purple-200">0.60</strong>.
          </p>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 tracking-tight">
            <Cpu className="w-5 h-5 text-purple-400" />
            Background Processing Worker Queue
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Monitor asynchronous video extraction, spatial tracking, and deduplication jobs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-[#121021] border border-purple-500/20 px-3.5 py-1.5 rounded-xl text-xs text-slate-300 shadow-sm">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={autoRefresh} 
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-purple-500/30 bg-[#1c1930] text-purple-600 focus:ring-purple-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span className="text-purple-200 font-medium">Live Polling (5s)</span>
            </label>
            <span className="text-purple-500/30">|</span>
            <span className="text-[11px] text-slate-400 font-mono">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />}
            onClick={() => { setLoading(true); fetchJobs(); }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Jobs Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-purple-300/70 font-semibold uppercase tracking-wider">Total Jobs</div>
          <div className="text-2xl font-bold text-white font-mono mt-1">{jobs.length}</div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-sky-400 font-semibold uppercase tracking-wider">In Progress</div>
          <div className="text-2xl font-bold text-sky-300 font-mono mt-1">
            {jobs.filter(j => j.job_status === 'PROCESSING' || j.job_status === 'QUEUED').length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-emerald-400 font-semibold uppercase tracking-wider">Completed</div>
          <div className="text-2xl font-bold text-emerald-300 font-mono mt-1">
            {jobs.filter(j => j.job_status === 'COMPLETED').length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-amber-400 font-semibold uppercase tracking-wider">Waiting / Failed</div>
          <div className="text-2xl font-bold text-amber-300 font-mono mt-1">
            {jobs.filter(j => j.job_status === 'WAITING_FOR_MODEL' || j.job_status === 'FAILED').length}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <Card>
        {loading && jobs.length === 0 ? (
          <LoadingState message="Loading background jobs..." />
        ) : jobs.length === 0 ? (
          <EmptyState 
            icon={<Cpu className="w-8 h-8 text-purple-400" />}
            title="No background jobs found"
            description="Process a video from Video Management to submit extraction and detection tasks."
          />
        ) : (
          <Table 
            columns={columns}
            data={jobs}
            keyExtractor={(j) => j.job_id}
            limit={10}
            total={jobs.length}
          />
        )}
      </Card>

      {/* Job Details Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f0e1c] rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.25)] max-w-lg w-full overflow-hidden border border-purple-500/30 text-slate-100">
            <div className="px-6 py-4.5 border-b border-purple-500/15 bg-purple-950/25 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-purple-400 animate-pulse" />
                <h3 className="text-sm font-bold text-white tracking-tight">Job Telemetry Details</h3>
              </div>
              <button 
                onClick={() => setSelectedJob(null)}
                className="text-purple-300/60 hover:text-white text-xl leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3.5 bg-[#141224] p-3.5 rounded-xl border border-purple-500/20">
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Job ID</span>
                  <span className="font-mono font-semibold text-purple-200 break-all">{selectedJob.job_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Target Video ID</span>
                  <span className="font-mono font-semibold text-white break-all">{selectedJob.video_id}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 bg-[#141224] p-3.5 rounded-xl border border-purple-500/20">
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Current Status</span>
                  <StatusBadge status={selectedJob.job_status} />
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Processing Stage</span>
                  <span className="font-mono font-semibold text-purple-300 uppercase">{selectedJob.processing_stage}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300 font-mono">
                  <span>Progress Completion</span>
                  <span className="text-purple-300 font-bold">{Math.round(selectedJob.progress_percentage || 0)}%</span>
                </div>
                <div className="w-full bg-[#18162b] rounded-full h-2.5 overflow-hidden border border-purple-500/20">
                  <div 
                    className="bg-gradient-to-r from-purple-600 to-indigo-500 h-2.5 transition-all duration-300 shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                    style={{ width: `${Math.round(selectedJob.progress_percentage || 0)}%` }}
                  />
                </div>
              </div>

              {selectedJob.safe_error_message && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs">
                  <p className="font-semibold mb-1">Execution Failure Error:</p>
                  <p className="font-mono break-all text-[11px]">{selectedJob.safe_error_message}</p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-purple-950/20 border-t border-purple-500/15 flex items-center justify-end gap-3">
              <Button variant="outline" size="sm" onClick={() => setSelectedJob(null)}>
                Close
              </Button>
              {selectedJob.job_status === 'COMPLETED' && (
                <Link to={`/observations?video_id=${selectedJob.video_id}`}>
                  <Button variant="primary" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                    View Detections
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobsPage;
