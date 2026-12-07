import { useQuery } from "@tanstack/react-query";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { PublicPage } from "../src/components/PublicPage";
import { getPublicBusiness } from "../src/services/publicApi";
import { colors, spacing } from "../src/theme";

export default function AboutScreen() {
  const businessQuery = useQuery({
    queryKey: ["public-business"],
    queryFn: getPublicBusiness,
  });
  const business = businessQuery.data;
  const businessName = business?.name || "HojaVerde kitchen Park";
  const welcomeMessage =
    business?.welcomeMessage ||
    "Bienvenido al restaurante HojaVerde kitchen Park";

  return (
    <PublicPage activeTab="about">
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>CONÓCENOS</Text>
        <Text style={styles.title}>{businessName}</Text>
        <Text style={styles.description}>{welcomeMessage}</Text>
      </View>

      {businessQuery.isLoading ? (
        <InfoCard title="Cargando información">
          Estamos consultando la información pública del negocio.
        </InfoCard>
      ) : businessQuery.isError ? (
        <InfoCard title="No pudimos cargar la información">
          {businessQuery.error instanceof Error
            ? businessQuery.error.message
            : "Revisa tu conexión e inténtalo de nuevo."}
        </InfoCard>
      ) : (
        <>
          {business?.history || business?.philosophy ? (
            <View style={styles.card}>
              {business.history ? (
                <InfoSection title="Nuestra historia" value={business.history} />
              ) : null}
              {business.philosophy ? (
                <InfoSection title="Nuestra filosofía" value={business.philosophy} />
              ) : null}
            </View>
          ) : null}

          {business?.address || business?.locationUrl || business?.openingHours ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Visítanos</Text>
              {business.address ? <Text style={styles.value}>{business.address}</Text> : null}
              {business.openingHours ? (
                <InfoSection title="Horario" value={business.openingHours} />
              ) : null}
              {business.locationUrl ? (
                <ExternalLink label="Ver ubicación" url={business.locationUrl} />
              ) : null}
            </View>
          ) : null}

          {business?.whatsappUrl ||
          business?.instagramUrl ||
          business?.facebookUrl ||
          business?.tiktokUrl ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Conecta con nosotros</Text>
              {business.whatsappUrl ? (
                <ExternalLink label="WhatsApp" url={business.whatsappUrl} />
              ) : null}
              {business.instagramUrl ? (
                <ExternalLink label="Instagram" url={business.instagramUrl} />
              ) : null}
              {business.facebookUrl ? (
                <ExternalLink label="Facebook" url={business.facebookUrl} />
              ) : null}
              {business.tiktokUrl ? (
                <ExternalLink label="TikTok" url={business.tiktokUrl} />
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </PublicPage>
  );
}

function InfoCard({ children, title }: { children: string; title: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.value}>{children}</Text>
    </View>
  );
}

function InfoSection({ title, value }: { title: string; value: string }) {
  return (
    <View style={styles.infoSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function ExternalLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url)}
      style={styles.link}
    >
      <Text style={styles.linkText}>{label} ↗</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.greenSoft, borderColor: colors.border, borderRadius: 24, borderWidth: 1, marginTop: spacing.lg, padding: spacing.lg },
  eyebrow: { color: colors.green, fontSize: 11, fontWeight: "700", letterSpacing: 1.8 },
  title: { color: colors.ink, fontSize: 30, fontWeight: "700", marginTop: spacing.sm },
  description: { color: colors.muted, fontSize: 16, lineHeight: 25, marginTop: spacing.md },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: spacing.sm, marginTop: spacing.md, padding: spacing.lg },
  cardTitle: { color: colors.ink, fontSize: 19, fontWeight: "700" },
  infoSection: { gap: spacing.xs, paddingTop: spacing.xs },
  sectionTitle: { color: colors.green, fontSize: 14, fontWeight: "700" },
  value: { color: colors.muted, fontSize: 15, lineHeight: 23 },
  link: { alignSelf: "flex-start", paddingVertical: spacing.xs },
  linkText: { color: colors.green, fontSize: 15, fontWeight: "700" },
});
