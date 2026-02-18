import React, { useState, useEffect } from 'react';
import { EmailData } from '../types';
import { EmailList } from './EmailList';
import { analyzeEmailContent, generateFeedbackDraft } from '../services/geminiService';
import { listEmails, initializeGapiClient, initializeGisClient, handleAuthClick, createGmailDraft } from '../services/gmailService';
import { RefreshCw, Wand2, Send, Play, Mail, User, LogIn, Check } from 'lucide-react';

// Mock Data Generator (Keep as fallback)
const generateMockEmails = (): EmailData[] => [
  {
    id: '1',
    sender: 'HR Team at TechCorp',
    subject: 'Update on your application - Frontend Engineer',
    snippet: 'Thank you for your interest in TechCorp. After careful consideration, we have decided to move forward with other candidates...',
    body: `Dear Candidate,

Thank you for giving us the opportunity to consider your application for the Frontend Engineer role. 
We have reviewed your background and experience, and while we were impressed, we have decided to move forward with other candidates whose skills better match our current needs.

We wish you the best in your job search.

Sincerely,
TechCorp Recruitment`,
    date: '10:30 AM',
    status: 'unread'
  },
  {
    id: '2',
    sender: 'Sarah Weber (StartUp GmbH)',
    subject: 'Ihre Bewerbung bei StartUp GmbH',
    snippet: 'Vielen Dank für Ihre Bewerbung. Leider müssen wir Ihnen mitteilen...',
    body: `Hallo,

vielen Dank für Dein Interesse an einer Mitarbeit bei StartUp GmbH.

Wir haben Deine Unterlagen sorgfältig geprüft. Leider müssen wir Dir mitteilen, dass wir uns für einen anderen Kandidaten entschieden haben.
Bitte lass Dich davon nicht entmutigen.

Viele Grüße,
Sarah Weber`,
    date: 'Yesterday',
    status: 'unread'
  },
  {
    id: '3',
    sender: 'Newsletter Weekly',
    subject: 'Top Tech Trends 2024',
    snippet: 'Here are the top trends you need to know about...',
    body: 'Welcome to this weeks newsletter. AI is taking over...',
    date: 'Yesterday',
    status: 'unread'
  }
];

