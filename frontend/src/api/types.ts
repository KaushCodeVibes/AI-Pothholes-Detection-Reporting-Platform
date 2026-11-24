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
  location_id?: string | null;
  annotated_video_path?: string | null;
  has_annotated_video?: boolean;
  created_at: string;
}

export interface VideoDetail extends VideoSummary {
  fourcc?: string | null;
  updated_at: string;
  storage_object_url?: string | null;
}

export interface VideoStats {
  video_id: string;
  file_name: string;
  upload_date?: string | null;
  duration_sec?: number | null;
  file_size_bytes?: number | null;
  resolution?: string | null;
  fps?: number | null;
  total_frames?: number | null;
  frames_processed?: number | null;
  processing_duration_sec?: number | null;
  processing_status?: string | null;

  total_detections: number;
  unique_potholes_count?: number | null;
  avg_confidence?: number | null;
  avg_detections_per_frame?: number | null;
  frames_with_detections: number;
  frames_without_detections: number;
  detection_density_pct?: number | null;

  confidence_distribution: {
    high: { range: string; count: number; percentage: number; description: string; average?: number | null };
    medium: { range: string; count: number; percentage: number; description: string; average?: number | null };
    low: { range: string; count: number; percentage: number; description: string; average?: number | null };
    overall_average?: number | null;
  };

  location?: {
    location_name: string;
    location_id: string;
    area_road_name: string;
    city: string;
    latitude: number;
    longitude: number;
    location_type: string;
    assignment_status: string;
  } | null;

  operator?: {
    operator_name: string;
    operator_id: string;
    designation: string;
    email: string;
    phone: string;
    assigned_monitoring_location: string;
    operator_status: string;
    assignment_at_processing_time: string;
  } | null;

  model_details: {
    model_name: string;
    weights_filename: string;
    weights_path: string;
    model_version: string;
    confidence_threshold: number;
    nms_iou_threshold: number;
    canonical_image_size: string;
    device: string;
    model_status: string;
  };

  output_files: {
    original_filename: string;
    original_file_exists: boolean;
    original_file_size_bytes?: number | null;
    original_stream_url: string;
    annotated_filename?: string | null;
    annotated_file_exists: boolean;
    annotated_file_size_bytes?: number | null;
    annotated_stream_url?: string | null;
    output_generation_status: string;
    is_browser_playable: boolean;
  };

  quality_metrics: {
    evaluation_status: string;
    reason: string;
    ground_truth_available: boolean;
    recall?: number | null;
    precision?: number | null;
    false_positives?: number | null;
    false_negatives?: number | null;
    f1_score?: number | null;
    benchmark_note?: string | null;
  };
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
  sampling_step_frames?: number;
  conf_threshold?: number;
  use_mock?: boolean;
  gps_track_path?: string;
  location_id?: string;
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
  processed_frames?: number | null;
  total_frames?: number | null;
  detections_count?: number | null;
  latest_confidence?: number | null;
  latest_label?: string | null;
  preview_image_url?: string | null;
  annotated_video_url?: string | null;
  parameters?: Record<string, unknown> | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
}

// --- Observations ---
export interface VehicleObservationLocation {
  latitude: number | null;
  longitude: number | null;
  altitude_m?: number | null;
  provisional_confidence_radius_m?: number | null;
  gps_sync_statuses?: string[];
}

export interface ObservationSummary {
  observation_id: string;
  video_id: string;
  track_id: number;
  detection_count: number;
  avg_confidence: number;
  max_confidence: number;
  vehicle_observation?: VehicleObservationLocation | null;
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
  location_id?: string | null;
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
  location_id?: string;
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

// --- Monitoring Locations (Stage C) ---
export type LocationStatusTier = 'GREEN' | 'ORANGE' | 'RED';

export interface LocationStats {
  location_id: string;
  total_complaints: number;
  pending_complaints: number;
  acknowledged_complaints: number;
  escalated_complaints: number;
  status: LocationStatusTier;
  latest_complaint_id?: string | null;
  latest_complaint_status?: string | null;
}

export interface MonitoringLocation {
  id: number;
  location_id: string;
  name: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  assigned_operator_name: string;
  assigned_operator_id?: string | null;
  assigned_operator_email?: string | null;
  assigned_operator_phone?: string | null;
  jurisdiction: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
  stats?: LocationStats | null;
}

export interface LocationDetail extends MonitoringLocation {
  video_count: number;
}

export interface LocationCreateRequest {
  location_id: string;
  name: string;
  latitude: number;
  longitude: number;
  is_active?: boolean;
  assigned_operator_name: string;
  assigned_operator_id?: string;
  assigned_operator_email?: string;
  assigned_operator_phone?: string;
  jurisdiction?: string;
  description?: string;
}

export interface LocationUpdateRequest {
  name?: string;
  latitude?: number;
  longitude?: number;
  is_active?: boolean;
  assigned_operator_name?: string;
  assigned_operator_id?: string;
  assigned_operator_email?: string;
  assigned_operator_phone?: string;
  jurisdiction?: string;
  description?: string;
}

// Convenient Aliases
export type VideoMetadata = VideoSummary;
export type Video = VideoSummary;
export type BackgroundJob = JobResponse;
export type Job = JobResponse;
export type PotholeObservation = ObservationSummary;
export type Observation = ObservationSummary;
export type Complaint = ComplaintSummary;
export type Location = MonitoringLocation;

// --- Operators & Database Management ---
export interface Operator {
  id: number;
  operator_id: string;
  name: string;
  email: string;
  phone?: string | null;
  designation: string;
  role: 'OPERATOR' | 'SENIOR_OPERATOR';
  is_active: boolean;
  is_senior: boolean;
  department: string;
  jurisdiction: string;
  assigned_locations: string[];
  created_at: string;
  updated_at: string;
}

export interface OperatorCreateRequest {
  operator_id: string;
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  role?: 'OPERATOR' | 'SENIOR_OPERATOR';
  is_active?: boolean;
  department?: string;
  jurisdiction?: string;
  assigned_locations?: string[];
}

export interface OperatorUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  designation?: string;
  role?: string;
  is_active?: boolean;
  is_senior?: boolean;
  department?: string;
  jurisdiction?: string;
  assigned_locations?: string[];
}

export interface SeniorOperatorUpdateRequest {
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  department?: string;
}

export interface DatabaseOverview {
  total_locations: number;
  total_operators: number;
  total_senior_operators: number;
  total_videos: number;
  total_observations: number;
  total_complaints: number;
  active_escalations: number;
}


