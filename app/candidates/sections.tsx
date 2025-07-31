import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

interface User {
  userId: string;
  role: string;
  firstName: string;
  lastName: string;
  email: string;
  _id: string;
}

function CandidateSectionsScreen() {
  const [user, setUser] = useState<User | null>(null);

  const allCandidates = useQuery(api.candidates.getAllCandidates);
  const shortlistedCandidates = useQuery(api.candidates.getShortlistedCandidates);
  const selectedCandidates = useQuery(api.candidates.getSelectedCandidates);
  const onHoldCandidates = useQuery(api.candidates.getOnHoldCandidates);
  const rejectedCandidates = useQuery(api.candidates.getRejectedCandidates);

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

  if (!user) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const sections = [
    {
      title: 'All Candidates',
      count: allCandidates?.length || 0,
      icon: 'people',
      color: '#3B82F6',
      route: '/candidates/list',
    },
    {
      title: 'Shortlisted',
      count: shortlistedCandidates?.length || 0,
      icon: 'checkmark-circle',
      color: '#F59E0B',
      route: '/candidates/shortlisted',
    },
    {
      title: 'Selected',
      count: selectedCandidates?.length || 0,
      icon: 'checkmark-done',
      color: '#10B981',
      route: '/candidates/selected',
    },
    {
      title: 'On Hold',
      count: onHoldCandidates?.length || 0,
      icon: 'time',
      color: '#FBBF24',
      route: '/candidates/onHold',
    },
    {
      title: 'Rejected',
      count: rejectedCandidates?.length || 0,
      icon: 'close-circle',
      color: '#EF4444',
      route: '/candidates/rejected',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Candidate Sections</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.sectionsContainer}>
          {sections.map((section, index) => (
            <TouchableOpacity
              key={index}
              style={styles.sectionCard}
              onPress={() => router.push(section.route as any)}
            >
              <View style={[styles.iconContainer, { backgroundColor: `${section.color}20` }]}>
                <Ionicons name={section.icon as any} size={32} color={section.color} />
              </View>
              <View style={styles.sectionInfo}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.sectionCount}>{section.count} candidates</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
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
  sectionsContainer: {
    gap: 12,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  sectionInfo: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  sectionCount: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default CandidateSectionsScreen;
