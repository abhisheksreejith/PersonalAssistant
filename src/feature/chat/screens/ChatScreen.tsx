// src/features/chat/screens/ChatScreen.tsx
import React, { useReducer, useMemo, useEffect } from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { chatReducer, initialChatState } from "../state/chatReducer";
import { ChatMessage } from "../state/chatTypes";
import { usePolling } from "../hooks/usePolling";
import { postChat, ResponseType } from "../../../api/mockAsssistantApi";
import { MessageList } from "../components/MessageList";
import { MessageInput } from "../components/MessageInput";
import { colors, spacing, radii, shadow, typography } from "../../../theme";
import { loadChatState, saveChatState } from "../state/chatPersistence";
import { SafeAreaView } from 'react-native-safe-area-context';

export function ChatScreen() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  usePolling(state, dispatch);

  // Rehydrate state on mount
  useEffect(() => {
    (async () => {
      const persisted = await loadChatState();
      if (persisted) {
        dispatch({ type: "REHYDRATE", payload: persisted });
      }
    })();
  }, []);

  // Persist on changes to key parts of state
  useEffect(() => {
    saveChatState(state);
  }, [state.messages, state.activeJobs, state.waitingForResponse, state.waitingMessage]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      role: "user",
      kind: "text",
      content: text.trim(),
    };

    dispatch({ type: "SEND_MESSAGE", payload: userMessage });
    dispatch({
      type: "START_REQUEST",
      waitingMessage: "Assistant is thinking…",
    });

    try {
      const response = await postChat(text.trim());

      if (response.type === ResponseType.Text) {
        const assistantMessage: ChatMessage = {
          id: `msg_${Date.now()}_assistant`,
          role: "assistant",
          kind: "text",
          content: response.content,
        };

        dispatch({
          type: "REQUEST_SUCCESS",
          payload: { messages: [assistantMessage] },
        });
        return;
      }

      // image or data job
      const jobId = response.jobIds![0];

      const kind =
        response.type === ResponseType.ImageGeneration ? "image" : "data";

      const placeholderMessage: ChatMessage = {
        id: `msg_${Date.now()}_assistant_job_${jobId}`,
        role: "assistant",
        kind,
        jobId,
        status: "pending",
        placeholder:
          kind === "image" ? "Generating image…" : "Processing your data…",
      };

      dispatch({
        type: "REQUEST_SUCCESS",
        payload: { messages: [placeholderMessage] },
      });

      const jobEntry = {
        id: jobId,
        type: response.type,
        status: "pending" as const,
        progress: kind === "data" ? 0 : undefined,
        prompt: text.trim(),
      };

      dispatch({ type: "ADD_JOB", job: jobEntry });
    } catch (e: any) {
      dispatch({
        type: "REQUEST_ERROR",
        error: e?.message ?? "Something went wrong while sending the message.",
      });
    }
  };

  const subtitle = useMemo(() => {
    const hasActiveJob = Object.values(state.activeJobs).some(
      j => j.status === "pending" || j.status === "in_progress"
    );
    if (state.waitingForResponse && state.waitingMessage) return "Assistant is typing…";
    if (hasActiveJob) return "Processing…";
    return "Online";
  }, [state.waitingForResponse, state.waitingMessage, state.activeJobs]);

  const sendDisabled = useMemo(() => {
    const hasActiveJob = Object.values(state.activeJobs).some(
      j => j.status === "pending" || j.status === "in_progress"
    );
    return state.isLoading || state.waitingForResponse || hasActiveJob;
  }, [state.isLoading, state.waitingForResponse, state.activeJobs]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.backgroundDecor1} />
      <View style={styles.backgroundDecor2} />

      <View style={styles.headerWrapper}>
        <View style={styles.header}>
          <View style={styles.headerAvatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Mock Assistant</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          {state.isLoading ? (
            <ActivityIndicator color={colors.textSecondary} />
          ) : null}
        </View>
      </View>

      {state.error && <Text style={styles.error}>{state.error}</Text>}

      <MessageList messages={state.messages} />

      <MessageInput onSend={handleSend} disabled={sendDisabled} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerWrapper: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  header: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    flexDirection: "row",
    alignItems: "center",
    ...shadow.subtle,
  },
  headerAvatar: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.primaryStrong,
    marginRight: spacing.md,
  },
  title: { color: colors.textPrimary, fontSize: typography.title, fontWeight: "700" },
  subtitle: { color: colors.textMuted, fontSize: typography.small, marginTop: 2 },
  error: {
    color: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  backgroundDecor1: {
    position: "absolute",
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 200,
    backgroundColor: "rgba(14,165,233,0.08)",
  },
  backgroundDecor2: {
    position: "absolute",
    bottom: 120,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 220,
    backgroundColor: "rgba(34,211,238,0.06)",
  },
});
