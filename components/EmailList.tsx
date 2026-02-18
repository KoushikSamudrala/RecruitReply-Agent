import React from 'react';
import { EmailData } from '../types';
import { Mail, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';

interface EmailListProps {
  emails: EmailData[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const EmailList: React.FC<EmailListProps> = ({ emails, selectedId, onSelect }) => {
  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-900/50 border-r border-slate-800 w-full md:w-80 lg:w-96">
      <div className="p-4 border-b border-slate-800 sticky top-0 bg-slate-900/95 backdrop-blur z-10">
        <h2 className="text-lg font-semibold text-slate-200">Inbox</h2>
        <p className="text-xs text-slate-500">{emails.length} messages found</p>
      </div>
      
      <div className="divide-y divide-slate-800">
        {emails.map((email) => {
            const isRejection = email.analysis?.isRejection;
            const isAnalyzed = email.status !== 'unread';

            return (
                <div 
                    key={email.id}
                    onClick={() => onSelect(email.id)}
                    className={`p-4 cursor-pointer hover:bg-slate-800 transition-colors relative ${selectedId === email.id ? 'bg-slate-800 border-l-2 border-blue-500' : 'border-l-2 border-transparent'}`}
                >
                    <div className="flex justify-between items-start mb-1">
                        <span className="font-medium text-slate-200 truncate pr-2 w-2/3">{email.sender}</span>
                        <span className="text-xs text-slate-500 whitespace-nowrap">{email.date}</span>
                    </div>
                    <div className="text-sm text-slate-300 font-medium mb-1 truncate">
                        {email.subject}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-2 mb-2">
                        {email.snippet}
                    </div>

                    {/* Status Indicators */}
                    <div className="flex gap-2 mt-2">
                        {email.status === 'unread' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-700 text-slate-300">
                                Unread
                            </span>
                        )}
                        {email.status === 'analyzed' && !email.analysis && (
                             <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-900/30 text-blue-400">
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Analyzing
                            </span>
                        )}
                        {email.analysis && (
                            <>
                                {isRejection ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-900/30 text-red-400 border border-red-900/50">
                                        <XCircle className="w-3 h-3 mr-1" /> Rejection
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-900/30 text-green-400 border border-green-900/50">
                                        <CheckCircle className="w-3 h-3 mr-1" /> Other
                                    </span>
                                )}
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-700 text-slate-300 border border-slate-600 uppercase">
                                    {email.analysis.language.substring(0, 2)}
                                </span>
                            </>
                        )}
                         {email.draft && (
                             <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-900/30 text-purple-400 border border-purple-900/50">
                                <Mail className="w-3 h-3 mr-1" /> Draft Ready
                            </span>
                        )}
                    </div>
                </div>
            );
        })}
      </div>
    </div>
  );
};