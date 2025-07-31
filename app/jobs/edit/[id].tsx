import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '@/components/Header';

export default function EditJobScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const jobId = params.id;

  // Convert jobId string to Id<'jobs'> type using any cast
  const jobIdTyped = jobId as any;

  const job = useQuery(api.jobs.getJobById, { jobId: jobIdTyped });
  const updateJob = useMutation(api.jobs.updateJob);

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [department, setDepartment] = useState('');
  const [experienceRequired, setExperienceRequired] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (job) {
      setTitle(job.title || '');
      setLocation(job.location || '');
      setDepartment(job.department || '');
      setExperienceRequired(job.experienceRequired?.toString() || '');
      setSalaryMin(job.salaryMin?.toString() || '');
      setSalaryMax(job.salaryMax?.toString() || '');
      setCurrency(job.currency || 'INR');
      setRequiredSkills(job.requiredSkills?.join(', ') || '');
      setDescription(job.description || '');
    }
  }, [job]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Title is required');
      return;
    }
    try {
      await updateJob({
        jobId: jobIdTyped,
        title,
        location,
        department,
        experienceRequired: Number(experienceRequired),
        salaryMin: Number(salaryMin),
        salaryMax: Number(salaryMax),
        requiredSkills: requiredSkills.split(',').map((s) => s.trim()),
        description,
        currency,
      });
      Alert.alert('Success', 'Job updated successfully');
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to update job');
    }
  };

  if (!job) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading job data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Edit Job" showBack={true} />
      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.formGroup}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Job Title"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Job Description"
            multiline
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="Location"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Department</Text>
          <TextInput
            style={styles.input}
            value={department}
            onChangeText={setDepartment}
            placeholder="Department"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Experience Required (years)</Text>
          <TextInput
            style={styles.input}
            value={experienceRequired}
            onChangeText={setExperienceRequired}
            placeholder="Experience Required"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Salary Min</Text>
          <TextInput
            style={styles.input}
            value={salaryMin}
            onChangeText={setSalaryMin}
            placeholder="Minimum Salary"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Salary Max</Text>
          <TextInput
            style={styles.input}
            value={salaryMax}
            onChangeText={setSalaryMax}
            placeholder="Maximum Salary"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Currency</Text>
          <TextInput
            style={styles.input}
            value={currency}
            onChangeText={setCurrency}
            placeholder="Currency (e.g. INR)"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Required Skills (comma separated)</Text>
          <TextInput
            style={styles.input}
            value={requiredSkills}
            onChangeText={setRequiredSkills}
            placeholder="Required Skills"
          />
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save</Text>
        </TouchableOpacity>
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
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D1D5DB',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
