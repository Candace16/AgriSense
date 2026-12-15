import React from 'react';
import { HeroSection } from '../components/landing/HeroSection';
import { ProblemSection } from '../components/landing/ProblemSection';
import { FederatedDiagram } from '../components/landing/FederatedDiagram';
import { PilotResults } from '../components/landing/PilotResults';
import { PrivacyPromise } from '../components/landing/PrivacyPromise';
import { FarmerStories } from '../components/landing/FarmerStories';
import { useDataMode } from '../api/mode';

export const LandingPage: React.FC = () => {
  const [mode] = useDataMode();
  const demo = mode === 'demo';
  return (
    <main className="min-h-screen">
      <HeroSection />
      <ProblemSection />
      <FederatedDiagram />
      {demo && <PilotResults />}
      <PrivacyPromise />
      {demo && <FarmerStories />}
    </main>
  );
};
