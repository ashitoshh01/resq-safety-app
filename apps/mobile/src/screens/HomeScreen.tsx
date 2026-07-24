import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, typography, spacing, borderRadius } from '../theme';
import { useAuthStore } from '../store/authStore';

type Props = { navigation: NativeStackNavigationProp<Record<string, object | undefined>> };

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user, logout } = useAuthStore();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Hello{user.name ? `, ${user.name}` : ''}
        </Text>
        <Text style={styles.phone}>{user.phoneNumber}</Text>
      </View>

      {/* SOS Placeholder — Phase 1 extension point (PRD Section 9) */}
      <View style={styles.sosPlaceholder}>
        <View style={styles.sosCircle}>
          <Text style={styles.sosText}>SOS</Text>
        </View>
        <Text style={styles.sosLabel}>SOS trigger — coming in Phase 1</Text>
        <Text style={styles.sosDesc}>
          Volume-button trigger, evidence capture, and contact alerting will be built here.
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
          accessibilityLabel="Go to profile"
          accessibilityRole="button"
        >
          <Text style={styles.profileButtonText}>👤  My Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
          accessibilityLabel="Log out"
          accessibilityRole="button"
        >
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xxl },
  header: { marginBottom: spacing.xl },
  greeting: { ...typography.title, marginBottom: 4 },
  phone: { ...typography.bodySmall, color: colors.textSecondary },
  sosPlaceholder: {
    alignItems: 'center',
    padding: spacing.xl,
    marginVertical: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.divider,
    borderStyle: 'dashed',
  },
  sosCircle: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(229, 57, 53, 0.15)',
    borderWidth: 3, borderColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: spacing.md,
  },
  sosText: { fontSize: 28, fontWeight: '800', color: colors.primary, letterSpacing: 2 },
  sosLabel: { ...typography.subtitle, color: colors.textSecondary, marginBottom: spacing.sm },
  sosDesc: { ...typography.bodySmall, color: colors.textMuted, textAlign: 'center' },
  actions: { marginTop: 'auto', gap: spacing.md, paddingBottom: spacing.xl },
  profileButton: {
    backgroundColor: colors.secondary, borderRadius: borderRadius.md,
    paddingVertical: spacing.md, alignItems: 'center', minHeight: 56,
  },
  profileButtonText: { ...typography.button, color: colors.textPrimary },
  logoutButton: {
    backgroundColor: 'transparent', borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.divider,
    paddingVertical: spacing.md, alignItems: 'center', minHeight: 56,
  },
  logoutButtonText: { ...typography.button, color: colors.textSecondary },
});
