import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChatState } from './chatTypes';

const STORAGE_KEY = 'chat_state_v1';

type PersistedChatState = Pick<
  ChatState,
  'messages' | 'activeJobs' | 'waitingForResponse' | 'waitingMessage'
> & { savedAt: number };

export async function saveChatState(state: ChatState): Promise<void> {
  try {
    const payload: PersistedChatState = {
      messages: state.messages,
      activeJobs: state.activeJobs,
      waitingForResponse: state.waitingForResponse,
      waitingMessage: state.waitingMessage ?? null,
      savedAt: Date.now(),
    };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Best-effort; ignore
  }
}

export async function loadChatState(): Promise<Partial<ChatState> | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedChatState;

    // Optional: drop very old state (e.g., > 24 hours)
    const twentyFourHoursMs = 24 * 60 * 60 * 1000;
    if (Date.now() - (parsed.savedAt ?? 0) > twentyFourHoursMs) {
      return null;
    }

    return {
      messages: parsed.messages ?? [],
      activeJobs: parsed.activeJobs ?? {},
      waitingForResponse: parsed.waitingForResponse ?? false,
      waitingMessage: parsed.waitingMessage ?? null,
    };
  } catch {
    return null;
  }
}

export async function clearChatState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}


