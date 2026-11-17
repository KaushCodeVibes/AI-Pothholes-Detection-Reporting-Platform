# AI Pothole Detection & Government Escalation Platform

## Project Objective
Build an AI-powered road defect detection and government escalation platform using dashcam footage.

## Core Features
1. **Pothole Detection**: Custom-trained YOLO model for defect detection.
2. **Video Ingestion & Processing**: Extract video frames and precise timestamps.
3. **GPS Synchronization**: Synchronize GPS coordinates (from GPX/NMEA/metadata) with video timestamps.
4. **Geo-Location Estimation**: Estimate real-world pothole coordinates based on camera mounting/vehicle location.
5. **Detection Tracking & De-duplication**: Track detections across frames using ByteTrack and eliminate duplicate reports within geographic distance thresholds.
6. **Data & Evidence Storage**: Store footage clips, cropped defect images, metadata, and audit logs (PostgreSQL + PostGIS, AWS S3 / MinIO).
7. **Jurisdiction & Authority Mapping**: Identify the responsible regional officer/department using geospatial boundaries.
8. **Automated Notification**: Generate and dispatch official complaint emails with evidence attachments.
9. **Escalation Engine**: Automated escalation rules when complaints remain unacknowledged after 24 hours.
10. **Lifecycle Tracking**: Track acknowledgement, field inspection, repair status, and final resolution.

## Technology Stack
- **AI & Computer Vision**: Python, PyTorch, Ultralytics YOLOv8/v11
- **Video Processing**: OpenCV
- **Multi-Object Tracking**: ByteTrack
- **Backend API**: FastAPI, SQLAlchemy / Alembic
- **Frontend Dashboard**: React, Tailwind CSS
- **Database**: PostgreSQL with PostGIS extension
- **Object Storage**: AWS S3 or MinIO
- **Background Tasks & Queue**: Redis + Celery
- **Mapping & GIS Visualization**: Leaflet / React-Leaflet

## Development Principles
- Modular, decoupled architecture with clean interfaces.
- Reusable components across pipeline stages.
- Minimal and purposeful dependencies.
- Strict security for environment variables and credentials.
- Alembic database migrations from day one.
- Comprehensive unit and integration testing.
- Rigorous spatial deduplication to prevent duplicate complaint generation.
- Immutable audit log for all status changes and notifications.
- Never treat approximate GPS as exact coordinates (explicit confidence radii).
- Human-in-the-loop verification gate before official complaint submission during prototype phase.

## Development Rules
- Read `PROJECT_CONTEXT.md` before starting any task.
- Inspect relevant files only.
- Plan before making major changes.
- Implement one module at a time.
- Do not rewrite working modules unnecessarily.
- Run relevant tests after modifications.
- Summarize files changed and remaining tasks.
