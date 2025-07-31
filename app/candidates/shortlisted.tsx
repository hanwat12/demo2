import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

export default function ShortlistedCandidatesScreen() {
  const shortlistCandidate = useQuery(api.candidates.getShortlistedCandidates);
  const jobs = useQuery(api.jobs.getAllJobs);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shortlisted Candidates</Text>
      </View>

      <ScrollView style={styles.content}>
        {shortlistCandidate?.map((candidate) => (
          <TouchableOpacity
            key={candidate._id}
            style={styles.candidateCard}
            onPress={() => router.push(`/candidates/detail?id=${candidate._id}`)}
          >
            <Text style={styles.candidateName}>{candidate.name}</Text>
            <Text style={styles.candidateEmail}>{candidate.email}</Text>
            <Text style={styles.candidateDetails}>
              Job: {jobs?.find((j) => j._id === candidate.jobId)?.title || 'Unknown Job'}
            </Text>
            <Text style={styles.candidateDetails}>
              Shortlisted on: {new Date(candidate.uploadedAt).toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        ))}

        {!shortlistCandidate?.length && (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>No shortlisted candidates found.</Text>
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
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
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
