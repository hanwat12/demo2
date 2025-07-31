import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

function CandidateDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  const candidateId =
    typeof id === 'string'
      ? (id as Id<'candidates'>)
      : Array.isArray(id)
        ? (id[0] as Id<'candidates'>)
        : undefined;

  const candidate = useQuery(
    api.candidates.getCandidateById,
    candidateId ? { candidateId } : 'skip'
  );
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

  const handleStatusUpdate = async (status: 'selected' | 'rejected' | 'on-hold') => {
    if (!candidateId || !user) return;

    try {
      await updateCandidateStatus({
        candidateId,
        status,
        updatedBy: user.userId as any,
      });

      Alert.alert('Success', `Candidate has been ${status}!`);

      // Navigate to appropriate page based on status
      if (status === 'selected') {
        router.push('/candidates/selected');
      } else if (status === 'rejected') {
        router.push('/candidates/rejected');
      } else if (status === 'on-hold') {
        router.push('/candidates/onHold');
      }
    } catch (error) {
      Alert.alert('Error', `Failed to update candidate status to ${status}`);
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
        return '#22C55E';
      case 'rejected':
        return '#EF4444';
      case 'on-hold':
        return '#FBBF24';
      default:
        return '#6B7280';
    }
  };

  if (!candidateId) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Candidate ID is missing.</Text>
      </View>
    );
  }

  if (!candidate || !user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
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
        <Text style={styles.headerTitle}>Candidate Details</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.candidateCard}>
          <View style={styles.candidateHeader}>
            <View style={styles.candidateInfo}>
              <Text style={styles.candidateName}>{candidate.name}</Text>
              <Text style={styles.candidateEmail}>{candidate.email}</Text>
              <Text style={styles.candidateDetails}>Experience: {candidate.experience} years</Text>
              <Text style={styles.candidateDetails}>Job: {candidate.jobTitle}</Text>
              <Text style={styles.candidateDetails}>Uploaded by: {candidate.uploaderName}</Text>
              <Text style={styles.candidateDetails}>
                Uploaded at: {new Date(candidate.uploadedAt).toLocaleDateString()}
              </Text>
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

          {/* Resume Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resume</Text>
            <TouchableOpacity style={styles.resumeButton}>
              <Ionicons name="document-text" size={20} color="#3B82F6" />
              <Text style={styles.resumeButtonText}>{candidate.fileName || 'View Resume'}</Text>
            </TouchableOpacity>
          </View>

          {/* Admin Actions */}
          {user.role === 'admin' && (
            <View style={styles.adminActions}>
              <Text style={styles.sectionTitle}>Update Status</Text>
              <View style={styles.statusButtons}>
                <TouchableOpacity
                  style={[styles.statusButton, styles.selectedButton]}
                  onPress={() => handleStatusUpdate('selected')}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.statusButtonText}>Select</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.statusButton, styles.rejectedButton]}
                  onPress={() => handleStatusUpdate('rejected')}
                >
                  <Ionicons name="close-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.statusButtonText}>Reject</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.statusButton, styles.onHoldButton]}
                  onPress={() => handleStatusUpdate('on-hold')}
                >
                  <Ionicons name="time-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.statusButtonText}>On Hold</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Offer Letter Button for Selected Candidates */}
          {user.role === 'admin' && candidate.status === 'selected' && (
            <View style={styles.offerSection}>
              <TouchableOpacity
                style={styles.offerButton}
                onPress={() => router.push(`/candidates/offerLetter?id=${candidate._id}`)}
              >
                <Ionicons name="document-text" size={20} color="#FFFFFF" />
                <Text style={styles.offerButtonText}>Generate Offer Letter</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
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
  candidateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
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
    marginBottom: 24,
  },
  candidateInfo: {
    flex: 1,
  },
  candidateName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  candidateEmail: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
  },
  candidateDetails: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  resumeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF8FF',
    padding: 12,
    borderRadius: 8,
  },
  resumeButtonText: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  adminActions: {
    marginBottom: 24,
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  statusButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  selectedButton: {
    backgroundColor: '#22C55E',
  },
  rejectedButton: {
    backgroundColor: '#EF4444',
  },
  onHoldButton: {
    backgroundColor: '#FBBF24',
  },
  statusButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  offerSection: {
    marginTop: 16,
  },
  offerButton: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
  },
  offerButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default CandidateDetailScreen;
