export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export interface Document {
  id: number;
  user_id: number;
  original_filename: string;
  file_type: 'pdf' | 'image';
  file_path: string;
  status: 'processing' | 'done' | 'error';
  raw_text?: string;
  summary?: string;
  missing_clauses?: string[];
  red_flag_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface Clause {
  id: number;
  document_id: number;
  clause_index: number;
  title: string;
  original_text: string;
  simplified_text: string;
  risk_level: 'safe' | 'caution' | 'danger';
  explanation: string;
  created_at: Date;
}

export interface ChatMessage {
  id: number;
  document_id: number;
  user_id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: Date;
}

export type RiskLevel = 'safe' | 'caution' | 'danger';
export type FileType = 'pdf' | 'image';
export type DocumentStatus = 'processing' | 'done' | 'error';
