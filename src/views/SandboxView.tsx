import React from 'react';
import { CheckoutSandboxView } from './CheckoutSandboxView.js';

interface SandboxViewProps {
  onSelectTransaction: (id: string) => void;
}

export const SandboxView: React.FC<SandboxViewProps> = ({ onSelectTransaction }) => {
  return (
    <div id="sandbox-view-wrapper" className="animate-in fade-in duration-200">
      <CheckoutSandboxView onSelectTransaction={onSelectTransaction} />
    </div>
  );
};
