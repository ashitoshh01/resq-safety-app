import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, typography, spacing, borderRadius } from '../theme';
import { useAuthStore } from '../store/authStore';

type PhoneEntryScreenProps = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

// Common country codes for the selector
const COUNTRY_CODES = [
  { code: '+91', country: '🇮🇳 India', short: 'IN' },
  { code: '+1', country: '🇺🇸 USA', short: 'US' },
  { code: '+44', country: '🇬🇧 UK', short: 'GB' },
  { code: '+61', country: '🇦🇺 Australia', short: 'AU' },
  { code: '+971', country: '🇦🇪 UAE', short: 'AE' },
  { code: '+65', country: '🇸🇬 Singapore', short: 'SG' },
];

/**
 * Phone Entry Screen — country code selector + phone number input.
 * Validates input before sending OTP.
 * Accessibility: large tap targets, clear labels.
 */
export const PhoneEntryScreen: React.FC<PhoneEntryScreenProps> = ({ navigation }) => {
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { requestOtp, error, clearError } = useAuthStore();

  const isValidPhone = /^\d{7,15}$/.test(phoneNumber);

  const handleSendOtp = async () => {
    if (!isValidPhone || isSubmitting) return;

    clearError();
    setIsSubmitting(true);

    const success = await requestOtp(phoneNumber, selectedCountry.code);

    setIsSubmitting(false);

    if (success) {
      navigation.navigate('OtpVerify', {
        phoneNumber,
        countryCode: selectedCountry.code,
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Welcome to RESQ</Text>
          <Text style={styles.subtitle}>
            Enter your phone number to get started. We&apos;ll send you a verification code.
          </Text>
        </View>

        {/* Country Code Selector */}
        <TouchableOpacity
          style={styles.countrySelector}
          onPress={() => setShowCountryPicker(!showCountryPicker)}
          accessibilityLabel="Select country code"
          accessibilityRole="button"
          accessibilityHint="Tap to change your country code"
        >
          <Text style={styles.countrySelectorText}>
            {selectedCountry.country} ({selectedCountry.code})
          </Text>
          <Text style={styles.chevron}>▼</Text>
        </TouchableOpacity>

        {/* Country Picker Dropdown */}
        {showCountryPicker && (
          <View style={styles.countryList}>
            {COUNTRY_CODES.map((country) => (
              <TouchableOpacity
                key={country.code}
                style={[
                  styles.countryItem,
                  selectedCountry.code === country.code && styles.countryItemSelected,
                ]}
                onPress={() => {
                  setSelectedCountry(country);
                  setShowCountryPicker(false);
                }}
                accessibilityLabel={`Select ${country.country}`}
              >
                <Text style={styles.countryItemText}>
                  {country.country} ({country.code})
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Phone Number Input */}
        <View style={styles.inputContainer}>
          <View style={styles.codePrefix}>
            <Text style={styles.codePrefixText}>{selectedCountry.code}</Text>
          </View>
          <TextInput
            style={styles.phoneInput}
            placeholder="Phone number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            maxLength={15}
            accessibilityLabel="Phone number input"
            accessibilityHint="Enter your phone number without country code"
            autoFocus
          />
        </View>

        {/* Error Message */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Send OTP Button — large touch target for stress usability */}
        <TouchableOpacity
          style={[styles.sendButton, !isValidPhone && styles.sendButtonDisabled]}
          onPress={handleSendOtp}
          disabled={!isValidPhone || isSubmitting}
          accessibilityLabel="Send verification code"
          accessibilityRole="button"
          accessibilityState={{ disabled: !isValidPhone || isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={styles.sendButtonText}>Send OTP</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          By continuing, you agree to receive SMS messages for verification. Standard rates may apply.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: spacing.xxl * 2,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  countrySelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    minHeight: 56, // Min 48dp tap target
  },
  countrySelectorText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  chevron: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  countryList: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  countryItem: {
    padding: spacing.md,
    minHeight: 48, // Accessibility: min tap target
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  countryItemSelected: {
    backgroundColor: colors.surfaceLight,
  },
  countryItemText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  codePrefix: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRightWidth: 0,
    borderTopLeftRadius: borderRadius.md,
    borderBottomLeftRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    minHeight: 56,
  },
  codePrefixText: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  phoneInput: {
    flex: 1,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderTopRightRadius: borderRadius.md,
    borderBottomRightRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    minHeight: 56,
    fontSize: 20,
    letterSpacing: 1,
  },
  errorContainer: {
    backgroundColor: 'rgba(255, 23, 68, 0.1)',
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56, // Large tap target for stress usability
    marginTop: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  sendButtonDisabled: {
    backgroundColor: colors.surfaceLight,
    shadowOpacity: 0,
    elevation: 0,
  },
  sendButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },
  disclaimer: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
});
