// src/features/chat/hooks/usePolling.ts
import { useEffect, useRef } from 'react';
import { pollJob, postChat, ResponseType } from '../../../api/mockAsssistantApi';
import { ChatAction } from '../state/chatReducer';
import { ChatState } from '../state/chatTypes';

export function usePolling(state: ChatState, dispatch: React.Dispatch<ChatAction>) {
  const timersRef = useRef<Record<string, NodeJS.Timeout>>({});

  useEffect(() => {
    Object.values(state.activeJobs).forEach(job => {
      const alreadyPolling = timersRef.current[job.id];

      if (
        (job.status === 'pending' || job.status === 'in_progress') &&
        !alreadyPolling
      ) {
        const intervalId = setInterval(async () => {
          try {
            const res = await pollJob(job.id);

            if (res.status === 'pending' || res.status === 'in_progress') {
              dispatch({
                type: 'UPDATE_JOB',
                jobId: job.id,
                updates: { status: res.status, progress: res.progress },
              });

              dispatch({
                type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
                jobId: job.id,
                updates: {
                  status: res.status,
                  placeholder:
                    res.progress != null
                      ? `Processing… ${Math.round((res.progress ?? 0) * 100)}%`
                      : 'Processing…',
                },
              });
              return;
            }

            // completed or failed
            clearInterval(intervalId);
            delete timersRef.current[job.id];

            if (res.status === 'completed') {
              dispatch({
                type: 'UPDATE_JOB',
                jobId: job.id,
                updates: {
                  status: 'completed',
                  result: res.result,
                  progress: res.progress ?? 1,
                },
              });

              const updates: any = {
                status: 'completed',
                placeholder: undefined,
              };

              if (res.result?.imageUrl) {
                updates.imageUrl = res.result.imageUrl;
              } else if (res.result) {
                updates.data = res.result;
              }

              dispatch({
                type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
                jobId: job.id,
                updates,
              });
            } else {
              const isNotFound =
                (res.error || '').toLowerCase().includes('job not found');

              // Restart-recovery: backend forgot about the job; recreate using stored prompt
              if (isNotFound) {
                const originalPrompt = state.activeJobs[job.id]?.prompt;
                if (originalPrompt) {
                  try {
                    const resp = await postChat(originalPrompt);
                    if (resp.type === ResponseType.Text) {
                      // Edge: if type resolves to text, finalize the message as text
                      dispatch({
                        type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
                        jobId: job.id,
                        updates: {
                          status: 'completed',
                          placeholder: undefined,
                          content: resp.content,
                        },
                      });
                      dispatch({ type: 'REMOVE_JOB', jobId: job.id });
                      return;
                    }
                    const newJobId = resp.jobIds?.[0];
                    if (newJobId) {
                      dispatch({
                        type: 'ADD_JOB',
                        job: {
                          id: newJobId,
                          type: resp.type,
                          status: 'pending',
                          progress: resp.type === ResponseType.DataProcessing ? 0 : undefined,
                          prompt: originalPrompt,
                        },
                      });
                      dispatch({
                        type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
                        jobId: job.id,
                        updates: {
                          jobId: newJobId,
                          status: 'pending',
                          placeholder:
                            resp.type === ResponseType.ImageGeneration
                              ? 'Generating image…'
                              : 'Processing your data…',
                        },
                      });
                      dispatch({ type: 'REMOVE_JOB', jobId: job.id });
                      // New job will be picked up by the next polling tick
                      return;
                    }
                  } catch {
                    // fall through to failed handling
                  }
                }
              }

              // Failed path (includes not found without prompt to recover)
              dispatch({
                type: 'UPDATE_JOB',
                jobId: job.id,
                updates: { status: 'failed', error: res.error },
              });
              dispatch({
                type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
                jobId: job.id,
                updates: {
                  status: 'failed',
                  placeholder: res.error ?? 'Job failed. Please try again.',
                },
              });
            }
          } catch (e: any) {
            clearInterval(intervalId);
            delete timersRef.current[job.id];

            // Mark job as failed to ensure UI recovers (send enabled, header clears)
            dispatch({
              type: 'UPDATE_JOB',
              jobId: job.id,
              updates: { status: 'failed', error: 'Network error while polling.' },
            });
            dispatch({
              type: 'ATTACH_JOB_RESULT_TO_MESSAGE',
              jobId: job.id,
              updates: {
                status: 'failed',
                placeholder: 'Network error while polling.',
              },
            });
          }
        }, 2500);

        timersRef.current[job.id] = intervalId;
      }
    });

    return () => {
      Object.values(timersRef.current).forEach(clearInterval);
      timersRef.current = {};
    };
  }, [state.activeJobs, dispatch]);
}
