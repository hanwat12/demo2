import { Stack } from 'expo-router';
import React from 'react';

export default function InterviewsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="confirmation" />
      <Stack.Screen name="schedule" />
      <Stack.Screen name="list" />
      <Stack.Screen name="detail" />
    </Stack>
  );
}
