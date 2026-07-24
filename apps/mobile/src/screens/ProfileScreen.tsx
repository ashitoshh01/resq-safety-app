import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { colors, typography, spacing, borderRadius } from '../theme';
import { useAuthStore } from '../store/authStore';

export const ProfileScreen: React.FC = () => {
  const { user, updateProfile, logout, error, clearError } = useAuthStore();
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    clearError();
    setIsSaving(true);
    setSaved(false);
    const success = await updateProfile({ name: name || undefined, email: email || undefined });
    setIsSaving(false);
    if (success) setSaved(true);
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Profile</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Phone Number</Text>
        <View style={styles.readOnlyInput}>
          <Text style={styles.readOnlyText}>{user.phoneNumber}</Text>
          <Text style={styles.readOnlyBadge}>Verified ✓</Text>
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(t) => { setName(t); setSaved(false); }}
          placeholder="Enter your name"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Name input"
          maxLength={100}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Email (optional)</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={(t) => { setEmail(t); setSaved(false); }}
          placeholder="Enter your email"
          placeholderTextColor={colors.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          accessibilityLabel="Email input"
          maxLength={255}
        />
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
      {saved && <Text style={styles.successText}>Profile updated successfully!</Text>}

      <TouchableOpacity
        style={styles.saveButton}
        onPress={handleSave}
        disabled={isSaving}
        accessibilityLabel="Save profile"
        accessibilityRole="button"
      >
        {isSaving ? (
          <ActivityIndicator color={colors.textPrimary} />
        ) : (
          <Text style={styles.saveButtonText}>Save Changes</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
        accessibilityLabel="Log out"
        accessibilityRole="button"
      >
        <Text style={styles.logoutButtonText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: spacing.xxl },
  title: { ...typography.title, marginBottom: spacing.xl },
  field: { marginBottom: spacing.lg },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md, minHeight: 56,
    ...typography.body, color: colors.textPrimary,
  },
  readOnlyInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    minHeight: 56,
  },
  readOnlyText: { ...typography.body, color: colors.textSecondary },
  readOnlyBadge: { ...typography.caption, color: colors.success },
  errorText: { ...typography.bodySmall, color: colors.error, marginBottom: spacing.md },
  successText: { ...typography.bodySmall, color: colors.success, marginBottom: spacing.md },
  saveButton: {
    backgroundColor: colors.secondary, borderRadius: borderRadius.md,
    paddingVertical: spacing.md, alignItems: 'center', minHeight: 56,
    marginTop: spacing.md,
  },
  saveButtonText: { ...typography.button, color: colors.textPrimary },
  logoutButton: {
    backgroundColor: 'transparent', borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.error,
    paddingVertical: spacing.md, alignItems: 'center', minHeight: 56,
    marginTop: spacing.lg,
  },
  logoutButtonText: { ...typography.button, color: colors.error },
});
