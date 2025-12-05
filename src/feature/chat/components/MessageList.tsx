// src/features/chat/components/MessageList.tsx
import React, { useRef, useEffect } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { ChatMessage } from '../state/chatTypes';
import { MessageBubble } from './MessageBubble';
import { spacing } from '../../../theme';

interface Props {
  messages: ChatMessage[];
}

export const MessageList: React.FC<Props> = ({ messages }) => {
  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (listRef.current && messages.length > 0) {
      listRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  return (
    <FlatList
      ref={listRef}
      data={messages}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <MessageBubble message={item} />}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
});
