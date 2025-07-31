import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation } from 'convex/react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Id } from '@/convex/_generated/dataModel';
import { api } from '@/convex/_generated/api';

interface InterviewData {
  _id: string;
  candidateId: string;
  jobId: string;
  hrId: string;
  adminId: string;
  interviewDate: number;
  interviewTime: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  location?: string;
  notes?: string;
  scheduledBy: string;
  confirmedAt?: number;
  createdAt: number;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  interviews?: InterviewData[]; // <-- Make optional
}

interface User {
  userId: string;
  role: 'hr' | 'admin';
  firstName: string;
  lastName: string;
}

export default function InterviewConfirmationScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const interviewsData = useQuery(
    api.interviews.getInterviewsForHR,
    user?.role === 'hr' && user?.userId ? { hrId: user.userId as Id<'users'> } : 'skip'
  );
  const allInterviews = useQuery(
    api.interviews.getAllInterviews,
    user?.role === 'admin' ? {} : undefined
  );
  const confirmInterview = useMutation(api.interviews.confirmInterview);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.role !== 'hr' && parsedUser.role !== 'admin') {
          Alert.alert('Access Denied', 'You do not have permission to access this page');
          router.back();
          return;
        }
        setUser(parsedUser);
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

  const handleConfirmInterview = async (interviewId: string) => {
    if (!user) {
      Alert.alert('Error', 'User not logged in');
      return;
    }
    try {
      const confirmedInterviewId = await confirmInterview({
        interviewId: interviewId as Id<'interviews'>,
        hrId: user.userId as Id<'users'>,
      });
      Alert.alert('Success', 'Interview confirmed successfully!');
      // Find the confirmed interview to get candidateId
      const confirmedInterview = displayInterviews?.find(
        (interview) => interview._id === interviewId
      );
      if (confirmedInterview) {
        router.push({
          pathname: '/interviews/schedule',
          params: { candidateId: confirmedInterview.candidateId },
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to confirm interview');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return '#F59E0B';
      case 'confirmed':
        return '#10B981';
      case 'completed':
        return '#6B7280';
      case 'cancelled':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  if (!user) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const displayInterviews = user?.role === 'admin' ? allInterviews : interviewsData;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {user?.role === 'admin' ? 'All Interviews' : 'Interview Confirmations'}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {displayInterviews?.map((interview) => (
          <View key={interview._id} style={styles.interviewCard}>
            <View style={styles.interviewHeader}>
              <View style={styles.interviewInfo}>
                <Text style={styles.candidateName}>{interview.candidateName}</Text>
                <Text style={styles.candidateEmail}>{interview.candidateEmail}</Text>
                <Text style={styles.jobTitle}>Job: {interview.jobTitle}</Text>
                <Text style={styles.interviewDate}>
                  Date: {new Date(interview.interviewDate).toLocaleDateString()}
                </Text>
                <Text style={styles.interviewTime}>Time: {interview.interviewTime}</Text>
                {interview.location && (
                  <Text style={styles.location}>Location: {interview.location}</Text>
                )}
                {interview.notes && <Text style={styles.notes}>Notes: {interview.notes}</Text>}
                <Text style={styles.scheduledBy}>
                  Scheduled: {new Date(interview.createdAt).toLocaleDateString()}
                </Text>
                {interview.confirmedAt && (
                  <Text style={styles.confirmedAt}>
                    Confirmed: {new Date(interview.confirmedAt).toLocaleDateString()}
                  </Text>
                )}
              </View>
              <View
                style={[styles.statusBadge, { backgroundColor: getStatusColor(interview.status) }]}
              >
                <Text style={styles.statusText}>{interview.status.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.actionContainer}>
              {interview.status === 'scheduled' && user?.role === 'hr' && (
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={() => handleConfirmInterview(interview._id)}
                >
                  <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.confirmButtonText}>Confirm Interview</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.detailsButton}>
                <Ionicons name="information-circle" size={16} color="#3B82F6" />
                <Text style={styles.detailsButtonText}>View Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {!displayInterviews?.length && (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>
              {user?.role === 'admin'
                ? 'No interviews in the system'
                : 'No interviews scheduled yet'}
            </Text>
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
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  interviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  interviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  interviewInfo: {
    flex: 1,
  },
  candidateName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  candidateEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  jobTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  interviewDate: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    marginBottom: 2,
  },
  interviewTime: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    marginBottom: 2,
  },
  location: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  notes: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  confirmButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
  },
  detailsButton: {
    backgroundColor: '#EBF8FF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
  },
  detailsButtonText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  scheduledBy: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  confirmedAt: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    marginBottom: 2,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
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
