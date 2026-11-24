import React, { useEffect, useState } from 'react';
import {
  Video,
  AlertTriangle,
  Layers,
  MapPin,
  FileCheck2,
  Clock,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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

// Sleek neon purple / indigo / cyan palette for charts
const CHART_COLORS = ['#a855f7', '#6366f1', '#3b82f6', '#ec4899', '#10b981', '#f59e0b'];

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
    <div className="min-h-full pb-12">
      <Header
        title="Operations Command Center"
        subtitle="Real-time AI Pothole Detection & Municipal Escalation Intelligence"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {/* Mandatory Location Governance Disclaimer */}
        <LocationDisclaimerBanner />

        {error && (
          <div className="p-4 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs flex items-center justify-between shadow-lg">
            <span>{error}</span>
            <button
              onClick={handleRefresh}
              className="underline font-semibold ml-2 hover:text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Top KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <KpiCard
            title="Total Videos"
            value={isLoading && !metrics ? '...' : (metrics?.totalVideos ?? 0)}
            subtitle={`${metrics?.processedVideos ?? 0} processed`}
            icon={<Video className="w-4 h-4 text-purple-400" />}
          />
          <KpiCard
            title="Potholes Detected"
            value={isLoading && !metrics ? '...' : (metrics?.totalObservations ?? 0)}
            subtitle="Synthesized tracklets"
            icon={<Layers className="w-4 h-4 text-indigo-400" />}
          />
          <KpiCard
            title="GPS Matchable"
            value={isLoading && !metrics ? '...' : (metrics?.gpsMatchableObservations ?? 0)}
            subtitle={`${metrics?.insufficientGpsObservations ?? 0} no GPS`}
            icon={<MapPin className="w-4 h-4 text-emerald-400" />}
          />
          <KpiCard
            title="Total Grievances"
            value={isLoading && !metrics ? '...' : (metrics?.totalComplaints ?? 0)}
            subtitle="Municipal tickets"
            icon={<FileCheck2 className="w-4 h-4 text-purple-400" />}
          />
          <KpiCard
            title="Pending Review"
            value={isLoading && !metrics ? '...' : (metrics?.pendingComplaints ?? 0)}
            subtitle="Awaiting sign-off"
            icon={<Clock className="w-4 h-4 text-amber-400" />}
          />
          <KpiCard
            title="Active Escalations"
            value={isLoading && !metrics ? '...' : (metrics?.activeEscalations ?? 0)}
            subtitle="SLA Breaches"
            icon={<AlertTriangle className="w-4 h-4 text-rose-400" />}
          />
        </div>

        {/* Map Preview Banner */}
        <div className="glass-panel-interactive rounded-2xl p-5 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4 border border-purple-500/25 bg-gradient-to-r from-purple-950/40 via-[#0f0e1c] to-indigo-950/30">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.3)] shrink-0">
              <MapPin className="w-6 h-6 text-purple-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Municipal Defect Spatial Intelligence Map
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-[10px] font-mono text-purple-300">
                  {metrics?.gpsMatchableObservations ?? 0} Geotagged Points
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Explore interactive Pune street defect clusters with vehicle GPS observation paths, high-confidence bounding box crops, and single-click complaint drafting.
              </p>
            </div>
          </div>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-[0_0_20px_rgba(168,85,247,0.35)] hover:shadow-[0_0_28px_rgba(168,85,247,0.55)] transition-all shrink-0 cursor-pointer"
          >
            <span>Launch Live Map</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Job Status Distribution */}
          <Card
            title="Video Processing Pipeline Stages"
            subtitle="Execution states of frame extraction, YOLO26s detection & tracking"
          >
            {metrics?.jobStatusDistribution && metrics.jobStatusDistribution.length > 0 ? (
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.jobStatusDistribution}>
                    <XAxis
                      dataKey="name"
                      fontSize={11}
                      stroke="#94a3b8"
                      tickLine={false}
                      axisLine={{ stroke: '#2e284a' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      fontSize={11}
                      stroke="#94a3b8"
                      tickLine={false}
                      axisLine={{ stroke: '#2e284a' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#100f1f',
                        borderColor: 'rgba(168,85,247,0.35)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#f8fafc',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.8), 0 0 15px rgba(168,85,247,0.2)',
                      }}
                      itemStyle={{ color: '#c084fc' }}
                    />
                    <Bar
                      dataKey="value"
                      fill="#9333ea"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No processing jobs recorded"
                description="Upload a dashcam recording in Video Management to initiate YOLO26s detection and tracking."
                icon={<Cpu className="w-7 h-7 text-purple-400" />}
              />
            )}
          </Card>

          {/* Complaint Status Distribution */}
          <Card
            title="Grievance Lifecycle Distribution"
            subtitle="Municipal escalation workflow from Draft through Approval to Resolution"
          >
            {metrics?.complaintStatusDistribution && metrics.complaintStatusDistribution.length > 0 ? (
              <div className="h-64 w-full pt-2">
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
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                          stroke="#0e0d19"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#100f1f',
                        borderColor: 'rgba(168,85,247,0.35)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#f8fafc',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.8)',
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: '#cbd5e1' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No grievances created"
                description="Grievances can be initiated from defect observations or directly escalated on the Map."
                icon={<FileCheck2 className="w-7 h-7 text-purple-400" />}
              />
            )}
          </Card>
        </div>

        {/* Operational Tables Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Processing Jobs */}
          <Card
            title="Recent Pipeline Jobs"
            subtitle="Real-time video inference and tracking runs"
            action={
              <Link
                to="/jobs"
                className="text-xs text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            }
          >
            {metrics?.recentJobs && metrics.recentJobs.length > 0 ? (
              <div className="divide-y divide-purple-500/10 text-xs">
                {metrics.recentJobs.map((job: JobResponse) => (
                  <div key={job.job_id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-100 font-mono">{job.video_id}</p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {job.job_id.substring(0, 8)}... • Stage: {job.processing_stage}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={job.job_status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">No active or historical jobs.</p>
            )}
          </Card>

          {/* Recent Complaints */}
          <Card
            title="Recent Municipal Grievances"
            subtitle="Latest citizen defect escalation entries"
            action={
              <Link
                to="/complaints"
                className="text-xs text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            }
          >
            {metrics?.recentComplaints && metrics.recentComplaints.length > 0 ? (
              <div className="divide-y divide-purple-500/10 text-xs">
                {metrics.recentComplaints.map((c: ComplaintSummary) => (
                  <div key={c.complaint_id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-100 truncate max-w-xs">{c.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        {c.complaint_id.substring(0, 8)}... • {c.jurisdiction || 'Pune Municipal'}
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
              <p className="text-xs text-slate-400 py-6 text-center">No complaints drafted or submitted yet.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
