// src/features/chat/state/chatTypes.ts

import { JobStatusValue, ResponseType } from "../../../api/mockAsssistantApi";


export type MessageRole = 'user' | 'assistant';
export type MessageKind = 'text' | 'image' | 'data';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  kind: MessageKind;
  content?: string;            // for text
  status?: JobStatusValue;     // for async jobs
  jobId?: string;
  imageUrl?: string;
  data?: any;
  placeholder?: string;
}

export interface JobEntry {
  id: string;
  type: ResponseType;
  status: JobStatusValue;
  progress?: number;
  result?: any;
  error?: string;
  /**
   * Original user prompt that created this job.
   * Used for restart-recovery if backend job cache resets.
   */
  prompt: string;
}

export interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;            // POST /chat in progress
  error?: string | null;
  activeJobs: Record<string, JobEntry>;
  waitingForResponse: boolean;
  waitingMessage?: string | null;
}
