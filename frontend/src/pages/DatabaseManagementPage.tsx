import React, { useState, useEffect } from 'react';
import {
  Database,
  Users,
  ShieldAlert,
  MapPin,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Mail,
  Phone,
  Building,
  UserCheck,
  Film,
  Layers,
  FileCheck2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Table, type Column } from '../components/common/Table';
import { databaseApi } from '../api/database';
import { operatorsApi } from '../api/operators';
import { locationsApi } from '../api/locations';
import type {
  DatabaseOverview,
  Operator,
  OperatorCreateRequest,
  OperatorUpdateRequest,
  SeniorOperatorUpdateRequest,
  MonitoringLocation,
  LocationCreateRequest,
} from '../api/types';

type ActiveTab = 'overview' | 'operators' | 'senior' | 'locations';

export const DatabaseManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [overview, setOverview] = useState<DatabaseOverview | null>(null);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [seniorOp, setSeniorOp] = useState<Operator | null>(null);
  const [locations, setLocations] = useState<MonitoringLocation[]>([]);

  // Modals state
  const [isAddOperatorOpen, setIsAddOperatorOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState<Operator | null>(null);
  const [operatorToDelete, setOperatorToDelete] = useState<Operator | null>(null);

  const [isEditSeniorOpen, setIsEditSeniorOpen] = useState(false);
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState<MonitoringLocation | null>(null);

  // Form states - New Operator
  const [newOpForm, setNewOpForm] = useState<OperatorCreateRequest>({
    operator_id: '',
    name: '',
    email: '',
    phone: '',
    designation: 'Field Inspection Engineer',
    role: 'OPERATOR',
    department: 'Road Maintenance & Infrastructure',
    jurisdiction: 'Pune Municipal Corporation',
    assigned_locations: [],
  });

  // Form states - Edit Operator
  const [editOpForm, setEditOpForm] = useState<OperatorUpdateRequest>({});

  // Form states - Senior Operator
  const [seniorForm, setSeniorForm] = useState<SeniorOperatorUpdateRequest>({
    name: '',
    email: '',
    phone: '',
    designation: 'Senior Operator',
    department: 'Road Maintenance & Infrastructure Authority',
  });

  // Form states - New Location
  const [newLocForm, setNewLocForm] = useState<LocationCreateRequest>({
    location_id: '',
    name: '',
    latitude: 18.5204,
    longitude: 73.8567,
    assigned_operator_name: '',
    assigned_operator_id: '',
    assigned_operator_email: '',
    assigned_operator_phone: '',
    jurisdiction: 'Pune Municipal Corporation',
    description: '',
  });

  const loadData = async () => {
    try {
      setError(null);
      const [overviewData, operatorsData, seniorData, locationsData] = await Promise.all([
        databaseApi.getOverview().catch(() => null),
        operatorsApi.listOperators().catch(() => []),
        operatorsApi.getSeniorOperator().catch(() => null),
        locationsApi.listLocations(100, 0).catch(() => ({ items: [] })),
      ]);

      if (overviewData) setOverview(overviewData);
      setOperators(operatorsData);
      if (seniorData) {
        setSeniorOp(seniorData);
        setSeniorForm({
          name: seniorData.name,
          email: seniorData.email,
          phone: seniorData.phone || '',
          designation: seniorData.designation,
          department: seniorData.department,
        });
      }
      setLocations(locationsData.items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve database statistics.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  // --- Operator Actions ---
  const handleCreateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOpForm.operator_id || !newOpForm.name || !newOpForm.email) {
      alert('Please fill out Operator ID, Name, and Email.');
      return;
    }
    try {
      await operatorsApi.createOperator(newOpForm);
      setNotification(`Operator ${newOpForm.name} registered successfully!`);
      setIsAddOperatorOpen(false);
      setNewOpForm({
        operator_id: '',
        name: '',
        email: '',
        phone: '',
        designation: 'Field Inspection Engineer',
        role: 'OPERATOR',
        department: 'Road Maintenance & Infrastructure',
        jurisdiction: 'Pune Municipal Corporation',
        assigned_locations: [],
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create operator.';
      alert(msg);
    }
  };

  const handleUpdateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOperator) return;
    try {
      await operatorsApi.updateOperator(editingOperator.operator_id, editOpForm);
      setNotification(`Operator ${editingOperator.operator_id} updated successfully!`);
      setEditingOperator(null);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update operator.';
      alert(msg);
    }
  };

  const handleDeleteOperator = async () => {
    if (!operatorToDelete) return;
    try {
      const res = await operatorsApi.deleteOperator(operatorToDelete.operator_id);
      setNotification(res.message);
      setOperatorToDelete(null);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete operator.';
      alert(msg);
    }
  };

  const handleToggleOperatorStatus = async (op: Operator) => {
    try {
      await operatorsApi.updateOperator(op.operator_id, { is_active: !op.is_active });
      setNotification(`Operator ${op.name} is now ${!op.is_active ? 'Active' : 'Inactive'}.`);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to toggle operator status.';
      alert(msg);
    }
  };

  // --- Senior Operator Action ---
  const handleUpdateSenior = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await operatorsApi.updateSeniorOperator(seniorForm);
      setSeniorOp(updated);
      setNotification(`Senior Operator ${updated.name} updated successfully!`);
      setIsEditSeniorOpen(false);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update senior operator.';
      alert(msg);
    }
  };

  // --- Location Actions ---
  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocForm.location_id || !newLocForm.name) {
      alert('Location ID and Name are required.');
      return;
    }
    try {
      await locationsApi.createLocation(newLocForm);
      setNotification(`Monitoring location ${newLocForm.name} created successfully!`);
      setIsAddLocationOpen(false);
      setNewLocForm({
        location_id: '',
        name: '',
        latitude: 18.5204,
        longitude: 73.8567,
        assigned_operator_name: '',
        assigned_operator_id: '',
        assigned_operator_email: '',
        assigned_operator_phone: '',
        jurisdiction: 'Pune Municipal Corporation',
        description: '',
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create location.';
      alert(msg);
    }
  };

  const handleDeleteLocation = async () => {
    if (!locationToDelete) return;
    try {
      await locationsApi.deleteLocation(locationToDelete.location_id);
      setNotification(`Location ${locationToDelete.name} deleted.`);
      setLocationToDelete(null);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete location.';
      alert(msg);
    }
  };

  // Table columns for Operators
  const operatorColumns: Column<Operator>[] = [
    {
      header: 'Operator ID',
      accessor: 'operator_id',
      render: (op) => (
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-purple-950/40 border border-purple-500/20 text-purple-300 font-mono text-xs">
            {op.operator_id}
          </div>
          {op.is_senior && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Senior
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Name & Designation',
      accessor: 'name',
      render: (op) => (
        <div>
          <div className="font-semibold text-white text-xs">{op.name}</div>
          <div className="text-[11px] text-purple-300/70">{op.designation}</div>
        </div>
      ),
    },
    {
      header: 'Contact Details',
      render: (op) => (
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Mail className="w-3 h-3 text-purple-400 shrink-0" />
            <span className="font-mono text-[11px]">{op.email}</span>
          </div>
          {op.phone && (
            <div className="flex items-center gap-1.5 text-slate-400">
              <Phone className="w-3 h-3 text-purple-400 shrink-0" />
              <span className="font-mono text-[11px]">{op.phone}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Assigned Locations',
      render: (op) => (
        <div className="flex flex-wrap gap-1 max-w-xs">
          {op.assigned_locations && op.assigned_locations.length > 0 ? (
            op.assigned_locations.map((loc) => (
              <span
                key={loc}
                className="px-1.5 py-0.5 rounded bg-purple-950/40 text-purple-300 border border-purple-500/20 font-mono text-[10px]"
              >
                {loc}
              </span>
            ))
          ) : (
            <span className="text-slate-500 text-xs italic">All / Sector Dynamic</span>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      render: (op) => (
        <button
          onClick={() => handleToggleOperatorStatus(op)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
            op.is_active
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/50'
              : 'bg-rose-950/40 text-rose-300 border-rose-500/30 hover:bg-rose-900/50'
          }`}
        >
          {op.is_active ? '● Active' : '○ Inactive'}
        </button>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (op) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingOperator(op);
              setEditOpForm({
                name: op.name,
                email: op.email,
                phone: op.phone || '',
                designation: op.designation,
                department: op.department,
                jurisdiction: op.jurisdiction,
                assigned_locations: op.assigned_locations,
              });
            }}
            icon={<Edit2 className="w-3.5 h-3.5" />}
          />
          {!op.is_senior && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOperatorToDelete(op)}
              className="text-rose-400 hover:text-rose-300 hover:bg-rose-950/30"
              icon={<Trash2 className="w-3.5 h-3.5" />}
            />
          )}
        </div>
      ),
    },
  ];

  // Table columns for Locations
  const locationColumns: Column<MonitoringLocation>[] = [
    {
      header: 'Location ID & Name',
      accessor: 'location_id',
      render: (loc) => (
        <div>
          <div className="font-semibold text-white text-xs flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            {loc.name}
          </div>
          <div className="font-mono text-[11px] text-purple-300/70">{loc.location_id}</div>
        </div>
      ),
    },
    {
      header: 'Coordinates',
      render: (loc) => (
        <span className="font-mono text-xs text-slate-300">
          {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
        </span>
      ),
    },
    {
      header: 'Assigned Operator',
      render: (loc) => (
        <div>
          <div className="font-semibold text-purple-200 text-xs">{loc.assigned_operator_name}</div>
          <div className="font-mono text-[10px] text-slate-400">{loc.assigned_operator_email}</div>
        </div>
      ),
    },
    {
      header: 'Jurisdiction',
      accessor: 'jurisdiction',
      render: (loc) => <span className="text-xs text-slate-300">{loc.jurisdiction}</span>,
    },
    {
      header: 'Status',
      render: (loc) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
            loc.is_active
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-950/40 text-rose-300 border-rose-500/30'
          }`}
        >
          {loc.is_active ? 'Operational' : 'Disabled'}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (loc) => (
        <div className="flex items-center justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocationToDelete(loc)}
            className="text-rose-400 hover:text-rose-300 hover:bg-rose-950/30"
            icon={<Trash2 className="w-3.5 h-3.5" />}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-full pb-16">
      <Header
        title="Database & Personnel Administration"
        subtitle="Manage municipal monitoring locations, field operators, and statutory senior escalation authority"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        actions={
          <div className="flex items-center gap-2">
            {activeTab === 'operators' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddOperatorOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Register Operator
              </Button>
            )}
            {activeTab === 'locations' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddLocationOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Add Location
              </Button>
            )}
          </div>
        }
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {notification && (
          <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-200 text-xs flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{notification}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-emerald-400 hover:text-emerald-200 font-bold ml-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs shadow-lg">
            {error}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 p-1.5 bg-[#0f0d1e]/80 border border-purple-500/20 rounded-2xl w-fit backdrop-blur-xl">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                : 'text-slate-400 hover:text-purple-200 hover:bg-purple-950/20'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Database Overview</span>
          </button>
          <button
            onClick={() => setActiveTab('operators')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'operators'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                : 'text-slate-400 hover:text-purple-200 hover:bg-purple-950/20'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Field Operators ({operators.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('senior')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'senior'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                : 'text-slate-400 hover:text-purple-200 hover:bg-purple-950/20'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Senior Escalation Recipient</span>
          </button>
          <button
            onClick={() => setActiveTab('locations')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'locations'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                : 'text-slate-400 hover:text-purple-200 hover:bg-purple-950/20'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Monitoring Locations ({locations.length})</span>
          </button>
        </div>

        {/* Tab 1: Database Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5 border-purple-500/20 bg-gradient-to-br from-[#121024] to-[#0c0a17]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-purple-300/80">Monitoring Locations</span>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
                    <MapPin className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-white">
                    {overview?.total_locations ?? locations.length}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium">Sectors configured</span>
                </div>
              </Card>

              <Card className="p-5 border-purple-500/20 bg-gradient-to-br from-[#121024] to-[#0c0a17]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-purple-300/80">Field Operators</span>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-white">
                    {overview?.total_operators ?? operators.length}
                  </span>
                  <span className="text-[11px] text-purple-300/70 font-medium">Active engineers</span>
                </div>
              </Card>

              <Card className="p-5 border-purple-500/20 bg-gradient-to-br from-[#121024] to-[#0c0a17]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-purple-300/80">Videos Processed</span>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
                    <Film className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-white">
                    {overview?.total_videos ?? 0}
                  </span>
                  <span className="text-[11px] text-purple-300/70 font-medium">Dashcam datasets</span>
                </div>
              </Card>

              <Card className="p-5 border-purple-500/20 bg-gradient-to-br from-[#121024] to-[#0c0a17]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-purple-300/80">Verified Observations</span>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-white">
                    {overview?.total_observations ?? 0}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium">ByteTracker tracklets</span>
                </div>
              </Card>
            </div>

            {/* Complaints & Escalation Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-5 border-purple-500/20 bg-gradient-to-br from-[#121024] to-[#0c0a17]">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Registered Grievance Complaints</h3>
                    <p className="text-xs text-purple-300/70 mt-0.5">
                      Formal municipal complaints generated from pothole tracks
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-3xl font-bold font-mono text-white">
                    {overview?.total_complaints ?? 0}
                  </span>
                  <span className="text-xs text-slate-400">Total logged complaints</span>
                </div>
              </Card>

              <Card className="p-5 border-amber-500/20 bg-gradient-to-br from-[#1a1324] to-[#0d0918]">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-400" />
                      Active 5-Minute Escalation Timers
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Complaints pending field operator response before senior escalation
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-950/50 border border-amber-500/30 text-amber-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-3xl font-bold font-mono text-amber-300">
                    {overview?.active_escalations ?? 0}
                  </span>
                  <span className="text-xs text-amber-200/70">Escalation countdowns ticking</span>
                </div>
              </Card>
            </div>

            {/* System Engine & Database Diagnostics */}
            <Card className="p-6 border-purple-500/20 bg-[#0e0c1b]/90">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                RoadDefect OS Production Architecture & Data Store
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Persistent database storage, model configuration, and regulatory hierarchy status.
              </p>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/20">
                  <div className="text-slate-400 text-[11px]">Primary Database</div>
                  <div className="text-white font-semibold mt-1">SQLite ACID Storage</div>
                  <div className="text-purple-300/70 text-[10px] mt-0.5 truncate">data/pothole_dev.db</div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/20">
                  <div className="text-slate-400 text-[11px]">Inference Engine</div>
                  <div className="text-white font-semibold mt-1">Baseline YOLO26s (Deployed)</div>
                  <div className="text-emerald-400 text-[10px] mt-0.5">weights/best.pt · Conf: 0.70</div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/20">
                  <div className="text-slate-400 text-[11px]">Designated Senior Operator</div>
                  <div className="text-amber-300 font-semibold mt-1">{seniorOp?.name ?? 'Kaustubh S Sandeep'}</div>
                  <div className="text-slate-400 text-[10px] mt-0.5 truncate">
                    {seniorOp?.email ?? 'kaustubh.suprabandh_btech24@gsv.ac.in'}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Tab 2: Operators */}
        {activeTab === 'operators' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Registered Field Operators</h3>
                <p className="text-xs text-slate-300">
                  Operators assigned to investigate road defects and resolve complaints within the 5-minute window.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddOperatorOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Register New Operator
              </Button>
            </div>

            <Table
              columns={operatorColumns}
              data={operators}
              keyExtractor={(op) => op.operator_id}
              isLoading={isLoading}
              emptyText="No operators registered. Click 'Register New Operator' to add one."
            />
          </div>
        )}

        {/* Tab 3: Senior Operator */}
        {activeTab === 'senior' && (
          <div className="space-y-6 max-w-4xl">
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1a142e] via-[#120e24] to-[#0a0817] border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.15)] relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-purple-600/30 border border-amber-500/30 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.25)]">
                    <ShieldAlert className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-white tracking-tight">
                        {seniorOp?.name || 'Kaustubh S Sandeep'}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 tracking-wider uppercase">
                        Senior Escalation Authority
                      </span>
                    </div>
                    <p className="text-xs text-purple-300/80 font-medium mt-0.5">
                      {seniorOp?.designation || 'Senior Operator'} · Level 2 Escalation Recipient
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditSeniorOpen(true)}
                  icon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit Senior Details
                </Button>
              </div>

              {/* Senior Details Grid */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10 text-xs">
                <div className="p-4 rounded-xl bg-[#0f0d1e]/80 border border-purple-500/20 space-y-2">
                  <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                    Official Contact
                  </div>
                  <div className="flex items-center gap-2 text-white">
                    <Mail className="w-4 h-4 text-purple-400 shrink-0" />
                    <span className="font-mono">{seniorOp?.email || 'kaustubh.suprabandh_btech24@gsv.ac.in'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-white">
                    <Phone className="w-4 h-4 text-purple-400 shrink-0" />
                    <span className="font-mono">{seniorOp?.phone || '+91 9045675859'}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#0f0d1e]/80 border border-purple-500/20 space-y-2">
                  <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                    Department & Role
                  </div>
                  <div className="flex items-center gap-2 text-white">
                    <Building className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>{seniorOp?.department || 'Road Maintenance & Infrastructure Authority'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400 text-[11px]">
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span>Designated Level 2 Statutory Escalation Target</span>
                  </div>
                </div>
              </div>

              {/* Escalation Policy Explainer */}
              <div className="mt-5 p-4 rounded-xl bg-purple-950/25 border border-purple-500/20 text-xs text-purple-200 leading-relaxed relative z-10">
                <span className="font-bold text-white block mb-1">5-Minute Statutory Escalation Protocol:</span>
                Whenever a pothole is detected and a formal complaint is registered, it is automatically assigned to the designated field operator with an active 5-minute response deadline. If the field operator does not acknowledge or resolve the grievance within 5 minutes, the system immediately flags the complaint as <strong>ESCALATED</strong> and alerts <strong>{seniorOp?.name || 'Kaustubh S Sandeep'}</strong> directly.
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Locations */}
        {activeTab === 'locations' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Municipal Monitoring Locations</h3>
                <p className="text-xs text-slate-300">
                  Predefined road corridors mapped to field operators and municipal jurisdictions.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddLocationOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Add Monitoring Location
              </Button>
            </div>

            <Table
              columns={locationColumns}
              data={locations}
              keyExtractor={(loc) => loc.location_id}
              isLoading={isLoading}
              emptyText="No monitoring locations registered."
            />
          </div>
        )}
      </div>

      {/* MODAL 1: Register New Operator */}
      <Modal
        isOpen={isAddOperatorOpen}
        onClose={() => setIsAddOperatorOpen(false)}
        title="Register New Field Operator"
        subtitle="Add a municipal field inspection officer to the dispatch registry"
        maxWidth="md"
      >
        <form onSubmit={handleCreateOperator} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Operator ID *</label>
            <input
              type="text"
              required
              placeholder="e.g. OP_PUNE_NORTH_02"
              value={newOpForm.operator_id}
              onChange={(e) => setNewOpForm({ ...newOpForm, operator_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Er. Rajesh Kumar"
                value={newOpForm.name}
                onChange={(e) => setNewOpForm({ ...newOpForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Designation</label>
              <input
                type="text"
                value={newOpForm.designation}
                onChange={(e) => setNewOpForm({ ...newOpForm, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="rajesh.kumar@pmc.gov.in"
                value={newOpForm.email}
                onChange={(e) => setNewOpForm({ ...newOpForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+91 9876543210"
                value={newOpForm.phone || ''}
                onChange={(e) => setNewOpForm({ ...newOpForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Department</label>
              <input
                type="text"
                value={newOpForm.department}
                onChange={(e) => setNewOpForm({ ...newOpForm, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Jurisdiction</label>
              <input
                type="text"
                value={newOpForm.jurisdiction}
                onChange={(e) => setNewOpForm({ ...newOpForm, jurisdiction: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-purple-500/20">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOperatorOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Register Operator
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Edit Operator */}
      <Modal
        isOpen={Boolean(editingOperator)}
        onClose={() => setEditingOperator(null)}
        title={`Edit Operator ${editingOperator?.operator_id}`}
        subtitle="Update officer contact and deployment parameters"
        maxWidth="md"
      >
        <form onSubmit={handleUpdateOperator} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={editOpForm.name || ''}
                onChange={(e) => setEditOpForm({ ...editOpForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Designation</label>
              <input
                type="text"
                value={editOpForm.designation || ''}
                onChange={(e) => setEditOpForm({ ...editOpForm, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email</label>
              <input
                type="email"
                value={editOpForm.email || ''}
                onChange={(e) => setEditOpForm({ ...editOpForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={editOpForm.phone || ''}
                onChange={(e) => setEditOpForm({ ...editOpForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-purple-500/20">
            <Button variant="outline" size="sm" type="button" onClick={() => setEditingOperator(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Edit Senior Operator */}
      <Modal
        isOpen={isEditSeniorOpen}
        onClose={() => setIsEditSeniorOpen(false)}
        title="Edit Senior Operator"
        subtitle="Configure the statutory senior escalation officer"
        maxWidth="md"
      >
        <form onSubmit={handleUpdateSenior} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Senior Operator Name *</label>
            <input
              type="text"
              required
              value={seniorForm.name}
              onChange={(e) => setSeniorForm({ ...seniorForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email *</label>
              <input
                type="email"
                required
                value={seniorForm.email}
                onChange={(e) => setSeniorForm({ ...seniorForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={seniorForm.phone || ''}
                onChange={(e) => setSeniorForm({ ...seniorForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Designation</label>
              <input
                type="text"
                value={seniorForm.designation || ''}
                onChange={(e) => setSeniorForm({ ...seniorForm, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Department</label>
              <input
                type="text"
                value={seniorForm.department || ''}
                onChange={(e) => setSeniorForm({ ...seniorForm, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-purple-500/20">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsEditSeniorOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Update Senior Operator
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: Add Monitoring Location */}
      <Modal
        isOpen={isAddLocationOpen}
        onClose={() => setIsAddLocationOpen(false)}
        title="Add Monitoring Location Sector"
        subtitle="Map a geographical road corridor to a field operator"
        maxWidth="md"
      >
        <form onSubmit={handleCreateLocation} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Location ID *</label>
              <input
                type="text"
                required
                placeholder="e.g. LOC_PUNE_FC_ROAD"
                value={newLocForm.location_id}
                onChange={(e) => setNewLocForm({ ...newLocForm, location_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Location Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Fergusson College Road"
                value={newLocForm.name}
                onChange={(e) => setNewLocForm({ ...newLocForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={newLocForm.latitude}
                onChange={(e) => setNewLocForm({ ...newLocForm, latitude: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={newLocForm.longitude}
                onChange={(e) => setNewLocForm({ ...newLocForm, longitude: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white font-mono focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Assign Field Operator</label>
            <select
              value={newLocForm.assigned_operator_id || ''}
              onChange={(e) => {
                const selectedOp = operators.find((op) => op.operator_id === e.target.value);
                if (selectedOp) {
                  setNewLocForm({
                    ...newLocForm,
                    assigned_operator_id: selectedOp.operator_id,
                    assigned_operator_name: selectedOp.name,
                    assigned_operator_email: selectedOp.email,
                    assigned_operator_phone: selectedOp.phone || '',
                  });
                } else {
                  setNewLocForm({
                    ...newLocForm,
                    assigned_operator_id: '',
                    assigned_operator_name: '',
                    assigned_operator_email: '',
                    assigned_operator_phone: '',
                  });
                }
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#141226] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
            >
              <option value="">Select an active operator...</option>
              {operators.map((op) => (
                <option key={op.operator_id} value={op.operator_id}>
                  {op.name} ({op.operator_id})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-purple-500/20">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddLocationOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Location
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 5: Delete Operator Confirmation */}
      <Modal
        isOpen={Boolean(operatorToDelete)}
        onClose={() => setOperatorToDelete(null)}
        title="Confirm Operator Deletion"
        subtitle={`Remove ${operatorToDelete?.name}`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setOperatorToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteOperator}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-300 leading-relaxed">
          Are you sure you want to delete operator <strong className="text-white">{operatorToDelete?.name}</strong> ({operatorToDelete?.operator_id})? If this operator has active open grievances or assigned locations, deletion will be blocked to ensure audit integrity.
        </p>
      </Modal>

      {/* MODAL 6: Delete Location Confirmation */}
      <Modal
        isOpen={Boolean(locationToDelete)}
        onClose={() => setLocationToDelete(null)}
        title="Confirm Location Deletion"
        subtitle={`Remove ${locationToDelete?.name}`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setLocationToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteLocation}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-300 leading-relaxed">
          Are you sure you want to remove monitoring location <strong className="text-white">{locationToDelete?.name}</strong>?
        </p>
      </Modal>
    </div>
  );
};
