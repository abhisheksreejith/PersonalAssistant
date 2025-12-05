// src/features/chat/state/chatReducer.ts
import { ChatState, ChatMessage, JobEntry } from './chatTypes';

export type ChatAction =
  | { type: 'SEND_MESSAGE'; payload: ChatMessage }
  | { type: 'START_REQUEST'; waitingMessage?: string }
  | { type: 'REQUEST_SUCCESS'; payload?: { messages?: ChatMessage[] } }
  | { type: 'REQUEST_ERROR'; error: string }
  | { type: 'ADD_JOB'; job: JobEntry }
  | { type: 'UPDATE_JOB'; jobId: string; updates: Partial<JobEntry> }
  | { type: 'ATTACH_JOB_RESULT_TO_MESSAGE'; jobId: string; updates: Partial<ChatMessage> }
  | { type: 'REMOVE_JOB'; jobId: string }
  | { type: 'REHYDRATE'; payload: Partial<ChatState> };

export const initialChatState: ChatState = {
  messages: [],
  isLoading: false,
  error: null,
  activeJobs: {},
  waitingForResponse: false,
  waitingMessage: null,
};

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SEND_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
        error: null,
      };

    case 'START_REQUEST':
      return {
        ...state,
        isLoading: true,
        waitingForResponse: true,
        waitingMessage: action.waitingMessage ?? 'Thinking…',
        error: null,
      };

    case 'REQUEST_SUCCESS':
      return {
        ...state,
        isLoading: false,
        waitingForResponse: false,
        waitingMessage: null,
        messages: action.payload?.messages
          ? [...state.messages, ...action.payload.messages]
          : state.messages,
      };

    case 'REQUEST_ERROR':
      return {
        ...state,
        isLoading: false,
        waitingForResponse: false,
        waitingMessage: null,
        error: action.error,
      };

    case 'ADD_JOB':
      return {
        ...state,
        activeJobs: {
          ...state.activeJobs,
          [action.job.id]: action.job,
        },
      };

    case 'UPDATE_JOB':
      return {
        ...state,
        activeJobs: {
          ...state.activeJobs,
          [action.jobId]: {
            ...state.activeJobs[action.jobId],
            ...action.updates,
          },
        },
      };

    case 'ATTACH_JOB_RESULT_TO_MESSAGE': {
      const messages = state.messages.map(m =>
        m.jobId === action.jobId ? { ...m, ...action.updates } : m
      );
      return { ...state, messages };
    }

    case 'REMOVE_JOB': {
      const { [action.jobId]: _toRemove, ...rest } = state.activeJobs;
      return { ...state, activeJobs: rest };
    }

    case 'REHYDRATE': {
      // Merge persisted state onto current initial state safely
      const next: ChatState = {
        ...state,
        ...action.payload,
        // Ensure objects/arrays are not undefined
        messages: action.payload.messages ?? state.messages,
        activeJobs: action.payload.activeJobs ?? state.activeJobs,
        isLoading: false, // never start in loading on app start
        waitingForResponse: action.payload.waitingForResponse ?? false,
        waitingMessage: action.payload.waitingMessage ?? null,
        error: null,
      };
      return next;
    }

    default:
      return state;
  }
}
