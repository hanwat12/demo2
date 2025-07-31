import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as MailComposer from 'expo-mail-composer';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import React from 'react';

interface CandidateInfo {
  name: string;
  email: string;
  mobile: string;
  address: string;
  ctc: string;
  finalSalary: string;
  position: string;
  joiningDate: string;
  department: string;
}

export default function OfferLetterScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [generatedPdfUri, setGeneratedPdfUri] = useState<string | null>(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [candidateInfo, setCandidateInfo] = useState<CandidateInfo>({
    name: '',
    email: '',
    mobile: '',
    address: '',
    ctc: '',
    finalSalary: '',
    position: '',
    joiningDate: '',
    department: '',
  });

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
  const job = useQuery(api.jobs.getJobById, candidate?.jobId ? { jobId: candidate.jobId } : 'skip');

  const updateCandidateDetails = useMutation(api.candidates.updateCandidateDetails);
  const saveOfferLetter = useMutation(api.candidates.saveOfferLetter);

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (candidate && job) {
      setCandidateInfo({
        name: candidate.name || '',
        email: candidate.email || '',
        mobile: candidate.mobile || '',
        address: candidate.address || '',
        ctc: candidate.ctc || '80000',
        finalSalary: candidate.finalSalary || '75000',
        position: job.title || '',
        joiningDate: getDefaultJoiningDate(),
        department: job.department || 'Technology',
      });
    }
  }, [candidate, job]);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        if (parsedUser.role !== 'admin') {
          Alert.alert('Access Denied', 'Only Admin can generate offer letters');
          router.back();
          return;
        }
        setUser(parsedUser);
      } else {
        router.replace('/auth/login');
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      router.replace('/auth/login');
    }
  };

  const getDefaultJoiningDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 14); // 2 weeks from now
    return date.toISOString().split('T')[0];
  };

  const handleSaveDetails = async () => {
    try {
      if (!candidateId) return;

      await updateCandidateDetails({
        candidateId,
        details: {
          ...candidateInfo,
          position: candidateInfo.position,
          joiningDate: candidateInfo.joiningDate,
          department: candidateInfo.department,
        },
        updatedBy: user.userId,
      });

      setIsEditing(false);
      Alert.alert('Success', 'Candidate details updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update candidate details');
    }
  };

  const generateOfferLetterHTML = () => {
    const currentDate = new Date().toLocaleDateString();
    const joiningDate = new Date(candidateInfo.joiningDate).toLocaleDateString();

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Offer Letter - ${candidateInfo.name}</title>
        <style>
            body {
                font-family: 'Arial', sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 40px 20px;
                background-color: #ffffff;
            }
            .header {
                text-align: center;
                border-bottom: 3px solid #3B82F6;
                padding-bottom: 30px;
                margin-bottom: 40px;
            }
            .company-logo {
                width: 80px;
                height: 80px;
                background: linear-gradient(135deg, #3B82F6, #1D4ED8);
                border-radius: 50%;
                margin: 0 auto 20px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 32px;
                font-weight: bold;
            }
            .company-name {
                font-size: 32px;
                font-weight: bold;
                color: #3B82F6;
                margin-bottom: 10px;
                letter-spacing: -0.5px;
            }
            .company-tagline {
                font-size: 14px;
                color: #6B7280;
                font-style: italic;
            }
            .company-details {
                font-size: 14px;
                color: #4B5563;
                margin-top: 15px;
            }
            .letter-title {
                font-size: 28px;
                font-weight: bold;
                margin: 40px 0;
                text-align: center;
                color: #1F2937;
                text-transform: uppercase;
                letter-spacing: 2px;
                border: 2px solid #3B82F6;
                padding: 15px;
                background: linear-gradient(135deg, #EBF8FF, #DBEAFE);
            }
            .date-section {
                text-align: right;
                margin-bottom: 40px;
                font-weight: 600;
                color: #374151;
            }
            .candidate-details {
                background-color: #F9FAFB;
                padding: 25px;
                border-radius: 12px;
                margin-bottom: 30px;
                border-left: 5px solid #3B82F6;
            }
            .candidate-name {
                font-size: 20px;
                font-weight: bold;
                color: #1F2937;
                margin-bottom: 10px;
            }
            .content {
                margin-bottom: 25px;
                text-align: justify;
                font-size: 16px;
                line-height: 1.8;
            }
            .welcome-section {
                background: linear-gradient(135deg, #EBF8FF, #DBEAFE);
                padding: 30px;
                border-radius: 15px;
                margin: 30px 0;
                border: 1px solid #3B82F6;
            }
            .terms {
                background-color: #F9FAFB;
                padding: 30px;
                border-left: 6px solid #3B82F6;
                margin: 30px 0;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .terms h3 {
                color: #3B82F6;
                margin-top: 0;
                font-size: 22px;
                margin-bottom: 20px;
            }
            .terms-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
                margin: 20px 0;
            }
            .term-item {
                background: white;
                padding: 15px;
                border-radius: 8px;
                border: 1px solid #E5E7EB;
            }
            .term-label {
                font-weight: bold;
                color: #374151;
                margin-bottom: 5px;
            }
            .term-value {
                color: #3B82F6;
                font-weight: 600;
            }
            .benefits-list {
                background: white;
                padding: 20px;
                border-radius: 8px;
                margin: 15px 0;
            }
            .benefits-list ul {
                margin: 0;
                padding-left: 20px;
            }
            .benefits-list li {
                margin-bottom: 8px;
                color: #4B5563;
            }
            .signature-section {
                margin-top: 60px;
                display: flex;
                justify-content: space-between;
                gap: 40px;
            }
            .signature-box {
                text-align: center;
                flex: 1;
                background: #F9FAFB;
                padding: 30px 20px;
                border-radius: 12px;
                border: 2px dashed #D1D5DB;
            }
            .signature-line {
                border-top: 2px solid #374151;
                margin: 60px 0 15px 0;
                padding-top: 15px;
                font-weight: bold;
            }
            .signature-title {
                color: #3B82F6;
                font-weight: bold;
                margin-bottom: 10px;
            }
            .footer {
                margin-top: 60px;
                text-align: center;
                font-size: 12px;
                color: #6B7280;
                border-top: 2px solid #E5E7EB;
                padding-top: 30px;
                background: #F9FAFB;
                margin-left: -20px;
                margin-right: -20px;
                padding-left: 20px;
                padding-right: 20px;
            }
            .highlight {
                background: linear-gradient(120deg, #FEF3C7 0%, #FDE68A 100%);
                padding: 2px 6px;
                border-radius: 4px;
                font-weight: 600;
            }
            .salary-highlight {
                background: linear-gradient(120deg, #D1FAE5 0%, #A7F3D0 100%);
                padding: 8px 16px;
                border-radius: 8px;
                font-weight: bold;
                font-size: 18px;
                color: #065F46;
                display: inline-block;
                margin: 5px 0;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="company-logo">Slrd</div>
            <div class="company-name">School of living and rural development</div>
            <div class="company-tagline">"Innovating Tomorrow's Technology Today"</div>
            <div class="company-details">
                E4-12 Arera Colony Bhopal, Madhya-Pradesh<br>
                Phone: +91-923-123-4567 | Email: hr@slrd.com<br>
                Website: www.slrd.com
            </div>
        </div>

        <div class="date-section">
            <strong>Date: ${currentDate}</strong><br>
            <span style="font-size: 14px; color: #6B7280;">Ref: OL-${candidateId?.slice(-6).toUpperCase()}-${new Date().getFullYear()}</span>
        </div>

        <div class="candidate-details">
            <div class="candidate-name">${candidateInfo.name}</div>
            <div style="color: #6B7280; line-height: 1.6;">
                ${candidateInfo.address}<br>
                Email: <strong>${candidateInfo.email}</strong><br>
                Phone: <strong>${candidateInfo.mobile}</strong>
            </div>
        </div>

        <div class="letter-title">OFFER OF EMPLOYMENT</div>

        <div class="welcome-section">
            <div class="content">
                <p><strong>Dear ${candidateInfo.name},</strong></p>
                
                <p>We are <span class="highlight">delighted</span> to offer you the position of <strong>${candidateInfo.position}</strong> in our ${candidateInfo.department} department at TechCorp Solutions.</p>
                
                <p>After careful consideration of your qualifications, experience, and interview performance, we believe you will be an <strong>exceptional addition</strong> to our dynamic team. Your ${candidate?.experience} years of experience makes you perfectly suited for this role.</p>
            </div>
        </div>

        <div class="terms">
            <h3>📋 Terms and Conditions of Employment</h3>
            
            <div class="terms-grid">
                <div class="term-item">
                    <div class="term-label">Position:</div>
                    <div class="term-value">${candidateInfo.position}</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Department:</div>
                    <div class="term-value">${candidateInfo.department}</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Start Date:</div>
                    <div class="term-value">${joiningDate}</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Location:</div>
                    <div class="term-value">${job?.location || 'Office/Remote'}</div>
                </div>
            </div>
            
            <div style="text-align: center; margin: 25px 0;">
                <div style="font-size: 16px; color: #374151; margin-bottom: 10px;"><strong>💰 Compensation Package</strong></div>
                <div class="salary-highlight">Annual Salary: ${candidateInfo.finalSalary}</div>
                <div style="font-size: 14px; color: #6B7280; margin-top: 5px;">Cost to Company (CTC): $${candidateInfo.ctc}</div>
            </div>
            
            <div class="benefits-list">
                <h4 style="color: #3B82F6; margin-top: 0;">🎁 Benefits & Perks Include:</h4>
                <ul>
                    <li><strong>Health Insurance:</strong> Comprehensive medical, dental, and vision coverage</li>
                    <li><strong>Retirement Plan:</strong> 401(k) with company matching up to 6%</li>
                    <li><strong>Time Off:</strong> 25 days PTO + 12 holidays + sick leave</li>
                    <li><strong>Professional Development:</strong>  annual learning budget</li>
                    <li><strong>Flexible Work:</strong> Hybrid work arrangements available</li>
                    <li><strong>Wellness:</strong> Gym membership reimbursement</li>
                    <li><strong>Technology:</strong> Latest laptop and equipment provided</li>
                    <li><strong>Stock Options:</strong> Equity participation program</li>
                </ul>
            </div>
            
            <div class="terms-grid" style="margin-top: 20px;">
                <div class="term-item">
                    <div class="term-label">Working Hours:</div>
                    <div class="term-value">Monday - Friday, 10:00 AM - 6:00 PM</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Probation Period:</div>
                    <div class="term-value">90 days from start date</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Notice Period:</div>
                    <div class="term-value">30 days written notice</div>
                </div>
                <div class="term-item">
                    <div class="term-label">Reporting To:</div>
                    <div class="term-value">${candidateInfo.department} Manager</div>
                </div>
            </div>
        </div>

        <div class="content">
            <p><strong>📋 Important Notes:</strong></p>
            <ul>
                <li>This offer is contingent upon successful completion of background checks and reference verification</li>
                <li>You will be required to provide proof of eligibility to work in the United States</li>
                <li>All company policies and procedures will be provided during orientation</li>
                <li>This position may require occasional travel (estimated 10-15% annually)</li>
            </ul>
            
            <p style="background: #FEF3C7; padding: 20px; border-radius: 10px; border-left: 5px solid #F59E0B;">
                <strong>⏰ Response Required:</strong> Please confirm your acceptance of this offer by signing and returning this letter by <strong>${new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</strong>. If you have any questions, please don't hesitate to contact our HR team.
            </p>
            
            <p>We are <strong>excited</strong> about the possibility of you joining our team and look forward to the valuable contributions you will make to TechCorp Solutions. Welcome aboard!</p>
            
            <p style="margin-top: 30px;"><strong>Warm regards,</strong></p>
        </div>

        <div class="signature-section">
            <div class="signature-box">
                <div class="signature-title">Company Representative</div>
                <div class="signature-line">
                    <strong>John Smith</strong><br>
                    <span style="color: #6B7280;">HR</span><br>
                    <span style="color: #6B7280;">School of living and rural development</span><br>
                    <span style="font-size: 12px; color: #9CA3AF;">john.smith@slrd.com</span>
                </div>
            </div>
            <div class="signature-box">
                <div class="signature-title">Candidate Acceptance</div>
                <div class="signature-line">
                    <strong>${candidateInfo.name}</strong><br>
                    <span style="color: #6B7280;">Signature</span><br>
                    <span style="color: #6B7280;">Date: ___________</span>
                </div>
            </div>
        </div>

        <div class="footer">
            <p><strong>🔒 CONFIDENTIAL DOCUMENT</strong></p>
            <p>This document contains confidential and proprietary information of TechCorp Solutions.<br>
            Please treat this information with appropriate confidentiality.</p>
            <p style="margin-top: 15px;">© 2024 TechCorp Solutions. All rights reserved.<br>
            <em>Building the future, one innovation at a time.</em></p>
        </div>
    </body>
    </html>
    `;
  };

  const handleGenerateOfferLetter = async () => {
    try {
      if (!candidateId) return;
      if (
        !candidateInfo.name ||
        !candidateInfo.email ||
        !candidateInfo.finalSalary ||
        !candidateInfo.ctc
      ) {
        Alert.alert(
          'Missing Information',
          'Please fill in all required fields before generating the offer letter.'
        );
        return;
      }

      setIsGenerating(true);

      // Generate PDF
      const htmlContent = generateOfferLetterHTML();
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      setGeneratedPdfUri(uri);

      // Save to database
      await saveOfferLetter({
        candidateId,
        candidateDetails: candidateInfo,
        generatedBy: user.userId,
        offerLetterUrl: uri,
      });

      // Show share modal
      setShowShareModal(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate offer letter');
      console.error('Generate offer letter error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const sendEmail = async () => {
    try {
      if (!generatedPdfUri) return;

      const isAvailable = await MailComposer.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Email not available', 'Email is not configured on this device');
        return;
      }

      await MailComposer.composeAsync({
        recipients: [candidateInfo.email],
        subject: `🎉 Offer Letter - ${candidateInfo.position} Position at TechCorp Solutions`,
        body: `Dear ${candidateInfo.name},

Congratulations! 🎊

We are thrilled to extend this offer letter for the position of ${candidateInfo.position} at TechCorp Solutions.

📋 Position Details:
• Role: ${candidateInfo.position}
• Department: ${candidateInfo.department}
• Annual Salary: ₹${candidateInfo.finalSalary}
• Start Date: ${new Date(candidateInfo.joiningDate).toLocaleDateString()}

Please review the attached offer letter carefully. If you have any questions, feel free to reach out to our HR team.

We're excited about the possibility of you joining our team and look forward to your response!

Best regards,
HR Team
School of Living and Rural Development
📧 hr@slrd.com
📞 +91-987-123-4567

---
This is an automated message. Please do not reply to this email directly.`,
        attachments: [generatedPdfUri],
      });

      setShowShareModal(false);
      setShowSuccessMessage(true);
      router.replace(`/candidates/offerLetter?id=${candidateId}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to send email');
      console.error('Send email error:', error);
    }
  };

  const shareDocument = async () => {
    try {
      if (!generatedPdfUri) return;

      await Sharing.shareAsync(generatedPdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: `Share Offer Letter - ${candidateInfo.name}`,
      });
      setShowShareModal(false);
      setShowSuccessMessage(true);
      router.replace(`/candidates/offerLetter?id=${candidateId}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to share document');
      console.error('Share document error:', error);
    }
  };

  const viewPDF = async () => {
    try {
      if (!generatedPdfUri) return;
      await Sharing.shareAsync(generatedPdfUri);
      setShowShareModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to view PDF');
      console.error('View PDF error:', error);
    }
  };

  const saveToDevice = async () => {
    try {
      if (!generatedPdfUri) return;

      const fileName = `OfferLetter_${candidateInfo.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`;
      const downloadDir = FileSystem.documentDirectory + fileName;

      await FileSystem.copyAsync({
        from: generatedPdfUri,
        to: downloadDir,
      });

      setShowShareModal(false);
      Alert.alert('Success', `Offer letter saved as ${fileName}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to save document');
      console.error('Save document error:', error);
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
        <Text style={styles.headerTitle}>Offer Letter - {candidate.name}</Text>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Ionicons name={isEditing ? 'close' : 'create'} size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Candidate Information</Text>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Full Name *</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.name}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, name: text })}
                placeholder="Enter full name"
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.name}</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Email Address *</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.email}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, email: text })}
                placeholder="Enter email address"
                keyboardType="email-address"
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.email}</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Mobile Number</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.mobile}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, mobile: text })}
                placeholder="Enter mobile number"
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.mobile || 'Not provided'}</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Address</Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.multilineInput]}
                value={candidateInfo.address}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, address: text })}
                placeholder="Enter complete address"
                multiline
                numberOfLines={3}
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.address || 'Not provided'}</Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💼 Position Details</Text>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Position *</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.position}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, position: text })}
                placeholder="Enter position"
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.position}</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Department</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.department}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, department: text })}
                placeholder="Enter department"
              />
            ) : (
              <Text style={styles.value}>{candidateInfo.department}</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Joining Date</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.joiningDate}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, joiningDate: text })}
                placeholder="YYYY-MM-DD"
              />
            ) : (
              <Text style={styles.value}>
                {new Date(candidateInfo.joiningDate).toLocaleDateString()}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}> Compensation</Text>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>CTC *</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.ctc}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, ctc: text })}
                placeholder="Enter CTC amount"
                keyboardType="numeric"
              />
            ) : (
              <Text style={[styles.value, styles.salaryValue]}>
                ₹{candidateInfo.ctc || 'Not specified'}
              </Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Final Salary *</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={candidateInfo.finalSalary}
                onChangeText={(text) => setCandidateInfo({ ...candidateInfo, finalSalary: text })}
                placeholder="Enter final salary"
                keyboardType="numeric"
              />
            ) : (
              <Text style={[styles.value, styles.salaryValue]}>
                ${candidateInfo.finalSalary || 'Not specified'}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Application Summary</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Experience</Text>
              <Text style={styles.summaryValue}>{candidate.experience} years</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Status</Text>
              <Text style={[styles.summaryValue, styles.statusValue]}>
                {candidate.status?.toUpperCase()}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Applied Date</Text>
              <Text style={styles.summaryValue}>
                {new Date(candidate.uploadedAt).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Job Location</Text>
              <Text style={styles.summaryValue}>{job?.location || 'Not specified'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          {isEditing ? (
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveDetails}>
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Save Details</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.generateButton, isGenerating && styles.disabledButton]}
              onPress={handleGenerateOfferLetter}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="document-text" size={20} color="#FFFFFF" />
              )}
              <Text style={styles.buttonText}>
                {isGenerating ? 'Generating...' : '🚀 Generate Offer Letter'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.shareModalContent}>
            <View style={styles.shareModalHeader}>
              <Ionicons name="share" size={32} color="#3B82F6" />
              <Text style={styles.shareModalTitle}>Offer Letter Generated! 🎉</Text>
              <Text style={styles.shareModalSubtitle}>Choose how to share the offer letter</Text>
            </View>

            <View style={styles.shareOptions}>
              <TouchableOpacity style={styles.shareOption} onPress={sendEmail}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#EF4444' }]}>
                  <Ionicons name="mail" size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.shareOptionText}>Send Email</Text>
                <Text style={styles.shareOptionDesc}>Send to candidate's email</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={shareDocument}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#10B981' }]}>
                  <Ionicons name="share-social" size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.shareOptionText}>Share</Text>
                <Text style={styles.shareOptionDesc}>Share via other apps</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={viewPDF}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="eye" size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.shareOptionText}>View PDF</Text>
                <Text style={styles.shareOptionDesc}>Preview the document</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareOption} onPress={saveToDevice}>
                <View style={[styles.shareIconContainer, { backgroundColor: '#8B5CF6' }]}>
                  <Ionicons name="download" size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.shareOptionText}>Save to Device</Text>
                <Text style={styles.shareOptionDesc}>Save to local storage</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setShowShareModal(false)}
            >
              <Text style={styles.closeModalText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
    marginLeft: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  value: {
    fontSize: 16,
    color: '#4B5563',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  salaryValue: {
    color: '#059669',
    fontWeight: 'bold',
    fontSize: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: 'bold',
  },
  statusValue: {
    color: '#059669',
  },
  buttonContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  saveButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  generateButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  shareModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  shareModalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  shareModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 12,
    marginBottom: 8,
  },
  shareModalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  shareOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },
  shareOption: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  shareIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  shareOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  shareOptionDesc: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  closeModalButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeModalText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
});
