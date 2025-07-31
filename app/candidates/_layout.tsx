import { Stack } from 'expo-router';
import React from 'react';

export default function CandidatesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="list" />
      <Stack.Screen name="detail" />
      <Stack.Screen name="upload" />
      <Stack.Screen name="shortlisted" />
      <Stack.Screen name="selected" />
      <Stack.Screen name="rejected" />
      <Stack.Screen name="onHold" />
      <Stack.Screen name="offerLetter" />
      <Stack.Screen name="documentParsing" />
      <Stack.Screen name="sections" />
    </Stack>
  );
}
