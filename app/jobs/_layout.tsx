import { Stack } from 'expo-router';
import React from 'react';

export default function JobsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="create" />
      <Stack.Screen name="list" />
      <Stack.Screen name="edit/[id]" />
    </Stack>
  );
}
