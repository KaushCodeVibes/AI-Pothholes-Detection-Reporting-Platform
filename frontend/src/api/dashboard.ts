import { videosApi } from './videos';
import { jobsApi } from './jobs';
import { observationsApi } from './observations';
import { complaintsApi } from './complaints';
import { escalationsApi } from './escalations';
import type { VideoSummary, JobResponse, ObservationSummary, ComplaintSummary, EscalationEvent } from './types';

export interface DashboardMetrics {
  totalVideos: number;
  processedVideos: number;
  totalObservations: number;
  gpsMatchableObservations: number;
  insufficientGpsObservations: number;
  totalComplaints: number;
  pendingComplaints: number;
  activeEscalations: number;
  recentJobs: JobResponse[];
  recentObservations: ObservationSummary[];
  recentComplaints: ComplaintSummary[];
  recentVideos: VideoSummary[];
  recentEscalations: EscalationEvent[];
  jobStatusDistribution: { name: string; value: number }[];
  complaintStatusDistribution: { name: string; value: number }[];
}

export const dashboardApi = {
  getOverviewMetrics: async (): Promise<DashboardMetrics> => {
    // Parallel fetching for high performance
    const [videosRes, jobsRes, obsRes, complaintsRes, escalationsRes] = await Promise.allSettled([
      videosApi.listVideos(100, 0),
      jobsApi.listJobs(undefined, 100, 0),
      observationsApi.listObservations({ limit: 100, offset: 0 }),
      complaintsApi.listComplaints(undefined, undefined, 100, 0),
      escalationsApi.listEscalations(100, 0),
    ]);

    const videos = videosRes.status === 'fulfilled' ? videosRes.value.items : [];
    const totalVideos = videosRes.status === 'fulfilled' ? videosRes.value.total : 0;

    const jobs = jobsRes.status === 'fulfilled' ? jobsRes.value.items : [];
    const completedJobs = jobs.filter((j) => j.job_status === 'COMPLETED');
    const processedVideoIds = new Set(completedJobs.map((j) => j.video_id));

    const observations = obsRes.status === 'fulfilled' ? obsRes.value.items : [];
    const totalObservations = obsRes.status === 'fulfilled' ? obsRes.value.total : 0;

    const gpsMatchable = observations.filter((o) => {
      const lat = typeof o.vehicle_observation_latitude === 'number'
        ? o.vehicle_observation_latitude
        : (typeof o.vehicle_observation?.latitude === 'number' ? o.vehicle_observation.latitude : null);
      const lon = typeof o.vehicle_observation_longitude === 'number'
        ? o.vehicle_observation_longitude
        : (typeof o.vehicle_observation?.longitude === 'number' ? o.vehicle_observation.longitude : null);
      return lat !== null && lon !== null && !isNaN(lat) && !isNaN(lon);
    }).length;
    const insufficientGps = observations.length - gpsMatchable;

    const complaints = complaintsRes.status === 'fulfilled' ? complaintsRes.value.items : [];
    const totalComplaints = complaintsRes.status === 'fulfilled' ? complaintsRes.value.total : 0;
    const pendingComplaints = complaints.filter((c) =>
      ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'SUBMITTED', 'ESCALATION_PENDING'].includes(c.status)
    ).length;

    const escalations = escalationsRes.status === 'fulfilled' ? escalationsRes.value.items : [];
    const activeEscalations = escalations.filter((e) => e.escalation_status === 'DISPATCHED' || e.escalation_status === 'MANUAL_INTERVENTION_REQUIRED').length;

    // Distributions for charts
    const jobStatusCounts: Record<string, number> = {};
    jobs.forEach((j) => {
      jobStatusCounts[j.job_status] = (jobStatusCounts[j.job_status] || 0) + 1;
    });
    const jobStatusDistribution = Object.entries(jobStatusCounts).map(([name, value]) => ({ name, value }));

    const complaintStatusCounts: Record<string, number> = {};
    complaints.forEach((c) => {
      complaintStatusCounts[c.status] = (complaintStatusCounts[c.status] || 0) + 1;
    });
    const complaintStatusDistribution = Object.entries(complaintStatusCounts).map(([name, value]) => ({
      name,
      value,
    }));

    return {
      totalVideos,
      processedVideos: processedVideoIds.size,
      totalObservations,
      gpsMatchableObservations: gpsMatchable,
      insufficientGpsObservations: insufficientGps,
      totalComplaints,
      pendingComplaints,
      activeEscalations,
      recentJobs: jobs.slice(0, 5),
      recentObservations: observations.slice(0, 5),
      recentComplaints: complaints.slice(0, 5),
      recentVideos: videos.slice(0, 5),
      recentEscalations: escalations.slice(0, 5),
      jobStatusDistribution,
      complaintStatusDistribution,
    };
  },
};
