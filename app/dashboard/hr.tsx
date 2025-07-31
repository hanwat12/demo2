import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import NotificationBell from '@/components/NotificationBell';

interface User {
  userId: string;
  role: string;
  firstName: string;
  lastName: string;
  email: string;
  _id: string;
}

export default function HRDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const jobs = useQuery(api.jobs.getAllJobs);
  const shortlistedCandidates = useQuery(api.candidates.getShortlistedCandidates);
  const selectedCandidates = useQuery(api.candidates.getSelectedCandidates);
  const onHoldCandidates = useQuery(api.candidates.getOnHoldCandidates);
  const rejectedCandidates = useQuery(api.candidates.getRejectedCandidates);
  const queries = useQuery(
    api.queries.getQueriesForUser,
    user?._id ? { userId: user._id as any } : 'skip'
  );

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.role !== 'hr') {
          Alert.alert('Access Denied', 'You do not have permission to access this dashboard');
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
        title="HR Dashboard"
        showMenu={true}
        onMenuPress={() => setSidebarVisible(true)}
        rightComponent={
          user ? (
            <NotificationBell
              userId={user._id}
              onPress={() => {
                // Navigate to notifications page
                router.push('/notifications' as any);
              }}
            />
          ) : null
        }
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={styles.userRole}>HR DASHBOARD</Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/jobs/list')}>
            <View style={styles.statIconContainer}>
              <Ionicons name="briefcase" size={24} color="#3B82F6" />
            </View>
            <Text style={styles.statNumber}>{jobs?.length || 0}</Text>
            <Text style={styles.statLabel}>Available Jobs</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/interviews/list')}>
            <View style={styles.statIconContainer}>
              <Ionicons name="people" size={24} color="#F59E0B" />
            </View>
            <Text style={styles.statNumber}>{shortlistedCandidates?.length || 0}</Text>
            <Text style={styles.statLabel}>Shortlisted</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/candidates/detail?id=${candidate._id}')}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="checkmark-circle" size={24} color="#22C55E" />
            </View>
            <Text style={styles.statNumber}>{selectedCandidates?.length || 0}</Text>
            <Text style={styles.statLabel}>Selected</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/candidates/onHold')}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="time-outline" size={24} color="#FBBF24" />
            </View>
            <Text style={styles.statNumber}>{onHoldCandidates?.length || 0}</Text>
            <Text style={styles.statLabel}>On-Hold</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/candidates/rejected')}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="close-circle" size={24} color="#EF4444" />
            </View>
            <Text style={styles.statNumber}>{rejectedCandidates?.length || 0}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/queries/list')}>
            <View style={styles.statIconContainer}>
              <Ionicons name="chatbubble" size={24} color="#8B5CF6" />
            </View>
            <Text style={styles.statNumber}>
              {queries?.filter((q: any) => !q.isOwner)?.length || 0}
            </Text>
            <Text style={styles.statLabel}>Queries</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/jobs/list')}>
              <Ionicons name="list" size={32} color="#3B82F6" />
              <Text style={styles.actionText}>View Jobs</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/candidates/upload')}
            >
              <Ionicons name="cloud-upload" size={32} color="#10B981" />
              <Text style={styles.actionText}>Upload Candidate</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/interviews/confirmation')}
            >
              <Ionicons name="checkmark-circle" size={32} color="#F59E0B" />
              <Text style={styles.actionText}>Shortlisted</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/queries/list')}
            >
              <Ionicons name="chatbubble-outline" size={32} color="#8B5CF6" />
              <Text style={styles.actionText}>View Queries</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/interviews/confirmation' as any)}
            >
              <Ionicons name="calendar-outline" size={32} color="#F59E0B" />
              <Text style={styles.actionText}>Interviews</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/candidates/sections' as any)}
            >
              <Ionicons name="people-outline" size={32} color="#8B5CF6" />
              <Text style={styles.actionText}>Candidate Sections</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Jobs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Jobs</Text>
          {jobs?.slice(0, 3).map((job) => (
            <View style={styles.jobCard} key={job._id}>
              <Text style={styles.jobTitle}>{job.title}</Text>
              <Text style={styles.jobRole}>{job.role}</Text>
              <Text style={styles.jobLocation}>{job.location}</Text>
              <Text style={styles.jobDate}>Posted: {new Date(job.createdAt).toDateString()}</Text>
            </View>
          ))}
        </View>

        {/* Shortlisted Candidates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle} onPress={() => router.push('/candidates/list')}>
            Recent Shortlisted Candidates
          </Text>
          {shortlistedCandidates?.slice(0, 3).map((candidate) => (
            <TouchableOpacity
              key={candidate._id}
              style={styles.candidateCard}
              onPress={() => router.push('/candidates/shortlisted')}
            >
              <Text style={styles.candidateName}>{candidate.name}</Text>
              <Text style={styles.candidateEmail}>{candidate.email}</Text>
              <Text style={styles.candidateJob}>Job: {candidate.jobTitle}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>SHORTLISTED</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* On-Hold Candidates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle} onPress={() => router.push('/candidates/onHold')}>
            Recent On-Hold Candidates
          </Text>
          {onHoldCandidates?.slice(0, 3).map((candidate) => (
            <TouchableOpacity
              key={candidate._id}
              style={styles.candidateCard}
              onPress={() => router.push('/candidates/onHold')}
            >
              <Text style={styles.candidateName}>{candidate.name}</Text>
              <Text style={styles.candidateEmail}>{candidate.email}</Text>
              <Text style={styles.candidateJob}>Job: {candidate.jobTitle}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>ON-HOLD</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Rejected Candidates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle} onPress={() => router.push('/candidates/rejected')}>
            Recent Rejected Candidates
          </Text>
          {rejectedCandidates?.slice(0, 3).map((candidate) => (
            <TouchableOpacity
              key={candidate._id}
              style={styles.candidateCard}
              onPress={() => router.push('/candidates/rejected')}
            >
              <Text style={styles.candidateName}>{candidate.name}</Text>
              <Text style={styles.candidateEmail}>{candidate.email}</Text>
              <Text style={styles.candidateJob}>Job: {candidate.jobTitle}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>REJECTED</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Sidebar visible={sidebarVisible} onClose={() => setSidebarVisible(false)} user={user} />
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
  scrollView: {
    flex: 1,
  },
  welcomeSection: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  greeting: {
    fontSize: 16,
    color: '#6B7280',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 4,
  },
  userRole: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
    textAlign: 'center',
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  jobTitle: {
    fontSize: 16,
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
    marginBottom: 2,
  },
  jobDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  candidateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  candidateName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  candidateEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  candidateJob: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  statusBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
});
