import React from 'react';
import { 
  MapPin, 
  UserCheck, 
  History,
  Lock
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
      icon: <MapPin className="w-5 h-5 text-teal-600" />,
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
      icon: <UserCheck className="w-5 h-5 text-blue-600" />,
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
      quote: 'Complaint submissions, acknowledgements, resolutions and escalations remain traceable.',
      description:
        'Every status transition is immutably logged in the database audit ledger. If an assigned Junior Engineer fails to acknowledge a submitted grievance within 24 hours, the escalation engine advances the dossier to the Assistant Municipal Commissioner.',
      icon: <History className="w-5 h-5 text-purple-600" />,
      points: [
        '24-Hour statutory escalation timer starts at confirmed submission timestamp',
        'Explicit acknowledgement stops escalation; email delivery alone does not',
        'Safe development mode: Notification dispatches are simulated to prevent live spam',
        'Zero fake identities: Unverified administrative tiers flag manual intervention',
      ],
    },
  ];

  return (
    <section id="governance" className="py-24 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-300 text-slate-800 text-xs font-mono mb-3">
            <Lock className="w-3.5 h-3.5 text-slate-600" />
            <span>Responsible AI & Data Integrity</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#162435] tracking-tight">
            Governance, Safety & Public Trust
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            Public infrastructure platforms require uncompromising accountability. 
            RoadDefect OS embeds strict location governance, transparent model lifecycles, and human verification at its core.
          </p>
        </div>

        {/* 3 Governance Pillars Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {cards.map((card, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 p-7 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    {card.icon}
                  </div>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    {card.ruleId}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#162435] tracking-tight">
                  {card.title}
                </h3>

                {/* Core Policy Quote */}
                <blockquote className="my-4 p-3 bg-slate-50 border-l-3 border-teal-500 rounded-r-lg text-xs font-medium text-slate-800 italic leading-relaxed">
                  "{card.quote}"
                </blockquote>

                <p className="text-xs text-slate-600 leading-relaxed mb-5">
                  {card.description}
                </p>
              </div>

              {/* Implementation Checkpoints */}
              <div className="pt-4 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-700 block mb-2 font-mono uppercase tracking-wider">
                  Enforcement Protocol:
                </span>
                <ul className="space-y-1.5">
                  {card.points.map((pt, pIdx) => (
                    <li key={pIdx} className="text-xs text-slate-600 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-1.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default Governance;
