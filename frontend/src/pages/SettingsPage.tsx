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
  RefreshCw,
  Building2,
  Clock
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    const start = performance.now();
    try {
      const response = await apiClient.get('/api/v1/health');
      setLatency(Math.round(performance.now() - start));
      setHealthStatus(response.data);
    } catch (err: any) {
      setLatency(Math.round(performance.now() - start));
      setHealthStatus({ status: 'UNREACHABLE', error: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-700" />
            System Architecture & Diagnostics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational status, AI model weight lifecycles, and municipal governance policies.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          onClick={checkHealth}
          disabled={loading}
        >
          Run Diagnostics
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* API & Backend Status */}
        <Card>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">Backend API Gateway</h3>
            </div>
            {healthStatus?.status === 'HEALTHY' || healthStatus?.status === 'ok' ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Connected ({latency}ms)
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-rose-700 font-semibold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                <XCircle className="w-3.5 h-3.5 text-rose-600" /> {healthStatus?.status || 'Connecting...'}
              </span>
            )}
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">API Endpoint</span>
              <span className="font-mono font-medium text-slate-800">http://localhost:8000/api/v1</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Framework</span>
              <span className="font-medium text-slate-800">FastAPI (Python 3.13)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Database Adapter</span>
              <span className="font-medium text-slate-800">SQLite (Local Dev) / PostGIS Ready</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Storage Adapter</span>
              <span className="font-medium text-slate-800">Local Filesystem (<code className="text-slate-600 font-mono">data/uploads/</code>)</span>
            </div>
          </div>
        </Card>

        {/* AI Model Architecture Status */}
        <Card>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-semibold text-slate-900">YOLO26s Model Engine</h3>
            </div>
            <span className="flex items-center gap-1 text-xs text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> Training in Progress
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Target Checkpoint</span>
              <span className="font-mono font-medium text-slate-800">yolo26s_pothole_best.pt</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Training Host</span>
              <span className="font-medium text-slate-800">College HP Workstation (Phase 2)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Active Pipeline Adapter</span>
              <span className="font-medium text-blue-700 font-mono">MockDetectionAdapter (Deterministic)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Confidence Threshold</span>
              <span className="font-medium text-slate-800">0.25 Minimum / 0.50 NMS IoU</span>
            </div>
          </div>
        </Card>

        {/* Municipal Governance Configuration */}
        <Card>
          <div className="p-4 border-b border-slate-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">Municipal Escalation Rules</h3>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Authority Jurisdiction</span>
              <span className="font-medium text-slate-800">Pune Municipal Corporation (PMC)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Primary Ward Zone</span>
              <span className="font-medium text-slate-800">Zone 3 (Shivajinagar)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Statutory SLA Window</span>
              <span className="font-semibold text-purple-700 font-mono">24 Hours (Citizen Charter 4A)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Notification Engine</span>
              <span className="font-mono text-emerald-700 font-semibold">MOCK_DISPATCH (Safe Simulation)</span>
            </div>
          </div>
        </Card>

        {/* Location Governance & Integrity Policies */}
        <Card>
          <div className="p-4 border-b border-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">Location Governance Protocol</h3>
          </div>

          <div className="p-4 space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">DEC-09: Vehicle GPS Coordinate Labeling</strong>
              All telemetry is strictly classified as <em>Vehicle GPS Observation Location</em>, acknowledging camera mounting offset and consumer GNSS drift.
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">DEC-12: Human Review Gate</strong>
              Autonomous filing of municipal grievances is strictly prevented. Human verification by an authorized operator is required.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
export default SettingsPage;
