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
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Header from '@/components/Header';

interface User {
  userId: string;
  role: string;
  firstName: string;
  lastName: string;
  email: string;
}

export default function JobListScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const jobs = useQuery(api.jobs.getAllJobs);
  const updateJob = useMutation(api.jobs.updateJob);
  const deleteJob = useMutation(api.jobs.deleteJob);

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

  const handleUpdateJobStatus = async (jobId: string, status: string) => {
    try {
      await updateJob({ jobId: jobId as any, status });
      Alert.alert('Success', `Job ${status} successfully!`);
    } catch (error) {
      Alert.alert('Error', `Failed to ${status} job`);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    Alert.alert('Delete Job', 'Are you sure you want to delete this job?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteJob({ jobId: jobId as any });
            Alert.alert('Success', 'Job deleted successfully!');
          } catch (error) {
            Alert.alert('Error', 'Failed to delete job');
          }
        },
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#10B981';
      case 'inactive':
        return '#EF4444';
      case 'draft':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const formatSalary = (min: number, max: number, currency = 'INR') => {
    const symbol = currency === 'INR' ? '₹' : '$';
    if (currency === 'INR') {
      return `${symbol}${(min / 100000).toFixed(1)}L - ${symbol}${(max / 100000).toFixed(1)}L`;
    }
    return `${symbol}${min.toLocaleString()} - ${symbol}${max.toLocaleString()}`;
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="Jobs"
        showBack={true}
        rightComponent={
          user.role === 'admin' ? (
            <TouchableOpacity
              onPress={() => router.push('/jobs/create' as any)}
              style={styles.createButton}
            >
              <Ionicons name="add" size={24} color="#3B82F6" />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {jobs?.map((job) => (
          <View key={job._id} style={styles.jobCard}>
            <View style={styles.jobHeader}>
              <View style={styles.jobInfo}>
                <Text style={styles.jobTitle}>{job.title}</Text>
                <Text style={styles.jobRole}>{job.role}</Text>
                <Text style={styles.jobLocation}>{job.location}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(job.status || 'active') },
                ]}
              >
                <Text style={styles.statusText}>{(job.status || 'active').toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.jobDetails}>
              {user.role === 'admin' && job.status === 'active' && (
                <TouchableOpacity
                  style={styles.inactiveButton}
                  onPress={() => handleUpdateJobStatus(job._id, 'inactive')}
                >
                  <Ionicons name="pause" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Deactivate</Text>
                </TouchableOpacity>
              )}

              {user.role === 'admin' && job.status === 'inactive' && (
                <TouchableOpacity
                  style={styles.activeButton}
                  onPress={() => handleUpdateJobStatus(job._id, 'active')}
                >
                  <Ionicons name="play" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Activate</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.detailText}>Department: {job.department || 'Not specified'}</Text>

              <Text style={styles.detailText}>Experience: {job.experienceRequired || 0} years</Text>

              {job.salaryMin && job.salaryMax && (
                <Text style={styles.salaryText}>
                  Salary: {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                </Text>
              )}

              {job.requiredSkills && job.requiredSkills.length > 0 && (
                <View style={styles.skillsContainer}>
                  {job.requiredSkills.slice(0, 3).map((skill: string, index: number) => (
                    <View key={index} style={styles.skillChip}>
                      <Text style={styles.skillText}>{skill}</Text>
                    </View>
                  ))}
                  {job.requiredSkills.length > 3 && (
                    <Text style={styles.moreSkills}>+{job.requiredSkills.length - 3} more</Text>
                  )}
                </View>
              )}
            </View>

            {user.role === 'admin' && (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => router.push(`/jobs/edit/${job._id}` as any)}
                >
                  <Ionicons name="pencil" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Edit</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}

        {!jobs?.length && (
          <View style={styles.emptyState}>
            <Ionicons name="briefcase-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>No jobs available</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  createButton: {
    padding: 8,
  },
  jobCard: {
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
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  jobRole: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  jobLocation: {
    fontSize: 14,
    color: '#6B7280',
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
  jobDetails: {
    marginBottom: 16,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  salaryText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
    marginBottom: 8,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  skillChip: {
    backgroundColor: '#EBF8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  skillText: {
    fontSize: 12,
    color: '#3B82F6',
  },
  moreSkills: {
    fontSize: 12,
    color: '#6B7280',
    alignSelf: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  editButton: {
    backgroundColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  activeButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  inactiveButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  actionButtonText: {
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
