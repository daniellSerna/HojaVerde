import { Link } from 'expo-router';
import { PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';
import { publicContent } from '../config/publicContent';

type PublicPageProps = PropsWithChildren<{
  activeTab: 'menu' | 'about';
}>;

export function PublicPage({ activeTab, children }: PublicPageProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.navbar}>
          <Text numberOfLines={1} style={styles.brand}>
            {publicContent.companyName || 'Nombre de la empresa'}
          </Text>
          <View style={styles.links}>
            <Link href="/" style={[styles.navLink, activeTab === 'menu' && styles.activeLink]}>
              Menú
            </Link>
            <Link
              href="/about"
              style={[styles.navLink, activeTab === 'about' && styles.activeLink]}
            >
              Conócenos
            </Link>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {children}
          <Text style={styles.footer}>
            {publicContent.companyName || 'Información pública'}
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  page: {
    flex: 1,
    marginHorizontal: 'auto',
    maxWidth: 760,
    width: '100%',
  },
  navbar: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 66,
    paddingHorizontal: spacing.lg,
  },
  brand: {
    color: colors.ink,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  links: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  navLink: {
    color: colors.muted,
    fontSize: 14,
    paddingVertical: spacing.md,
  },
  activeLink: {
    color: colors.green,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    paddingBottom: spacing.xl,
    paddingTop: spacing.lg,
    textAlign: 'center',
  },
});
