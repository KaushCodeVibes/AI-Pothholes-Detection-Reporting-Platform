/**
 * TypeScript Type Definitions for Pothole Detection & Escalation Platform
 * Matches backend Pydantic schemas in src/api/schemas/
 */

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ErrorResponse {
  error_code: string;
  message: string;
  details?: Record<string, unknown> | null;
  timestamp: string;
}

// --- Videos ---
export interface VideoSummary {
  video_id: string;
  file_name: string;
  file_path: string;
  file_size_bytes: number;
  width: number;
  height: number;
  fps: number;
  total_frames: number;
  duration_sec: number;
  created_at: string;
}

export interface VideoDetail extends VideoSummary {
  fourcc?: string | null;
  updated_at: string;
  storage_object_url?: string | null;
}

// --- Background Jobs ---
export type JobStatus =
  | 'QUEUED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'RETRY_PENDING'
  | 'WAITING_FOR_MODEL';

export type ProcessingStage =
  | 'QUEUED'
  | 'METADATA_INSPECTION'
  | 'FRAME_EXTRACTION'
  | 'GPS_SYNCHRONIZATION'
  | 'YOLO_INFERENCE'
  | 'BYTE_TRACKING'
  | 'SPATIAL_DEDUPLICATION'
  | 'PERSISTENCE'
  | 'DONE'
  | 'FAILED';

export interface JobProcessRequest {
  sampling_interval_sec?: number;
  use_mock?: boolean;
  gps_track_path?: string;
  mock_detection_rate?: number;
  mock_potholes_per_detection?: number;
}

export interface JobResponse {
  job_id: string;
  video_id: string;
  job_status: JobStatus;
  processing_stage: ProcessingStage;
  progress_percentage: number;
  retry_count: number;
  max_retries: number;
  idempotency_key: string;
  last_error_code?: string | null;
  safe_error_message?: string | null;
  duration_sec?: number | null;
  parameters?: Record<string, unknown> | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
}

// --- Observations ---
export interface ObservationSummary {
  observation_id: string;
  video_id: string;
  track_id: number;
  detection_count: number;
  avg_confidence: number;
  max_confidence: number;
  vehicle_observation_latitude?: number | null;
  vehicle_observation_longitude?: number | null;
  provisional_confidence_radius_m?: number | null;
  safety_disclaimer: string;
  created_at: string;
}

export interface ObservationDetail extends ObservationSummary {
  global_track_id: string;
  first_frame_id: string;
  last_frame_id: string;
  best_frame_id: string;
  first_timestamp_sec: number;
  last_timestamp_sec: number;
  duration_sec: number;
  best_bbox: [number, number, number, number];
  bbox_history?: Array<{
    frame: number;
    bbox: [number, number, number, number];
    confidence: number;
  }>;
  gps_sync_statuses: string[];
  vehicle_observation_altitude_m?: number | null;
}

// --- Complaints ---
export type ComplaintStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'READY_FOR_SUBMISSION'
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'ESCALATION_PENDING'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'REJECTED'
  | 'FAILED';

export type ComplaintSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ComplaintSummary {
  complaint_id: string;
  observation_id: string;
  status: ComplaintStatus;
  severity: ComplaintSeverity;
  title: string;
  approval_status: string;
  jurisdiction?: string | null;
  assigned_officer_name?: string | null;
  submitted_at?: string | null;
  escalation_deadline_utc?: string | null;
  current_escalation_level: number;
  requires_manual_escalation: boolean;
  created_at: string;
}

export interface ComplaintDetail extends ComplaintSummary {
  description: string;
  evidence_urls: string[];
  vehicle_observation_latitude?: number | null;
  vehicle_observation_longitude?: number | null;
  provisional_confidence_radius_m?: number | null;
  safety_disclaimer: string;
  assigned_officer_id?: string | null;
  assigned_officer_email?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  acknowledged_at?: string | null;
  acknowledged_by?: string | null;
  acknowledgement_source?: string | null;
  resolution_at?: string | null;
  updated_at: string;
}

export interface ComplaintCreateRequest {
  title: string;
  description: string;
  severity?: ComplaintSeverity;
  evidence_urls?: string[];
}

export interface ComplaintApproveRequest {
  approved_by: string;
  jurisdiction?: string;
  assigned_officer_id?: string;
  assigned_officer_name?: string;
  assigned_officer_email?: string;
}

export interface ComplaintRejectRequest {
  rejected_by: string;
  reason: string;
}

export interface ComplaintAcknowledgeRequest {
  acknowledged_by: string;
  source?: string;
}

export interface ComplaintAuditLog {
  id: number;
  complaint_id: number;
  action: string;
  from_status?: string | null;
  to_status: string;
  actor: string;
  details?: string | null;
  created_at: string;
}

// --- Escalations ---
export interface EscalationEvent {
  event_id: string;
  complaint_id: string;
  escalation_level: number;
  deadline_utc: string;
  triggered_at: string;
  previous_officer_id?: string | null;
  escalated_to_officer_id?: string | null;
  escalation_status: string;
  notes?: string | null;
}

export interface EscalationCheckResult {
  overdue_scanned: number;
  officer_escalated: number;
  manual_review_flagged: number;
  timestamp: string;
}

// --- Duplicate Groups ---
export interface CandidateDuplicateGroup {
  group_id: string;
  member_count: number;
  is_cross_video: boolean;
  centroid_latitude: number;
  centroid_longitude: number;
  max_pairwise_distance_m: number;
  match_confidence: string;
  match_reason: string;
  safety_disclaimer: string;
  created_at: string;
}

// Convenient Aliases
export type VideoMetadata = VideoSummary;
export type Video = VideoSummary;
export type BackgroundJob = JobResponse;
export type Job = JobResponse;
export type PotholeObservation = ObservationSummary;
export type Observation = ObservationSummary;
export type Complaint = ComplaintSummary;


