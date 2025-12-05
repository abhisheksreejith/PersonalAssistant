// src/api/mockAssistantApi.ts

// =======================
// Public types & enums
// =======================

export enum ResponseType {
  Text = 'text',
  ImageGeneration = 'imageGeneration',
  DataProcessing = 'dataProcessing',
}

export type JobStatusValue = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface ApiResponse {
  /**
   * What kind of response this is.
   * - text: immediate text response (no polling)
   * - imageGeneration: long-running image job (polling required)
   * - dataProcessing: long-running data job (polling required)
   */
  type: ResponseType;

  /**
   * A short message describing what the assistant is doing
   * or the actual answer for text responses.
   */
  content: string;

  /**
   * Fake metadata that mimics a "tool call".
   * Null for simple text responses.
   */
  toolCall: { tool: string; [key: string]: any } | null;

  /**
   * For long-running jobs, contains one or more job IDs.
   * For text responses, this is null.
   */
  jobIds: string[] | null;
}

export interface PollResponse {
  jobId: string;
  type: ResponseType | null;
  status: JobStatusValue;
  /**
   * Optional progress between 0 and 1 for long-running jobs,
   * mostly used for dataProcessing but you can show it for anything.
   */
  progress?: number;
  /**
   * Result payload when the job is completed.
   * - For imageGeneration: { imageUrl: string; prompt: string }
   * - For dataProcessing: { summary: string; ... }
   */
  result?: any;
  /**
   * Error message when status === 'failed' or job is missing.
   */
  error?: string;
}

// =======================
// Internal job tracking
// =======================

interface InternalJobState {
  id: string;
  type: ResponseType;
  prompt: string;
  createdAt: number; // timestamp (ms)
}

const internalJobs = new Map<string, InternalJobState>();

// =======================
// Public API functions
// =======================

/**
 * Simulates POST /chat
 *
 * - Decides response type based on the prompt (simple rules).
 * - For text: returns an immediate answer (no job).
 * - For image/data: creates a job and returns jobIds + a short status message.
 */
export async function postChat(prompt: string): Promise<ApiResponse> {
  // Simulated network latency
  await delay(600 + Math.random() * 400);

  const type = decideResponseType(prompt.trim());

  // Immediate text response
  if (type === ResponseType.Text) {
    const content = buildTextResponse(prompt);
    return {
      type,
      content,
      toolCall: null,
      jobIds: null,
    };
  }

  // Long-running job (imageGeneration or dataProcessing)
  const jobId = createJob(type, prompt);

  const baseContent =
    type === ResponseType.ImageGeneration
      ? `Generating an image for: "${truncate(prompt, 60)}"`
      : `Processing your data request: "${truncate(prompt, 60)}"`;

  return {
    type,
    content: baseContent,
    toolCall: {
      tool: type === ResponseType.ImageGeneration ? 'image-generator' : 'data-processor',
      model: 'mock-v1',
    },
    jobIds: [jobId],
  };
}

/**
 * Simulates GET /poll/{jobId}
 *
 * - Uses the job's creation time to determine status.
 * - First few seconds: pending / in_progress
 * - After ~4–6 seconds: completed with fake result.
 * - If job ID is unknown: failed.
 */
export async function pollJob(jobId: string): Promise<PollResponse> {
  // Simulated network latency
  await delay(400 + Math.random() * 400);

  const job = internalJobs.get(jobId);

  if (!job) {
    return {
      jobId,
      type: null,
      status: 'failed',
      error: 'Job not found (mocked backend).',
    };
  }

  const elapsedSeconds = (Date.now() - job.createdAt) / 1000;

  // Simple timeline:
  // 0 - 1.5s   → pending
  // 1.5 - 4s   → in_progress
  // 4s+        → completed (or rarely failed)
  if (elapsedSeconds < 1.5) {
    return {
      jobId,
      type: job.type,
      status: 'pending',
      progress: job.type === ResponseType.DataProcessing ? 0.2 : undefined,
    };
  }

  if (elapsedSeconds < 4) {
    return {
      jobId,
      type: job.type,
      status: 'in_progress',
      progress: job.type === ResponseType.DataProcessing ? 0.6 : undefined,
    };
  }

  // Decide if it fails or completes (small chance of failure)
  const shouldFail = Math.random() < 0.05; // 5% failure

  if (shouldFail) {
    internalJobs.delete(jobId);
    return {
      jobId,
      type: job.type,
      status: 'failed',
      error: 'Mocked job failed due to an internal error.',
    };
  }

  // Completed successfully
  internalJobs.delete(jobId);

  if (job.type === ResponseType.ImageGeneration) {
    return {
      jobId,
      type: job.type,
      status: 'completed',
      result: buildImageResult(job.prompt),
    };
  }

  if (job.type === ResponseType.DataProcessing) {
    return {
      jobId,
      type: job.type,
      status: 'completed',
      progress: 1,
      result: buildDataResult(job.prompt),
    };
  }

  // Fallback (should not happen)
  return {
    jobId,
    type: job.type,
    status: 'completed',
    result: { message: 'Unknown job type completed.' },
  };
}

