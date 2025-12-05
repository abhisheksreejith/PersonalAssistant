// src/features/chat/components/MessageInput.tsx
import React, { useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { colors, spacing, radii, typography } from '../../../theme';

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export const MessageInput: React.FC<Props> = ({ onSend, disabled }) => {
  const [value, setValue] = useState('');
  const [inputHeight, setInputHeight] = useState(0);

  const EXPANDED_HEIGHT_THRESHOLD = 96; // reduce radius when taller than this

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleSubmitEditing = () => {
    // On web / mobile, hitting Enter will send (Shift+Enter for newline on web is harder; keep it simple).
    handleSend();
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.inputContainer,
          inputHeight > EXPANDED_HEIGHT_THRESHOLD && styles.inputContainerExpanded,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={setValue}
          style={styles.input}
          placeholder="Type your message…"
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={500}
          onContentSizeChange={e => setInputHeight(e.nativeEvent.contentSize.height)}
          onSubmitEditing={Platform.OS === 'web' ? handleSubmitEditing : undefined}
          blurOnSubmit={Platform.OS === 'web'}
        />
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.sendButton,
          disabled || !value.trim() ? styles.sendButtonDisabled : null,
          pressed && !disabled && value.trim() ? styles.sendButtonPressed : null,
        ]}
        onPress={handleSend}
        disabled={disabled || !value.trim()}
      >
        <Text style={styles.sendLabel}>➤</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'flex-end',
  },
  inputContainer: {
    flex: 1,
    marginRight: spacing.md,
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    overflow: 'hidden',
  },
  inputContainerExpanded: {
    borderRadius: radii.md,
  },
  input: {
    color: colors.textPrimary,
    fontSize: typography.body,
    maxHeight: 120,
  },
  sendButton: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#334155',
  },
  sendButtonPressed: {
    opacity: 0.9,
  },
  sendLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
