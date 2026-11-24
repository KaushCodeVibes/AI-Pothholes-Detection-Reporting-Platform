import React from 'react';
import { 
  MapPin, 
  UserCheck, 
  History,
  Lock,
  CheckCircle2
} from 'lucide-react';

interface GovernanceCard {
  title: string;
  ruleId: string;
  quote: string;
  description: string;
  icon: React.ReactNode;
  points: string[];
}

export const Governance: React.FC = () => {
  const cards: GovernanceCard[] = [
    {
      title: 'GPS Transparency',
      ruleId: 'DECISION DEC-09',
      quote: 'Vehicle GPS observation position is not the exact physical pothole coordinate.',
      description:
        'Consumer-grade vehicle GNSS receivers record the location of the dashcam antenna, not the road cavity ahead. RoadDefect OS explicitly labels all telemetry as vehicle observation locations and displays provisional uncertainty radii.',
      icon: <MapPin className="w-5 h-5 text-purple-400" />,
      points: [
        'Mandatory field label: "Vehicle GPS Observation Location"',
        'Visual uncertainty radius: ±15.0m consumer GNSS confidence ring',
        'Frames lacking synchronized GPS are labeled "GPS Missing / Unsynchronized"',
        'Zero coordinate fabrication: System never snaps points to arbitrary map nodes',
      ],
    },
    {
      title: 'Human Review Gate',
      ruleId: 'DECISION DEC-12',
      quote: 'Official complaint workflows require authorized human verification and approval.',
      description:
        'To prevent municipal portal spamming or false-positive dispatches, all AI-detected defects enter the platform as DRAFT grievances. Official submission requires explicit operator review, ward assignment, and confirmation.',
      icon: <UserCheck className="w-5 h-5 text-indigo-400" />,
      points: [
        'Complaints begin strictly in DRAFT status',
        'Direct submission of unapproved DRAFT returns HTTP 409 Conflict',
        'Rejection modal mandates minimum 5-character recorded justification',
        'Submission confirmation activates the statutory 24-hour SLA countdown',
      ],
    },
    {
      title: 'Auditable Workflow & SLA',
      ruleId: 'CITIZEN CHARTER RULE 4(A)',
      quote: 'Immutable state transitions and multi-tier statutory escalation.',
      description:
        'Every status transition (DRAFT → APPROVED → SUBMITTED → ACKNOWLEDGED) is recorded in an append-only audit trail with timestamps, user identities, and notes. Unacknowledged complaints automatically escalate through municipal tiers.',
      icon: <History className="w-5 h-5 text-purple-400" />,
      points: [
        'Append-only audit log with actor ID and ISO timestamp',
        'Tier 1: Junior Ward Engineer (0 - 24 hours)',
        'Tier 2: Assistant Municipal Commissioner (24 - 48 hours)',
        'Tier 3: Additional Municipal Commissioner (> 48 hours)',
      ],
    },
  ];

  return (
    <section id="governance" className="py-24 bg-[#07070b] border-t border-purple-500/15 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono mb-3 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
            <Lock className="w-3.5 h-3.5 text-purple-400" />
            <span>Public Sector Trust & Compliance</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Governance & Operational Integrity
          </h2>
          <p className="text-base text-slate-400 mt-3 leading-relaxed">
            Engineered around foundational governance decisions to prevent automated abuse, protect data integrity, and adhere to municipal administrative standards.
          </p>
        </div>

        {/* 3 Governance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {cards.map((c) => (
            <div
              key={c.ruleId}
              className="glass-panel-interactive rounded-2xl p-6 sm:p-8 flex flex-col justify-between border border-purple-500/20 bg-[#0e0d1d]/80 text-left group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-300">
                    {c.icon}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {c.ruleId}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2 tracking-tight group-hover:text-purple-200 transition-colors">
                  {c.title}
                </h3>

                <blockquote className="text-xs text-purple-300/90 font-mono italic p-3 rounded-xl bg-[#141224] border border-purple-500/15 mb-4 leading-relaxed">
                  "{c.quote}"
                </blockquote>

                <p className="text-xs text-slate-300 leading-relaxed mb-6">
                  {c.description}
                </p>
              </div>

              <div className="pt-4 border-t border-purple-500/15 space-y-2">
                {c.points.map((pt, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                    <span className="leading-tight">{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
