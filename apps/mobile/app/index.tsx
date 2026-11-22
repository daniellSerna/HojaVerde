import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import { PublicPage } from '../src/components/PublicPage';
import { getAvailableDishes } from '../src/services/publicApi';
import { colors, spacing } from '../src/theme';

export default function MenuScreen() {
  const menuQuery = useQuery({
    queryKey: ['public-menu'],
    queryFn: getAvailableDishes,
  });
  const dishes = menuQuery.data ?? [];

  return (
    <PublicPage activeTab="menu">
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>HECHO PARA COMPARTIR</Text>
        <Text style={styles.title}>Nuestro menú</Text>
        <Text style={styles.description}>
          Conoce los platos disponibles en este momento.
        </Text>
      </View>

      {menuQuery.isLoading ? (
        <View style={styles.messageCard} accessibilityRole="progressbar">
          <Text style={styles.messageTitle}>Cargando menú</Text>
          <Text style={styles.message}>Estamos consultando los platos disponibles.</Text>
        </View>
      ) : menuQuery.isError ? (
        <View style={styles.messageCard} accessibilityRole="alert">
          <Text style={styles.messageTitle}>No pudimos cargar el menú</Text>
          <Text style={styles.message}>
            Revisa tu conexión e inténtalo de nuevo. Si el problema continúa, verifica la
            configuración de la API.
          </Text>
          <Text accessibilityRole="button" onPress={() => void menuQuery.refetch()} style={styles.retry}>
            Intentar de nuevo
          </Text>
        </View>
      ) : dishes.length === 0 ? (
        <View style={styles.messageCard}>
          <Text style={styles.messageTitle}>Aún no hay platos disponibles</Text>
          <Text style={styles.message}>
            Cuando haya platos disponibles, aparecerán aquí.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {dishes.map((dish, index) => (
            <View key={`${dish.id}-${index}`} style={styles.dishCard}>
              <View style={styles.dishHeader}>
                <Text style={styles.dishName}>{dish.name}</Text>
                <Text style={styles.cost}>Costo {dish.cost}</Text>
              </View>
              <Text style={styles.dishDescription}>{dish.description}</Text>
            </View>
          ))}
        </View>
      )}
    </PublicPage>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: spacing.lg,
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
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
  },
  description: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: spacing.sm,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  dishCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: spacing.lg,
  },
  dishHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  dishName: {
    color: colors.ink,
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  cost: {
    color: colors.green,
    fontSize: 16,
    fontWeight: '700',
  },
  dishDescription: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  messageCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: spacing.lg,
  },
  messageTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  retry: {
    alignSelf: 'flex-start',
    color: colors.green,
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.md,
    paddingVertical: spacing.xs,
  },
});
