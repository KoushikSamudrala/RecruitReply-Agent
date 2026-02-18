import React from 'react';
import { CheckCircle, Circle, ArrowRight, Brain, Mail, Filter, Send } from 'lucide-react';
import { WorkflowStep } from '../types';

interface PlanViewProps {
  onApprove: () => void;
}

const steps: WorkflowStep[] = [
  {
    id: 1,
    title: "Connect & Ingest",
    description: "Securely connect to Gmail (Simulated for Demo) to fetch recent unread messages.",
    status: 'active',
    icon: 'Mail'
  },
  {
    id: 2,
    title: "AI Analysis (Gemini 3)",
    description: "Analyze email content to identify rejection patterns, extract company metadata, and detect source language.",
    status: 'pending',
    icon: 'Brain'
  },
  {
    id: 3,
    title: "Intelligent Filtering",
    description: "Isolate rejection emails and discard newsletters, spam, or interview invites from this workflow.",
    status: 'pending',
    icon: 'Filter'
  },
  {
    id: 4,
    title: "Contextual Drafting",
    description: "Generate a culturally appropriate feedback request email in the matching source language.",
    status: 'pending',
    icon: 'Send'
  }
];

export const PlanView: React.FC<PlanViewProps> = ({ onApprove }) => {
  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-4">
          Agent Strategy Plan
        </h1>
        <p className="text-slate-400 text-lg">
          Please review the automated workflow before activating the agent.
        </p>
      </div>

      <div className="relative border-l-2 border-slate-700 ml-4 md:ml-12 space-y-12 pb-12">
        {steps.map((step) => (
          <div key={step.id} className="relative pl-8 md:pl-12">
            {/* Timeline Dot */}
            <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 ${
               'bg-blue-500 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' 
            }`}></div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm hover:border-blue-500/50 transition-colors">
              <div className="flex items-center gap-4 mb-2">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                  {step.icon === 'Mail' && <Mail size={24} />}
                  {step.icon === 'Brain' && <Brain size={24} />}
                  {step.icon === 'Filter' && <Filter size={24} />}
                  {step.icon === 'Send' && <Send size={24} />}
                </div>
                <h3 className="text-xl font-semibold text-white">{step.title}</h3>
              </div>
              <p className="text-slate-400 ml-14">{step.description}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <button
          onClick={onApprove}
          className="group relative inline-flex items-center justify-center px-8 py-3 text-lg font-medium text-white transition-all duration-200 bg-blue-600 rounded-full hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <span>Approve & Initialize Agent</span>
          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          <div className="absolute inset-0 rounded-full ring-2 ring-white/20 group-hover:ring-white/40 transition-all" />
        </button>
      </div>
    </div>
  );
};