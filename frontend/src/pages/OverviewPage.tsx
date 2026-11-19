import React, { useEffect, useState } from 'react';
import {
  Video,
  AlertTriangle,
  Layers,
  MapPin,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Header } from '../components/layout/Header';
import { KpiCard, Card } from '../components/common/Card';
import { StatusBadge, SeverityBadge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { LocationDisclaimerBanner } from '../components/common/DevelopmentNotice';
import { dashboardApi, type DashboardMetrics } from '../api/dashboard';
import type { JobResponse, ComplaintSummary } from '../api/types';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

export const OverviewPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setError(null);
      const data = await dashboardApi.getOverviewMetrics();
      setMetrics(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to backend service.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchMetrics();
  };

  return (
    <div>
      <Header
        title="Operations Overview"
        subtitle="Intelligent Road Surface Monitoring & Municipal Grievance Escalation"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      <div className="p-6 space-y-6">
        {/* Mandatory Location Governance Disclaimer */}
        <LocationDisclaimerBanner />

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={handleRefresh} className="underline font-semibold ml-2">
              Retry
            </button>
          </div>
        )}

        {/* Top KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Total Uploaded Videos"
            value={isLoading && !metrics ? '...' : (metrics?.totalVideos ?? 0)}
            subtitle={`${metrics?.processedVideos ?? 0} processed through pipeline`}
            icon={<Video className="w-5 h-5 text-blue-600" />}
          />
          <KpiCard
            title="Track Observations"
            value={isLoading && !metrics ? '...' : (metrics?.totalObservations ?? 0)}
            subtitle="Synthesized vehicle defect tracks"
            icon={<Layers className="w-5 h-5 text-indigo-600" />}
          />
          <KpiCard
            title="GPS-Matchable Observations"
            value={isLoading && !metrics ? '...' : (metrics?.gpsMatchableObservations ?? 0)}
            subtitle={`${metrics?.insufficientGpsObservations ?? 0} insufficient GPS`}
            icon={<MapPin className="w-5 h-5 text-emerald-600" />}
          />
          <KpiCard
            title="Active Escalations"
            value={isLoading && !metrics ? '...' : (metrics?.activeEscalations ?? 0)}
            subtitle={`${metrics?.pendingComplaints ?? 0} complaints pending review`}
            icon={<AlertTriangle className="w-5 h-5 text-rose-600" />}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Job Status Distribution */}
          <Card
            title="Background Processing Status"
            subtitle="Distribution of video pipeline execution states"
          >
            {metrics?.jobStatusDistribution && metrics.jobStatusDistribution.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.jobStatusDistribution}>
                    <XAxis dataKey="name" fontSize={11} stroke="#64748b" />
                    <YAxis allowDecimals={false} fontSize={11} stroke="#64748b" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No processing jobs recorded"
                description="Upload a dashcam video and start background processing to view job activity."
              />
            )}
          </Card>

          {/* Complaint Status Distribution */}
          <Card
            title="Complaint Status Breakdown"
            subtitle="Municipal grievances by workflow lifecycle stage"
          >
            {metrics?.complaintStatusDistribution && metrics.complaintStatusDistribution.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.complaintStatusDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {metrics.complaintStatusDistribution.map((_item: { name: string; value: number }, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No grievances created"
                description="Grievances can be initiated from defect observations following human review."
              />
            )}
          </Card>
        </div>

        {/* Operational Tables Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Jobs */}
          <Card
            title="Recent Processing Jobs"
            subtitle="Latest pipeline runs on dashcam recordings"
          >
            {metrics?.recentJobs && metrics.recentJobs.length > 0 ? (
              <div className="divide-y divide-slate-100 text-xs">
                {metrics.recentJobs.map((job: JobResponse) => (
                  <div key={job.job_id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">{job.video_id}</p>
                      <p className="text-[11px] text-slate-400">
                        {job.job_id} • Stage: {job.processing_stage}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={job.job_status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">No active or historical jobs.</p>
            )}
          </Card>

          {/* Recent Complaints */}
          <Card
            title="Recent Grievances"
            subtitle="Latest citizen defect escalation entries"
          >
            {metrics?.recentComplaints && metrics.recentComplaints.length > 0 ? (
              <div className="divide-y divide-slate-100 text-xs">
                {metrics.recentComplaints.map((c: ComplaintSummary) => (
                  <div key={c.complaint_id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800 truncate max-w-xs">{c.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {c.complaint_id} • {c.jurisdiction || 'Unassigned'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={c.severity} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">No complaints drafted or submitted.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
export default OverviewPage;
