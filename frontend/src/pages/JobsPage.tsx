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
  AlertTriangle, 
  Activity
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
        <span className="font-mono text-xs font-semibold text-slate-800">
          {job.job_id.substring(0, 8)}...
        </span>
      ),
    },
    {
      header: 'Target Video',
      render: (job: JobResponse) => (
        <span className="font-mono text-xs text-slate-600">
          {job.video_id ? `${job.video_id.substring(0, 8)}...` : 'N/A'}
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
      header: 'Progress',
      render: (job: JobResponse) => {
        const progress = Math.min(100, Math.max(0, Math.round(job.progress_percentage || 0)));
        return (
          <div className="w-36">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>{job.job_status === 'COMPLETED' ? '100%' : `${progress}%`}</span>
              <span className="text-[10px] uppercase font-mono">{job.processing_stage}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  job.job_status === 'COMPLETED' ? 'bg-emerald-500' :
                  job.job_status === 'FAILED' ? 'bg-rose-500' :
                  job.job_status === 'WAITING_FOR_MODEL' ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ width: `${job.job_status === 'COMPLETED' ? 100 : progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      header: 'Submitted',
      render: (job: JobResponse) => (
        <span className="text-xs text-slate-500">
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
              <Button variant="ghost" size="sm">
                View Detections
              </Button>
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Top Banner: Model Weights Status */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 leading-relaxed">
          <p className="font-semibold text-amber-950 mb-1">
            YOLO26s Custom Weights Lifecycle State: WAITING_FOR_MODEL
          </p>
          <p>
            Full high-accuracy inference requires the custom-trained <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">yolo26s_pothole_best.pt</code> checkpoint from Phase 2 (currently training on the college workstation).
            In the interim, pipeline integration testing uses the deterministic Mock/Heuristic detection adapter. Jobs scheduled without an active model weight file will reflect the <span className="font-semibold">WAITING_FOR_MODEL</span> state.
          </p>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-slate-700" />
            Background Processing Jobs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor asynchronous video extraction, spatial tracking, and deduplication jobs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs text-slate-600">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={autoRefresh} 
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
              />
              <span>Live Polling (5s)</span>
            </label>
            <span className="text-slate-300">|</span>
            <span className="text-[11px] text-slate-400">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={() => { setLoading(true); fetchJobs(); }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Jobs Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-500 font-medium">Total Jobs</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{jobs.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-blue-600 font-medium">In Progress</div>
          <div className="text-xl font-bold text-blue-700 mt-1">
            {jobs.filter(j => j.job_status === 'PROCESSING' || j.job_status === 'QUEUED').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-emerald-600 font-medium">Completed</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {jobs.filter(j => j.job_status === 'COMPLETED').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-amber-600 font-medium">Waiting / Failed</div>
          <div className="text-xl font-bold text-amber-700 mt-1">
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
            icon={<Cpu className="w-8 h-8 text-slate-400" />}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">Job Telemetry Details</h3>
              </div>
              <button 
                onClick={() => setSelectedJob(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block mb-0.5">Job ID</span>
                  <span className="font-mono font-semibold text-slate-800 break-all">{selectedJob.job_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Status</span>
                  <StatusBadge status={selectedJob.job_status} />
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Video ID</span>
                  <span className="font-mono text-slate-700 break-all">{selectedJob.video_id || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Progress</span>
                  <span className="font-semibold text-slate-800">
                    {Math.round(selectedJob.progress_percentage || 0)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Created At</span>
                  <span className="text-slate-700">{new Date(selectedJob.created_at).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Duration</span>
                  <span className="text-slate-700">
                    {selectedJob.duration_sec ? `${selectedJob.duration_sec.toFixed(1)}s` : 'In progress'}
                  </span>
                </div>
              </div>

              {selectedJob.safe_error_message && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 font-mono text-[11px]">
                  <strong>Error Trace:</strong> {selectedJob.safe_error_message}
                </div>
              )}

              {selectedJob.job_status === 'WAITING_FOR_MODEL' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                  <p className="font-medium mb-1">Model Dependency Unmet</p>
                  <p>
                    This job is waiting for the custom trained YOLO26s weights from Phase 2. To test pipeline flow immediately, rerun the job selecting "Mock / Heuristic Model".
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedJob(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default JobsPage;
