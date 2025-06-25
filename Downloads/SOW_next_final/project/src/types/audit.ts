export interface AuditParameter {
  id: string;
  name: string;
  description: string;
  status: 'pass' | 'warning' | 'fail' | 'pending';
  details: string;
  content?: string; // Add content field to store extracted content
  required: boolean;
  minLength?: number;
}

export interface AuditResult {
  id: string;
  documentName: string;
  timestamp: Date;
  parameters: AuditParameter[];
  overallStatus: 'pass' | 'warning' | 'fail';
  score: number;
}

export interface DocumentUpload {
  file: File;
  content: string;
}