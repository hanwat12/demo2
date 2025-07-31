import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

export default function QueryListScreen() {
  const [user, setUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedQuery, setSelectedQuery] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const queries = useQuery(
    api.queries.getQueriesForUser,
    user && user._id ? { userId: user._id as any } : 'skip'
  );
  const queryReplies = useQuery(
    api.queries.getQueryReplies,
    selectedQuery ? { queryId: selectedQuery._id } : 'skip'
  );
  const replyToQuery = useMutation(api.queries.replyToQuery);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      } else {
        router.replace('/auth/login');
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      router.replace('/auth/login');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleReply = async () => {
    if (!replyMessage.trim()) {
      Alert.alert('Error', 'Please enter a reply message');
      return;
    }

    setLoading(true);
    try {
      await replyToQuery({
        queryId: selectedQuery._id,
        senderId: user._id as any,
        message: replyMessage.trim(),
        senderRole: user.role,
      });

      setReplyMessage('');
      Alert.alert('Success', 'Reply sent successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send reply');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  if (!user) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (selectedQuery) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedQuery(null)}>
            <Ionicons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Query Chat</Text>
        </View>

        <ScrollView style={styles.chatContainer}>
          {/* Original Query */}
          <View style={styles.messageContainer}>
            <View style={[styles.messageBubble, styles.queryBubble]}>
              <Text style={styles.messageSubject}>{selectedQuery.subject}</Text>
              <Text style={styles.messageText}>{selectedQuery.message}</Text>
              <Text style={styles.messageTime}>
                {formatDate(selectedQuery.createdAt)} - {selectedQuery.senderRole.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Replies */}
          {queryReplies?.map((reply: any) => (
            <View key={reply._id} style={styles.messageContainer}>
              <View
                style={[
                  styles.messageBubble,
                  reply.senderRole === user.role ? styles.myMessage : styles.otherMessage,
                ]}
              >
                <Text style={styles.messageText}>{reply.message}</Text>
                <Text style={styles.messageTime}>
                  {formatDate(reply.createdAt)} - {reply.senderRole.toUpperCase()}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Reply Input */}
        <View style={styles.replyContainer}>
          <TextInput
            style={styles.replyInput}
            value={replyMessage}
            onChangeText={setReplyMessage}
            placeholder="Type your reply..."
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, loading && styles.disabledButton]}
            onPress={handleReply}
            disabled={loading}
          >
            <Ionicons name="send" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Queries</Text>
        <TouchableOpacity onPress={() => router.push('/queries/create' as any)}>
          <Ionicons name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {queries?.map((query: any) => (
          <TouchableOpacity
            key={query._id}
            style={styles.queryCard}
            onPress={() => setSelectedQuery(query)}
          >
            <View style={styles.queryHeader}>
              <Text style={styles.querySubject}>{query.subject}</Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: query.status === 'open' ? '#F59E0B' : '#10B981' },
                ]}
              >
                <Text style={styles.statusText}>{query.status.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.queryMessage} numberOfLines={2}>
              {query.message}
            </Text>
            <View style={styles.queryFooter}>
              <Text style={styles.queryRole}>From: {query.senderRole.toUpperCase()}</Text>
              <Text style={styles.queryDate}>{formatDate(query.createdAt)}</Text>
            </View>
          </TouchableOpacity>
        ))}

        {!queries?.length && (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>No queries yet</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  queryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  queryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  querySubject: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  queryMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  queryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queryRole: {
    fontSize: 12,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  queryDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  chatContainer: {
    flex: 1,
    padding: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 16,
    maxWidth: '80%',
  },
  queryBubble: {
    backgroundColor: '#EBF8FF',
    alignSelf: 'flex-start',
  },
  myMessage: {
    backgroundColor: '#3B82F6',
    alignSelf: 'flex-end',
  },
  otherMessage: {
    backgroundColor: '#F3F4F6',
    alignSelf: 'flex-start',
  },
  messageSubject: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 10,
    color: '#6B7280',
  },
  replyContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    alignItems: 'flex-end',
  },
  replyInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 20,
    padding: 10,
  },
  disabledButton: {
    backgroundColor: '#9CA3AF',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 16,
    textAlign: 'center',
  },
});
