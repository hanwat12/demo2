import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Id } from '@/convex/_generated/dataModel';

export default function DocumentParsingScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const candidateId = Array.isArray(params.candidateId)
    ? params.candidateId[0]
    : params.candidateId;

  const candidate = useQuery(api.candidates.getCandidateById, {
    candidateId: candidateId as Id<'candidates'>,
  });

  if (!candidate) {
    return (
      <View style={styles.loading}>
        <Text>Loading candidate data for document parsing...</Text>
      </View>
    );
  }

  const handleProceedToOfferLetter = () => {
    router.push({
      pathname: '/candidates/selected',
      params: { candidateId: candidateId as string },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Document Parsing for {candidate.name}</Text>
      <Text style={styles.instructions}>
        Here you can implement document parsing features for the candidate.
      </Text>

      <TouchableOpacity style={styles.proceedButton} onPress={handleProceedToOfferLetter}>
        <Text style={styles.proceedButtonText}>Proceed to Offer Letter</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1F2937',
  },
  instructions: {
    fontSize: 16,
    marginBottom: 24,
    color: '#374151',
  },
  proceedButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  proceedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
