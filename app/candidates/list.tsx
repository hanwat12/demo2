import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  Platform,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Pdf from 'react-native-pdf';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function CandidateListScreen() {
  const [user, setUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filterByJob, setFilterByJob] = useState<any>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedResumeUrl, setSelectedResumeUrl] = useState<string | null>(null);
  const [selectedResumeFileName, setSelectedResumeFileName] = useState<string | null>(null);
  const [pdfVisible, setPdfVisible] = useState(false);

  const candidates = useQuery(api.candidates.getAllCandidates);
  const jobs = useQuery(api.jobs.getAllJobs);
  const shortlistCandidate = useMutation(api.candidates.shortlistCandidate);
  const shortlistedCandidates = useQuery(api.candidates.getShortlistedCandidates);
  const confirmCandidate = useMutation(api.candidates.confirmCandidate);
  const scheduleInterview = useMutation(api.interviews.scheduleInterview);
  const updateCandidateStatus = useMutation(api.candidates.updateCandidateStatus);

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

  const handleShortlist = async (candidateId: string) => {
    try {
      await shortlistCandidate({
        candidateId: candidateId as any,
        adminId: user.userId as any,
      });
      Alert.alert('Success', 'Candidate shortlisted successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to shortlist candidate');
    }
  };

  const handleConfirm = async (candidateId: string) => {
    try {
      await confirmCandidate({
        candidateId: candidateId as any,
        hrId: user.userId as any,
      });
      Alert.alert('Success', 'Candidate confirmed successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to confirm candidate');
    }
  };

  const handleScheduleInterview = async (candidate: any) => {
    try {
      // Get tomorrow's date as default
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await scheduleInterview({
        candidateId: candidate._id,
        jobId: candidate.jobId,
        hrId: user.userId as any,
        adminId: user.userId as any, // For demo purposes, using same user
        interviewDate: tomorrow.getTime(),
        interviewTime: '10:00 AM',
        location: 'Conference Room A',
        notes: 'Initial technical interview',
        scheduledBy: user.userId as any,
      });
      Alert.alert('Success', 'Interview scheduled successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to schedule interview');
      console.error('Schedule interview error:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'uploaded':
        return '#3B82F6';
      case 'shortlisted':
        return '#F59E0B';
      case 'confirmed':
        return '#10B981';
      case 'selected':
        return '#22C55E'; // green
      case 'rejected':
        return '#EF4444'; // red
      case 'on-hold':
        return '#FBBF24'; // yellow
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'selected':
        return 'checkmark-circle';
      case 'rejected':
        return 'close-circle';
      case 'on-hold':
        return 'time-outline';
      default:
        return null;
    }
  };

  const showStatusAlert = (status: string, candidateName: string) => {
    let title = '';
    let message = '';
    switch (status) {
      case 'selected':
        title = 'Candidate Selected';
        message = `${candidateName} has been selected.`;
        break;
      case 'rejected':
        title = 'Candidate Rejected';
        message = `${candidateName} has been rejected.`;
        break;
      case 'on-hold':
        title = 'Candidate On-Hold';
        message = `${candidateName} is put on hold.`;
        break;
    }
    Alert.alert(title, message);
  };

  const handleUpdateStatus = async (
    candidateId: string,
    status: 'selected' | 'rejected' | 'on-hold',
    candidateName: string
  ) => {
    setUpdatingStatusId(candidateId);
    try {
      await updateCandidateStatus({
        candidateId: candidateId as any,
        status,
        updatedBy: user.userId as any,
      });
      showStatusAlert(status, candidateName);
    } catch (error) {
      Alert.alert('Error', 'Failed to update candidate status');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const filteredCandidates = candidates?.filter(
    (candidate) => !filterByJob || candidate.jobId === filterByJob._id
  );

  const displayCandidates = user?.role === 'hr' ? shortlistedCandidates : filteredCandidates;

  const handleViewResume = (resumeUrl: string | null, fileName: string | null) => {
    if (!resumeUrl) {
      Alert.alert('No Resume', 'resume is not upload');
      return;
    }
    setSelectedResumeUrl(resumeUrl);
    setSelectedResumeFileName(fileName);
    setPdfVisible(true);
  };

  const handleDownloadResume = async () => {
    if (!selectedResumeUrl || !selectedResumeFileName) {
      Alert.alert('No Resume', 'Resume not available');
      return;
    }
    try {
      const fileUri = FileSystem.documentDirectory + selectedResumeFileName;
      const downloadResumable = FileSystem.createDownloadResumable(selectedResumeUrl, fileUri);
      const downloadResult = await downloadResumable.downloadAsync();

      if (downloadResult && downloadResult.uri) {
        if (Platform.OS === 'ios' || Platform.OS === 'android') {
          await Sharing.shareAsync(downloadResult.uri);
        } else {
          Alert.alert('Download Complete', `File downloaded to: ${downloadResult.uri}`);
        }
      } else {
        Alert.alert('Error', 'Failed to download resume');
      }
    } catch (error: unknown) {
      Alert.alert('Error', 'Failed to download resume');
    }
  };

  if (!user) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {user.role === 'hr' ? 'Shortlisted Candidates' : 'All Candidates'}
        </Text>
      </View>

      {user.role === 'admin' && (
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Filter by Job:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.filterChip, !filterByJob && styles.activeFilter]}
              onPress={() => setFilterByJob(null)}
            >
              <Text style={[styles.filterText, !filterByJob && styles.activeFilterText]}>
                All Jobs
              </Text>
            </TouchableOpacity>
            {jobs?.map((job) => (
              <TouchableOpacity
                key={job._id}
                style={[styles.filterChip, filterByJob?._id === job._id && styles.activeFilter]}
                onPress={() => setFilterByJob(job)}
              >
                <Text
                  style={[
                    styles.filterText,
                    filterByJob?._id === job._id && styles.activeFilterText,
                  ]}
                >
                  {job.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {displayCandidates?.map((candidate) => (
          <View key={candidate._id} style={styles.candidateCard}>
            <View style={styles.candidateHeader}>
              <View style={styles.candidateInfo}>
                <Text style={styles.candidateName}>{candidate.name}</Text>
                <Text style={styles.candidateEmail}>{candidate.email}</Text>
                <Text style={styles.candidateDetails}>
                  Experience: {candidate.experience} years
                </Text>
                <Text style={styles.candidateDetails}>
                  Job: {jobs?.find((j) => j._id === candidate.jobId)?.title || 'Unknown Job'}
                </Text>
                <Text style={styles.candidateDetails}>
                  Application Deadline:{' '}
                  {jobs?.find((j) => j._id === candidate.jobId)?.applicationDeadline &&
                  jobs.find((j) => j._id === candidate.jobId)?.applicationDeadline! > 0
                    ? new Date(
                        jobs.find((j) => j._id === candidate.jobId)?.applicationDeadline!
                      ).toLocaleDateString()
                    : 'N/A'}
                </Text>
                <Text style={styles.candidateDetails}>
                  Closing Date:{' '}
                  {jobs?.find((j) => j._id === candidate.jobId)?.closingDate &&
                  jobs.find((j) => j._id === candidate.jobId)?.closingDate! > 0
                    ? new Date(
                        jobs.find((j) => j._id === candidate.jobId)?.closingDate!
                      ).toLocaleDateString()
                    : 'N/A'}
                </Text>
                <Text style={styles.candidateDetails}>Uploaded by: HR User</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(candidate.status || 'uploaded') },
                ]}
              >
                <Text style={styles.statusText}>
                  {(candidate.status || 'uploaded').toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.candidateActions}>
              {user.role === 'admin' && (candidate.status === 'uploaded' || !candidate.status) && (
                <TouchableOpacity
                  style={styles.shortlistButton}
                  onPress={() => handleShortlist(candidate._id)}
                >
                  <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Shortlist</Text>
                </TouchableOpacity>
              )}

              {user.role === 'hr' && candidate.status === 'shortlisted' && (
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={() => handleConfirm(candidate._id)}
                >
                  <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Confirm</Text>
                </TouchableOpacity>
              )}

              {(user.role === 'hr' || user.role === 'admin') &&
                candidate.status === 'confirmed' && (
                  <TouchableOpacity
                    style={styles.scheduleButton}
                    onPress={() =>
                      router.push({
                        pathname: '/interviews/schedule',
                        params: { candidateId: candidate._id },
                      })
                    }
                  >
                    <Ionicons name="calendar" size={16} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>Schedule Interview</Text>
                  </TouchableOpacity>
                )}

              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => handleViewResume(candidate.resumeUrl, candidate.fileName)}
              >
                <Ionicons name="document-text" size={16} color="#3B82F6" />
                <Text style={styles.viewButtonText}>View Resume</Text>
              </TouchableOpacity>
            </View>

            {user.role === 'admin' && (
              <View style={styles.feedbackStatusContainer}>
                {['selected', 'rejected', 'on-hold'].map((statusOption) => {
                  const isActive = candidate.status === statusOption;
                  const iconName = getStatusIcon(statusOption);
                  const color = getStatusColor(statusOption);
                  return (
                    <TouchableOpacity
                      key={statusOption}
                      style={[
                        styles.feedbackButton,
                        isActive && { backgroundColor: color },
                        updatingStatusId === candidate._id && isActive && { opacity: 0.6 },
                      ]}
                      disabled={updatingStatusId === candidate._id}
                      onPress={() =>
                        handleUpdateStatus(candidate._id, statusOption as any, candidate.name)
                      }
                      accessibilityLabel={`${statusOption} status button`}
                      testID={`status-button-${statusOption}`}
                    >
                      {iconName && (
                        <Ionicons
                          name={iconName}
                          size={20}
                          color={isActive ? '#FFFFFF' : color}
                          style={{ marginRight: 6 }}
                        />
                      )}
                      <Text style={[styles.feedbackButtonText, isActive && { color: '#FFFFFF' }]}>
                        {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        ))}

        {!displayCandidates?.length && (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>
              {user.role === 'hr' ? 'No shortlisted candidates yet' : 'No candidates uploaded yet'}
            </Text>
          </View>
        )}

        <Modal
          visible={modalVisible && pdfVisible}
          animationType="slide"
          onRequestClose={() => {
            setModalVisible(false);
            setPdfVisible(false);
          }}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setPdfVisible(false);
                }}
              >
                <Ionicons name="close" size={30} color="#000" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{selectedResumeFileName || 'Resume'}</Text>
              <TouchableOpacity onPress={handleDownloadResume}>
                <Ionicons name="download" size={30} color="#000" />
              </TouchableOpacity>
            </View>
            {selectedResumeUrl ? (
              <Pdf
                source={{ uri: selectedResumeUrl }}
                style={styles.pdf}
                onError={(error) => {
                  Alert.alert('Error', 'Failed to load PDF: ' + (error as any).message);
                }}
              />
            ) : (
              <View style={styles.noPdfContainer}>
                <Text>No resume available</Text>
              </View>
            )}
          </SafeAreaView>
        </Modal>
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
  filterContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  filterChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  activeFilter: {
    backgroundColor: '#3B82F6',
  },
  filterText: {
    fontSize: 14,
    color: '#6B7280',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  candidateCard: {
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
  candidateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  candidateInfo: {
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
  candidateDetails: {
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
  candidateActions: {
    flexDirection: 'row',
    gap: 12,
  },
  shortlistButton: {
    backgroundColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scheduleButton: {
    backgroundColor: '#8B5CF6',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  viewButton: {
    backgroundColor: '#EBF8FF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  viewButtonText: {
    color: '#3B82F6',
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
  feedbackStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 0,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
  },
  feedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    borderRadius: 16,
    paddingHorizontal: 2,
    paddingVertical: 10,
    marginRight: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  feedbackButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  pdf: {
    flex: 1,
    width: '100%',
  },
  noPdfContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
