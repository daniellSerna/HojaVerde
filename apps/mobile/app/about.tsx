import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { PublicPage } from '../src/components/PublicPage';
import { publicContent } from '../src/config/publicContent';
import { colors, spacing } from '../src/theme';

const socialLinks = [
  { label: 'Instagram', value: publicContent.instagramUrl },
  { label: 'Facebook', value: publicContent.facebookUrl },
  { label: 'TikTok', value: publicContent.tiktokUrl },
];

export default function AboutScreen() {
  return (
    <PublicPage activeTab="about">
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>QUIÉNES SOMOS</Text>
        <Text style={styles.title}>
          {publicContent.companyName || 'Nombre de la empresa'}
        </Text>
        <Text style={styles.welcome}>{publicContent.welcomeMessage}</Text>
        {!publicContent.companyName ? (
          <Text style={styles.helper}>
            El nombre se puede definir en la configuración de contenido de la aplicación.
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Redes sociales</Text>
        {socialLinks.map((social) => (
          <View key={social.label} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{social.label}</Text>
            {social.value ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => void Linking.openURL(social.value)}
              >
                <Text style={styles.infoLink}>{social.value}</Text>
              </Pressable>
            ) : (
              <Text style={styles.infoValue}>Espacio disponible</Text>
            )}
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ubicación</Text>
        {publicContent.location ? (
          <Text style={styles.infoValue}>{publicContent.location}</Text>
        ) : (
          <Text style={styles.infoValue}>Espacio disponible para la ubicación.</Text>
        )}
        {publicContent.locationUrl ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(publicContent.locationUrl)}
          >
            <Text style={styles.infoLink}>Ver ubicación</Text>
          </Pressable>
        ) : null}
      </View>
    </PublicPage>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: spacing.xl,
    marginTop: spacing.xl,
  },
  eyebrow: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.ink,
    fontSize: 31,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  welcome: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 25,
    marginTop: spacing.md,
  },
  helper: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.md,
  },
  section: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  infoRow: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingVertical: spacing.md,
  },
  infoLabel: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  infoValue: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  infoLink: {
    color: colors.green,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
    textDecorationLine: 'underline',
  },
});
