import React, { useState, useEffect } from 'react';
import { apiClient } from '@/api/client';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { 
  Settings, 
  Server, 
  Cpu, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  RefreshCw,
  Building2,
  Database
} from 'lucide-react';

interface ReadinessData {
  status: string;
  database: {
    connected: boolean;
    dialect: string;
    postgis_available: boolean;
    error?: string | null;
  };
  storage: {
    backend: string;
    accessible: boolean;
  };
  timestamp: string;
}

interface ModelStatusData {
  model_id: string;
  status: string;
  architecture: string;
  weights_path: string;
  weights_available: boolean;
  conf_threshold: number;
  iou_threshold: number;
  image_size: number;
  device: string;
  classes: Record<string, string>;
  error?: string | null;
}

export const SettingsPage: React.FC = () => {
  const [liveOk, setLiveOk] = useState<boolean | null>(null);
  const [readyData, setReadyData] = useState<ReadinessData | null>(null);
  const [modelData, setModelData] = useState<ModelStatusData | null>(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    setErrorMsg(null);
    const start = performance.now();
    try {
      // 1. Check Liveness
      const liveRes = await apiClient.get('/health/live');
      const roundtrip = Math.round(performance.now() - start);
      setLatency(roundtrip);
      setLiveOk(liveRes.data?.status === 'alive');

      // 2. Check Readiness (DB & Storage)
      const readyRes = await apiClient.get('/health/ready');
      setReadyData(readyRes.data);

      // 3. Query Model Configuration dynamically
      const modelRes = await apiClient.get('/health/model');
      setModelData(modelRes.data);
    } catch (err: any) {
      setLatency(Math.round(performance.now() - start));
      setLiveOk(false);
      setErrorMsg(err.message || 'Unable to connect to backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const isDbConnected = readyData?.database?.connected === true;
  const isStorageOk = readyData?.storage?.accessible === true;
  const isFullyReady = liveOk && isDbConnected && isStorageOk;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 tracking-tight">
            <Settings className="w-5 h-5 text-purple-400" />
            System Architecture & Diagnostics
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Operational telemetry, AI model weights verification, and municipal governance policies.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />}
          onClick={checkHealth}
          disabled={loading}
        >
          Run Diagnostics
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* API & Backend Status */}
        <Card>
          <div className="p-2 border-b border-purple-500/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white tracking-tight">Backend API Gateway</h3>
            </div>
            {isFullyReady ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/30 font-mono shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Ready ({latency}ms)
              </span>
            ) : liveOk && !isDbConnected ? (
              <span className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-500/30 font-mono">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Degraded (DB Offline)
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-rose-300 font-semibold bg-rose-950/40 px-2.5 py-0.5 rounded-full border border-rose-500/30 font-mono">
                <XCircle className="w-3.5 h-3.5 text-rose-400" /> {errorMsg ? 'Unreachable' : 'Connecting...'}
              </span>
            )}
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">API Gateway Status</span>
              <span className="font-semibold text-white">
                {liveOk ? <span className="text-emerald-400 font-mono">ONLINE (HTTP 200)</span> : <span className="text-rose-400 font-mono">OFFLINE</span>}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">API Endpoint</span>
              <span className="font-mono text-purple-300">http://127.0.0.1:8000/api/v1</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Database Connection</span>
              <span className="font-medium text-white flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-purple-400" />
                {isDbConnected ? (
                  <span className="text-emerald-400 font-semibold font-mono">
                    Connected ({readyData?.database.dialect.toUpperCase()})
                    {readyData?.database.postgis_available && ' + PostGIS'}
                  </span>
                ) : (
                  <span className="text-rose-400 font-semibold font-mono">
                    Disconnected {readyData?.database.error && `(${readyData.database.error})`}
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Storage Adapter</span>
              <span className="font-medium text-white font-mono">
                {readyData?.storage ? (
                  <span className={isStorageOk ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {readyData.storage.backend.toUpperCase()} ({isStorageOk ? 'Accessible' : 'Inaccessible'})
                  </span>
                ) : (
                  <span className="text-slate-400">Querying...</span>
                )}
              </span>
            </div>
          </div>
        </Card>

        {/* AI Model Architecture Status */}
        <Card>
          <div className="p-2 border-b border-purple-500/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white tracking-tight">YOLO26s Model Engine</h3>
            </div>
            {modelData?.status === 'ACTIVE' ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/30 font-mono shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Deployed (Active)
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-500/30 font-mono">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> {modelData?.status || 'Querying...'}
              </span>
            )}
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Model Architecture</span>
              <span className="font-semibold text-white font-mono">{modelData?.architecture || 'YOLO26s (Custom Trained)'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Active Checkpoint</span>
              <span className="font-mono text-purple-300">{modelData?.weights_path || 'weights/best.pt'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Active Pipeline Adapter</span>
              <span className="font-medium text-purple-300 font-mono">YOLODetectionAdapter (Baseline YOLO26s)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Operating Thresholds</span>
              <span className="font-mono text-white font-semibold">
                {modelData ? `${modelData.conf_threshold.toFixed(2)} Conf / ${modelData.iou_threshold.toFixed(2)} NMS IoU` : '0.70 Conf / 0.60 NMS IoU'}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Inference Device</span>
              <span className="font-mono text-purple-200 uppercase font-bold">{modelData?.device || 'CPU'} (Validated)</span>
            </div>
          </div>
        </Card>

        {/* Municipal Governance Configuration */}
        <Card>
          <div className="p-2 border-b border-purple-500/10 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white tracking-tight">Municipal Escalation Rules</h3>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Authority Jurisdiction</span>
              <span className="font-medium text-white">Pune Municipal Corporation (PMC)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Primary Ward Zone</span>
              <span className="font-medium text-white">Zone 3 (Shivajinagar)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-purple-500/10">
              <span className="text-slate-400">Statutory SLA Window</span>
              <span className="font-bold text-purple-300 font-mono">24 Hours (Citizen Charter 4A)</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Notification Engine</span>
              <span className="font-mono text-emerald-400 font-semibold">MOCK_DISPATCH (Safe Simulation)</span>
            </div>
          </div>
        </Card>

        {/* Location Governance & Integrity Policies */}
        <Card>
          <div className="p-2 border-b border-purple-500/10 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white tracking-tight">Location Governance Protocol</h3>
          </div>

          <div className="p-4 space-y-3 text-xs text-slate-300 leading-relaxed">
            <div className="p-3 bg-[#141224] rounded-xl border border-purple-500/20">
              <strong className="text-white block mb-1">DEC-09: Vehicle GPS Coordinate Labeling</strong>
              All telemetry is strictly classified as <em className="text-purple-200">Vehicle GPS Observation Location</em>, acknowledging camera mounting offset and consumer GNSS drift.
            </div>
            <div className="p-3 bg-[#141224] rounded-xl border border-purple-500/20">
              <strong className="text-white block mb-1">DEC-12: Human Review Gate</strong>
              Autonomous filing of municipal grievances is strictly prevented. Human verification by an authorized operator is required.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