/**
 * Optional helper — you can call this from tests/dev tools to clear all jobs.
 */
export function resetMockJobs() {
  internalJobs.clear();
}

// =======================
// Internal helpers
// =======================

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Very simple heuristic to choose a response type based on the prompt.
 * You can tweak the keywords if you want different behaviour.
 */
function decideResponseType(prompt: string): ResponseType {
  const lower = prompt.toLowerCase();

  // Image-like queries
  if (
    lower.includes('image') ||
    lower.includes('picture') ||
    lower.includes('photo') ||
    lower.includes('draw') ||
    lower.includes('generate an image')
  ) {
    return ResponseType.ImageGeneration;
  }

  // Data-like queries
  if (
    lower.includes('data') ||
    lower.includes('csv') ||
    lower.includes('table') ||
    lower.includes('analyz') ||
    lower.includes('sum') ||
    lower.includes('average') ||
    lower.includes('stats') ||
    lower.includes('statistics')
  ) {
    return ResponseType.DataProcessing;
  }

  // Default: plain text
  return ResponseType.Text;
}

function buildTextResponse(prompt: string): string {
  if (!prompt) {
    return "Hi! I'm a mocked assistant. Ask me to generate an image or process some data.";
  }

  const lower = prompt.toLowerCase();

  if (lower.includes('hello') || lower.includes('hi')) {
    return 'Hello! 👋 This is a fully mocked assistant response, no real AI involved.';
  }

  if (lower.includes('joke')) {
    return "Here’s a mocked joke: Why don't programmers like nature? It has too many bugs. 🐛";
  }

  return `You said: "${truncate(
    prompt,
    80
  )}". This response is generated locally by the mock API (no real AI).`;
}

/**
 * Creates and registers a job in the in-memory map.
 */
function createJob(type: ResponseType, prompt: string): string {
  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const job: InternalJobState = {
    id: jobId,
    type,
    prompt,
    createdAt: Date.now(),
  };
  internalJobs.set(jobId, job);
  return jobId;
}

/**
 * Fake image result.
 * You can swap out the URL for any placeholder or static asset.
 */
function buildImageResult(prompt: string) {
  // You can randomize URLs or themes if you want; this is enough for UI testing.
  const placeholderUrls = [
    'https://picsum.photos/400/300',
    'https://placebear.com/400/300',
  ];
  const url = placeholderUrls[Math.floor(Math.random() * placeholderUrls.length)];

  return {
    imageUrl: url,
    promptSummary: truncate(prompt, 80),
    note: 'Mocked image generation result (no real AI).',
  };
}

/**
 * Fake data processing that tries to look a bit "smart".
 * It extracts numbers from the prompt and computes some stats,
 * then adds a generic summary.
 */
function buildDataResult(prompt: string) {
  const numbers = extractNumbers(prompt);
  const count = numbers.length;
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  const average = count > 0 ? sum / count : 0;
  const min = count > 0 ? Math.min(...numbers) : null;
  const max = count > 0 ? Math.max(...numbers) : null;

  const summaryLines: string[] = [];

  if (count === 0) {
    summaryLines.push(
      'No explicit numeric values detected in the input, so this is a mocked high-level summary.'
    );
  } else {
    summaryLines.push(
      `Detected ${count} numeric value(s) in the prompt: ${numbers.join(', ')}.`
    );
    summaryLines.push(`Sum: ${sum}`);
    summaryLines.push(`Average: ${round(average, 2)}`);
    summaryLines.push(`Min: ${min}`);
    summaryLines.push(`Max: ${max}`);
  }

  return {
    summary: summaryLines.join(' '),
    stats: {
      count,
      sum,
      average: round(average, 2),
      min,
      max,
    },
    meta: {
      originalPrompt: prompt,
      note: 'Mocked data processing result (no real AI).',
    },
  };
}

function extractNumbers(text: string): number[] {
  const matches = text.match(/-?\d+(\.\d+)?/g);
  if (!matches) return [];
  return matches.map(m => Number(m)).filter(n => !Number.isNaN(n));
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1).trimEnd() + '…';
}

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}
