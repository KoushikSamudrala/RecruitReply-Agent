export interface EmailData {
  id: string;
  sender: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  status: 'unread' | 'analyzed' | 'drafted' | 'sent';
  analysis?: EmailAnalysis;
  draft?: string;
}

export interface EmailAnalysis {
  isRejection: boolean;
  language: string;
  companyName: string;
  jobRole: string;
  senderName: string;
  sentiment: 'polite' | 'cold' | 'encouraging' | 'neutral';
  reasoning: string;
}

export type AppView = 'plan' | 'setup' | 'dashboard';

export interface WorkflowStep {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed';
  icon: string;
}