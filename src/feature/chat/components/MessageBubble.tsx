// src/features/chat/components/MessageBubble.tsx
import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import { ChatMessage } from '../state/chatTypes';
import { colors, spacing, radii, shadow, typography } from '../../../theme';

interface Props {
  message: ChatMessage;
}

export const MessageBubble: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';

  const containerStyle: ViewStyle[] = [
    styles.container,
    isUser ? styles.userContainer : styles.assistantContainer,
  ];

  const bubbleStyle: ViewStyle[] = [
    styles.bubble,
    isUser ? styles.userBubble : styles.assistantBubble,
  ];

  const textStyle: TextStyle[] = [
    styles.text,
    isUser ? styles.userText : styles.assistantText,
  ];

  const statusText =
    message.status === 'pending'
      ? 'Pending…'
      : message.status === 'in_progress'
      ? 'In progress…'
      : message.status === 'failed'
      ? 'Failed'
      : undefined;

  return (
    <View style={containerStyle}>
      <View style={bubbleStyle}>
        {/* Text messages */}
        {message.kind === 'text' && !!message.content && (
          <Text style={textStyle}>{message.content}</Text>
        )}

        {/* Image generation messages */}
        {message.kind === 'image' && (
          <View style={styles.block}>
            {message.status !== 'completed' && (
              <Text style={styles.placeholder}>
                {message.placeholder ?? 'Generating image…'}
              </Text>
            )}

            {message.status === 'completed' && message.imageUrl && (
              <Image
                source={{ uri: message.imageUrl }}
                style={styles.image}
                resizeMode="cover"
              />
            )}

            {statusText && message.status !== 'completed' && (
              <Text style={styles.statusText}>{statusText}</Text>
            )}
          </View>
        )}

        {/* Data processing messages */}
        {message.kind === 'data' && (
          <View style={styles.block}>
            {message.status !== 'completed' && (
              <Text style={styles.placeholder}>
                {message.placeholder ?? 'Processing data…'}
              </Text>
            )}

            {message.status === 'completed' && message.data && (
              <View style={styles.dataContainer}>
                {/* If data has a summary, show it nicely */}
                {message.data.summary && (
                  <Text style={styles.dataSummary}>
                    {message.data.summary}
                  </Text>
                )}

                {/* Pretty-print whole object as JSON */}
                <Text style={styles.dataCode}>
                  {JSON.stringify(message.data, null, 2)}
                </Text>
              </View>
            )}

            {statusText && message.status !== 'completed' && (
              <Text style={styles.statusText}>{statusText}</Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  assistantContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderColor: 'rgba(255,255,255,0.08)',
    borderBottomRightRadius: radii.sm,
    ...shadow.subtle,
  },
  assistantBubble: {
    backgroundColor: colors.surface2,
    borderColor: colors.border,
    borderBottomLeftRadius: radii.sm,
  },
  text: {
    fontSize: typography.body,
    lineHeight: 21,
  },
  userText: {
    color: '#ffffff',
  },
  assistantText: {
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textMuted,
    fontStyle: 'italic',
    marginBottom: spacing.xs,
  },
  statusText: {
    marginTop: spacing.xs,
    fontSize: typography.small,
    color: colors.textSecondary,
  },
  block: {
    flexDirection: 'column',
  },
  image: {
    width: 240,
    height: 170,
    borderRadius: radii.md,
    marginTop: spacing.xs,
    backgroundColor: '#262f38',
  },
  dataContainer: {
    marginTop: spacing.xs,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    backgroundColor: colors.codeBg,
  },
  dataSummary: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    fontWeight: '500',
  },
  dataCode: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: typography.code,
    color: '#cbd5e1',
  },
});
