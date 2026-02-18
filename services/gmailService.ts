import { EmailData } from "../types";

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest';
const SCOPES = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

// Helper to get Client ID dynamically
const getClientId = () => {
    return process.env.GOOGLE_CLIENT_ID || localStorage.getItem('GOOGLE_CLIENT_ID') || '';
};

// Initialize gapi client for requests
export const initializeGapiClient = async (): Promise<void> => {
  const clientId = getClientId();
  // While gapi.client.init strictly doesn't need clientId for GIS flow, 
  // we check it here to ensure configuration is present before attempting setup.
  if (!clientId) throw new Error("Google Client ID is missing.");
  
  await new Promise<void>((resolve, reject) => {
    window.gapi.load('client', async () => {
      try {
        await window.gapi.client.init({
          apiKey: process.env.API_KEY, 
          discoveryDocs: [DISCOVERY_DOC],
        });
        gapiInited = true;
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  });
};

// Initialize Identity Services (GIS) for Auth
export const initializeGisClient = (): Promise<void> => {
    const clientId = getClientId();
    if (!clientId) throw new Error("Google Client ID is missing.");

    return new Promise((resolve) => {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: SCOPES,
            callback: '', // defined at request time
        });
        gisInited = true;
        resolve();
    });
};

export const handleAuthClick = async (): Promise<boolean> => {
  if (!tokenClient) return false;

  return new Promise((resolve, reject) => {
    tokenClient.callback = async (resp: any) => {
      if (resp.error !== undefined) {
        reject(resp);
      }
      resolve(true);
    };

    if (window.gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
};

// Helper to decode Base64Url
const decodeBase64 = (encoded: string) => {
    try {
        return decodeURIComponent(
            atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
    } catch (e) {
        console.warn("Failed to decode email body part", e);
        return "";
    }
};

// Extract plain text body from Gmail parts
const getBody = (payload: any): string => {
    let body = '';
    if (payload.body && payload.body.data) {
        return decodeBase64(payload.body.data);
    }
    
    if (payload.parts) {
        payload.parts.forEach((part: any) => {
            if (part.mimeType === 'text/plain') {
                body = decodeBase64(part.body.data);
            } else if (part.mimeType === 'multipart/alternative') {
                body = getBody(part);
            }
        });
    }
    return body;
};

// Fetch Emails
export const listEmails = async (maxResults = 10): Promise<EmailData[]> => {
    try {
        const response = await window.gapi.client.gmail.users.messages.list({
            'userId': 'me',
            'maxResults': maxResults,
            'q': 'is:unread -category:promotions -category:social' // Filter junk
        });

        const messages = response.result.messages;
        if (!messages || messages.length === 0) return [];

        const emailDetails = await Promise.all(
            messages.map(async (msg: any) => {
                const detail = await window.gapi.client.gmail.users.messages.get({
                    'userId': 'me',
                    'id': msg.id
                });
                
                const payload = detail.result.payload;
                const headers = payload.headers;
                
                const subject = headers.find((h: any) => h.name === 'Subject')?.value || 'No Subject';
                const sender = headers.find((h: any) => h.name === 'From')?.value || 'Unknown Sender';
                const date = headers.find((h: any) => h.name === 'Date')?.value || '';
                
                const body = getBody(payload);

                return {
                    id: msg.id,
                    sender,
                    subject,
                    snippet: detail.result.snippet,
                    body: body,
                    date: new Date(date).toLocaleDateString(),
                    status: 'unread' as const
                };
            })
        );

        return emailDetails;
    } catch (err) {
        console.error("Error fetching emails", err);
        return [];
    }
};

export const createGmailDraft = async (
  recipient: string,
  subject: string,
  body: string
): Promise<string> => {
    // Construct MIME message
    const emailContent = 
`To: ${recipient}
Subject: Re: ${subject}
Content-Type: text/plain; charset="UTF-8"

${body}`;

    const base64EncodedEmail = btoa(unescape(encodeURIComponent(emailContent)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    try {
        const response = await window.gapi.client.gmail.users.drafts.create({
            'userId': 'me',
            'resource': {
                'message': {
                    'raw': base64EncodedEmail
                }
            }
        });
        return response.result.id;
    } catch (e) {
        console.error("Failed to create draft in Gmail", e);
        throw e;
    }
};