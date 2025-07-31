import { Redirect } from 'expo-router';
import React from 'react';

export default function CandidatesIndex() {
  return <Redirect href="/candidates/list" />;
}
