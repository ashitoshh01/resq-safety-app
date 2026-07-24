import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius } from '../theme';
import { useAuthStore } from '../store/authStore';

type OtpVerifyScreenProps = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
  route: RouteProp<{ OtpVerify: { phoneNumber: string; countryCode: string } }, 'OtpVerify'>;
};

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

/**
 * OTP Verify Screen — 6-digit input with auto-focus/auto-advance.
 * Resend OTP with cooldown timer.
 * Accessibility: individual labeled inputs, large tap targets.
 */
export const OtpVerifyScreen: React.FC<OtpVerifyScreenProps> = ({ route }) => {
  const { phoneNumber, countryCode } = route.params;
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const { verifyOtp, requestOtp, error, clearError } = useAuthStore();

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleOtpChange = useCallback(
    (text: string, index: number) => {
      clearError();
      const newOtp = [...otp];

      if (text.length > 1) {
        const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
        for (let i = 0; i < OTP_LENGTH; i++) {
          newOtp[i] = digits[i] || '';
        }
        setOtp(newOtp);
        const lastFilledIndex = Math.min(digits.length, OTP_LENGTH) - 1;
        if (lastFilledIndex >= 0 && lastFilledIndex < OTP_LENGTH) {
          inputRefs.current[lastFilledIndex]?.focus();
        }
        return;
      }

      newOtp[index] = text;
      setOtp(newOtp);

      if (text && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [otp, clearError],
  );

  const handleKeyPress = useCallback(
    (key: string, index: number) => {
      if (key === 'Backspace' && !otp[index] && index > 0) {
        const newOtp = [...otp];
        newOtp[index - 1] = '';
        setOtp(newOtp);
        inputRefs.current[index - 1]?.focus();
      }
    },
    [otp],
  );

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length !== OTP_LENGTH || isSubmitting) return;

    clearError();
    setIsSubmitting(true);
    await verifyOtp(phoneNumber, countryCode, otpString);
    setIsSubmitting(false);
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    clearError();
    const success = await requestOtp(phoneNumber, countryCode);
    if (success) {
      setResendTimer(RESEND_COOLDOWN);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    }
  };

  const isComplete = otp.every((digit) => digit !== '');

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Verification Code</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to{'\n'}
            <Text style={styles.phoneHighlight}>
              {countryCode} {phoneNumber}
            </Text>
          </Text>
        </View>

        <View style={styles.otpContainer} accessibilityLabel="Verification code input">
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              style={[
                styles.otpInput,
                digit ? styles.otpInputFilled : null,
                error ? styles.otpInputError : null,
              ]}
              value={digit}
              onChangeText={(text) => handleOtpChange(text, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              keyboardType="number-pad"
              maxLength={index === 0 ? OTP_LENGTH : 1}
              selectTextOnFocus
              accessibilityLabel={`Digit ${index + 1} of ${OTP_LENGTH}`}
              autoFocus={index === 0}
            />
          ))}
        </View>

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.verifyButton, !isComplete && styles.verifyButtonDisabled]}
          onPress={handleVerify}
          disabled={!isComplete || isSubmitting}
          accessibilityLabel="Verify code"
          accessibilityRole="button"
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={styles.verifyButtonText}>Verify</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>Didn&apos;t receive the code? </Text>
          <TouchableOpacity
            onPress={handleResend}
            disabled={resendTimer > 0}
            accessibilityLabel={
              resendTimer > 0
                ? `Resend code available in ${resendTimer} seconds`
                : 'Resend verification code'
            }
          >
            <Text
              style={[
                styles.resendLink,
                resendTimer > 0 ? styles.resendLinkDisabled : null,
              ]}
            >
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: spacing.lg, paddingTop: spacing.xxl * 2 },
  header: { marginBottom: spacing.xl },
  title: { ...typography.title, marginBottom: spacing.sm },
  subtitle: { ...typography.body, color: colors.textSecondary, lineHeight: 24 },
  phoneHighlight: { color: colors.secondary, fontWeight: '600' },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  otpInput: {
    flex: 1,
    height: 64,
    backgroundColor: colors.inputBackground,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: borderRadius.md,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  otpInputFilled: { borderColor: colors.secondary, backgroundColor: colors.surface },
  otpInputError: { borderColor: colors.error },
  errorContainer: {
    backgroundColor: 'rgba(255, 23, 68, 0.1)',
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { ...typography.bodySmall, color: colors.error },
  verifyButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    marginTop: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  verifyButtonDisabled: { backgroundColor: colors.surfaceLight, shadowOpacity: 0, elevation: 0 },
  verifyButtonText: { ...typography.button, color: colors.textPrimary },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  resendText: { ...typography.bodySmall, color: colors.textSecondary },
  resendLink: { ...typography.bodySmall, color: colors.secondary, fontWeight: '600' },
  resendLinkDisabled: { color: colors.textMuted },
});
