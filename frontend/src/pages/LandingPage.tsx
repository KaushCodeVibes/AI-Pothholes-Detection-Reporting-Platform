import React from 'react';
import { Navbar } from '../components/landing/Navbar';
import { Hero } from '../components/landing/Hero';
import { Capabilities } from '../components/landing/Capabilities';
import { Workflow } from '../components/landing/Workflow';
import { TechBentoGrid } from '../components/ui/tech-bento-grid';
import { Governance } from '../components/landing/Governance';
import { PlatformPreview } from '../components/landing/PlatformPreview';
import { FinalCta } from '../components/landing/FinalCta';
import { Footer } from '../components/landing/Footer';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-teal-500 selection:text-slate-950">
      {/* 1. Sticky Navigation */}
      <Navbar />

      {/* 2. Hero Section (Three.js Shader + Road Perspective + Telemetry HUD) */}
      <Hero />

      {/* 3. Core Capabilities (Light SaaS Cards) */}
      <Capabilities />

      {/* 4. 5-Step Operational Pipeline */}
      <Workflow />

      {/* 5. Interactive Technology Bento Grid */}
      <section id="technology" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#081522] border-t border-slate-800/80 relative overflow-hidden">
        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] bg-teal-500/5 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
        
        <TechBentoGrid />
      </section>

      {/* 6. Governance & Compliance (DEC-09, DEC-12, 24h SLA) */}
      <Governance />

      {/* 7. Platform Console Mockup */}
      <PlatformPreview />

      {/* 8. Final Call to Action */}
      <FinalCta />

      {/* 9. Platform Footer */}
      <Footer />
    </div>
  );
};

export default LandingPage;