export const Dashboard: React.FC = () => {
  const [emails, setEmails] = useState<EmailData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [userName, setUserName] = useState("Alex Candidate");
  
  // Gmail Integration State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [clientId, setClientId] = useState(localStorage.getItem('GOOGLE_CLIENT_ID') || '');
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Initialize with mock data initially
  useEffect(() => {
    if (!isAuthenticated) {
        setEmails(generateMockEmails());
    }
  }, [isAuthenticated]);

  const handleGmailConnect = async () => {
    if(!clientId) {
        setShowAuthModal(true);
        return;
    }
    
    // In a real env, load scripts dynamically or ensure they are present
    try {
        await initializeGapiClient();
        await initializeGisClient();
        await handleAuthClick();
        setIsAuthenticated(true);
        
        // Fetch real emails immediately
        setIsProcessing(true);
        const realEmails = await listEmails(10);
        setEmails(realEmails);
        setIsProcessing(false);
        
    } catch (error) {
        console.error("Auth failed", error);
        alert("Authentication failed. Check Client ID and Console configuration.");
    }
  };

  const handleSaveClientId = () => {
      localStorage.setItem('GOOGLE_CLIENT_ID', clientId);
      setShowAuthModal(false);
      handleGmailConnect();
  };

  const handleRunAgent = async () => {
    setIsProcessing(true);

    const updatedEmails = [...emails];
    
    for (let i = 0; i < updatedEmails.length; i++) {
        const email = updatedEmails[i];
        
        // Only process unread
        if (email.status === 'unread') {
            updatedEmails[i] = { ...email, status: 'analyzed' };
            setEmails([...updatedEmails]);

            try {
                // 1. Analyze
                const analysis = await analyzeEmailContent(email.body);
                updatedEmails[i] = { ...email, analysis, status: 'analyzed' };
                setEmails([...updatedEmails]);

                // 2. Draft if rejection
                if (analysis.isRejection) {
                   const draft = await generateFeedbackDraft(analysis, email.body, userName);
                   updatedEmails[i] = { ...updatedEmails[i], draft, status: 'drafted' };
                   setEmails([...updatedEmails]);
                }
            } catch (e) {
                console.error("Failed to process email", email.id, e);
            }
        }
    }
    
    setIsProcessing(false);
  };
  
  const handlePushDraftToGmail = async (email: EmailData) => {
      if (!isAuthenticated || !email.draft) return;
      try {
          await createGmailDraft(email.sender, email.subject, email.draft);
          alert("Draft saved to your Gmail Drafts folder!");
      } catch (e) {
          alert("Failed to save draft.");
      }
  };

  const selectedEmail = emails.find(e => e.id === selectedId);

  return (
    <div className="flex h-screen bg-slate-900 text-slate-100 overflow-hidden">
        
      {/* Auth Modal for Client ID */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-800 border border-slate-700 p-8 rounded-2xl max-w-md w-full shadow-2xl">
                <h2 className="text-2xl font-bold mb-4">Connect to Gmail</h2>
                <p className="text-slate-400 mb-6 text-sm">To connect your personal account, you need a Google Cloud OAuth Client ID.</p>
                <input 
                    type="text"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Enter OAuth Client ID"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 mb-4 focus:ring-2 focus:ring-blue-500 outline-none text-white text-sm"
                />
                <button 
                    onClick={handleSaveClientId}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                    Authenticate & Connect
                </button>
                 <button 
                    onClick={() => setShowAuthModal(false)}
                    className="w-full mt-2 text-slate-500 hover:text-slate-300 py-2"
                >
                    Cancel
                </button>
            </div>
        </div>
      )}

      {/* Sidebar / List */}
      <EmailList emails={emails} selectedId={selectedId} onSelect={setSelectedId} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-950">
        {/* Header */}
        <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            RecruitReply Agent
          </h1>
          <div className="flex items-center gap-4">
            
            {/* User Name */}
            <div className="hidden lg:flex items-center bg-slate-800/50 rounded-lg px-3 py-1.5 border border-slate-700">
                <User size={16} className="text-slate-400 mr-2" />
                <input 
                    type="text" 
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="bg-transparent border-none outline-none text-slate-200 text-sm w-32 placeholder-slate-500"
                    placeholder="Your Name"
                />
            </div>

            {/* Gmail Connect Button */}
            <button
                onClick={handleGmailConnect}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-all ${isAuthenticated ? 'bg-green-900/20 border-green-800 text-green-400' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}`}
            >
                {isAuthenticated ? <Check size={16} /> : <LogIn size={16} />}
                {isAuthenticated ? 'Connected' : 'Connect Gmail'}
            </button>

            {/* Run Agent Button */}
            <button
              onClick={handleRunAgent}
              disabled={isProcessing}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                isProcessing 
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)]'
              }`}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="animate-spin" size={18} />
                  Processing...
                </>
              ) : (
                <>
                  <Play size={18} fill="currentColor" />
                  Run Agent
                </>
              )}
            </button>
          </div>
        </div>

        {/* Email Detail View */}
        {selectedEmail ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col lg:flex-row gap-6">
            
            {/* Original Email Column */}
            <div className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
                <div className="mb-6 pb-6 border-b border-slate-800">
                    <h2 className="text-2xl font-bold text-white mb-2">{selectedEmail.subject}</h2>
                    <div className="flex items-center justify-between text-slate-400">
                        <span>From: <span className="text-slate-200">{selectedEmail.sender}</span></span>
                        <span className="text-sm">{selectedEmail.date}</span>
                    </div>
                </div>
                <div className="prose prose-invert max-w-none whitespace-pre-line text-slate-300">
                    {selectedEmail.body}
                </div>
            </div>

            {/* AI Analysis & Draft Column */}
            <div className="lg:w-[450px] flex flex-col gap-6">
                
                {/* Analysis Card */}
                {selectedEmail.analysis ? (
                    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-4">
                            <Wand2 className="text-purple-400" size={20} />
                            <h3 className="font-semibold text-slate-200">AI Analysis</h3>
                        </div>
                        
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400 text-sm">Type</span>
                                <span className={`text-sm font-medium px-2 py-1 rounded ${selectedEmail.analysis.isRejection ? 'bg-red-900/40 text-red-300' : 'bg-green-900/40 text-green-300'}`}>
                                    {selectedEmail.analysis.isRejection ? 'Job Rejection' : 'General Email'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400 text-sm">Language</span>
                                <span className="text-slate-200 text-sm">{selectedEmail.analysis.language}</span>
                            </div>
                            {selectedEmail.analysis.companyName && (
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-400 text-sm">Company</span>
                                    <span className="text-slate-200 text-sm">{selectedEmail.analysis.companyName}</span>
                                </div>
                            )}
                            {selectedEmail.analysis.senderName && (
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-400 text-sm">Sender Identified</span>
                                    <span className="text-slate-200 text-sm">{selectedEmail.analysis.senderName}</span>
                                </div>
                            )}
                            <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-800 text-sm text-slate-400 italic">
                                "{selectedEmail.analysis.reasoning}"
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-slate-800/30 border border-slate-800 border-dashed rounded-xl p-8 text-center text-slate-500">
                        <p>Run the agent to analyze this email.</p>
                    </div>
                )}

                {/* Draft Card */}
                {selectedEmail.draft && (
                    <div className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm flex flex-col">
                         <div className="flex items-center gap-2 mb-4">
                            <Send className="text-blue-400" size={20} />
                            <h3 className="font-semibold text-slate-200">Generated Reply Draft</h3>
                        </div>
                        <textarea 
                            className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-lg p-4 text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none font-mono text-sm"
                            defaultValue={selectedEmail.draft}
                        />
                        <div className="mt-4 flex gap-3">
                            {isAuthenticated && (
                                <button 
                                    onClick={() => handlePushDraftToGmail(selectedEmail)}
                                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm"
                                >
                                    Save to Drafts
                                </button>
                            )}
                            {!isAuthenticated && (
                                <button disabled className="flex-1 bg-slate-700 text-slate-500 font-medium py-2 px-4 rounded-lg text-sm cursor-not-allowed">
                                    Connect Gmail to Send
                                </button>
                            )}
                            <button 
                                onClick={() => {navigator.clipboard.writeText(selectedEmail.draft || '')}}
                                className="px-4 py-2 border border-slate-600 text-slate-300 hover:text-white rounded-lg transition-colors text-sm"
                            >
                                Copy
                            </button>
                        </div>
                    </div>
                )}
            </div>

          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <Mail size={48} className="mb-4 opacity-50" />
            <p className="text-lg">Select an email to view details</p>
          </div>
        )}
      </div>
    </div>
  );
};