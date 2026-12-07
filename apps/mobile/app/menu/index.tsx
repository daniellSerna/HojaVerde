import { useQuery } from "@tanstack/react-query";
import { Link } from "expo-router";
import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { PublicPage } from "../../src/components/PublicPage";
import { ScrollReveal } from "../../src/components/ScrollReveal";
import { useCart } from "../../src/cart/CartContext";
import { getAvailableDishes } from "../../src/services/publicApi";
import { colors, spacing } from "../../src/theme";
import { getDishImageSource } from "./dishImages";

const menuBackground = require("../../assets/menu/menu-background.png");

export default function MenuScreen() {
  const { addItem } = useCart();
  const [search, setSearch] = useState("");
  const menuQuery = useQuery({
    queryKey: ["public-menu"],
    queryFn: () => getAvailableDishes(),
  });
  const dishes = useMemo(() => {
    const searchTerm = search.trim().toLocaleLowerCase();
    return (menuQuery.data ?? []).filter((dish) =>
      `${dish.name} ${dish.description}`
        .toLocaleLowerCase()
        .includes(searchTerm),
    );
  }, [menuQuery.data, search]);

  return (
    <PublicPage
      activeTab="menu"
      appearance="forest"
      backgroundImage={menuBackground}
      showTopNavigation={false}
    >
      <StatusBar style="light" />
      <View style={styles.hero}>
        <View style={styles.brandMark}>
          <View style={styles.brandLeaf} />
        </View>
        <Text style={styles.brand}>
          Hoja<Text style={styles.brandAccent}>Verde</Text>
        </Text>
        <View style={styles.restaurantLabel}>
          <View style={styles.brandRule} />
          <Text style={styles.restaurantText}>RESTAURANTE</Text>
          <View style={styles.brandRule} />
        </View>
        <Text style={styles.title}>Menú</Text>
        <Text style={styles.tagline}>Platos frescos para ti</Text>
        <View style={styles.titleAccent} />

        <View style={styles.searchBar}>
          <View style={styles.searchIcon}>
            <View style={styles.searchHandle} />
          </View>
          <TextInput
            accessibilityLabel="Buscar en el menú"
            onChangeText={setSearch}
            placeholder="Buscar plato..."
            placeholderTextColor={colors.forestMuted}
            returnKeyType="search"
            style={styles.searchInput}
            value={search}
          />
        </View>
      </View>

      {menuQuery.isLoading ? (
        <MessageCard title="Cargando menú">
          Estamos consultando los platos disponibles.
        </MessageCard>
      ) : menuQuery.isError ? (
        <MessageCard
          onRetry={() => void menuQuery.refetch()}
          title="No pudimos cargar el menú"
        >
          {menuQuery.error instanceof Error
            ? menuQuery.error.message
            : "Revisa tu conexión e inténtalo de nuevo."}
        </MessageCard>
      ) : dishes.length === 0 ? (
        <MessageCard title={search ? "Sin coincidencias" : "Menú sin platos"}>
          {search
            ? "Prueba con otro término de búsqueda."
            : "Los platos disponibles aparecerán aquí cuando se publiquen."}
        </MessageCard>
      ) : (
        <View style={styles.list}>
          {dishes.map((dish) => {
            const imageSource = getDishImageSource(dish);
            return (
              <ScrollReveal key={dish.id} style={styles.reveal}>
                <View style={styles.dishCard}>
                  <Link href={`/menu/${dish.id}`} asChild>
                  <Pressable
                    accessibilityLabel={`Ver detalles de ${dish.name}`}
                    accessibilityRole="link"
                    style={styles.imageLink}
                  >
                    {imageSource ? (
                      <Image
                        resizeMode="cover"
                        source={imageSource}
                        style={styles.dishImage}
                      />
                    ) : (
                      <View style={[styles.imagePlaceholder, styles.dishImage]}>
                        <Text style={styles.placeholderText}>HojaVerde</Text>
                      </View>
                    )}
                  </Pressable>
                  </Link>
                  <View style={styles.dishDetails}>
                    <View style={styles.dishTopRow}>
                      <Link href={`/menu/${dish.id}`} asChild>
                        <Pressable
                          accessibilityRole="link"
                          style={styles.dishNameLink}
                        >
                          <Text numberOfLines={2} style={styles.dishName}>
                            {dish.name}
                          </Text>
                        </Pressable>
                      </Link>
                      <View style={styles.leafBadge}>
                        <View style={styles.badgeLeaf} />
                      </View>
                    </View>
                    {dish.description ? (
                      <Text numberOfLines={3} style={styles.dishDescription}>
                        {dish.description}
                      </Text>
                    ) : null}
                    <View style={styles.dishFooter}>
                      <Text style={styles.price}>
                        {formatPrice(dish.price)}
                      </Text>
                      <Pressable
                        accessibilityLabel={`Agregar ${dish.name} al carrito`}
                        accessibilityRole="button"
                        onPress={() => addItem(dish)}
                        style={styles.addButton}
                      >
                        <Text style={styles.addButtonText}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </ScrollReveal>
            );
          })}
        </View>
      )}
    </PublicPage>
  );
}

function formatPrice(price: string) {
  const amount = Number(price);
  return `$${amount.toLocaleString("es-CO")} COP`;
}

function MessageCard({
  children,
  onRetry,
  title,
}: {
  children: string;
  onRetry?: () => void;
  title: string;
}) {
  return (
    <View style={styles.messageCard}>
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.message}>{children}</Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={styles.retry}
        >
          <Text style={styles.retryText}>Intentar de nuevo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: "center",
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
  },
  brandMark: {
    alignItems: "center",
    borderColor: colors.forestAccent,
    borderRadius: 24,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  brandLeaf: {
    backgroundColor: colors.forestAccent,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderTopLeftRadius: 14,
    height: 21,
    transform: [{ rotate: "45deg" }],
    width: 14,
  },
  brand: {
    color: colors.forestText,
    fontFamily: "serif",
    fontSize: 33,
    fontWeight: "700",
    lineHeight: 40,
    marginTop: 2,
  },
  brandAccent: {
    color: colors.forestAccent,
  },
  restaurantLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  brandRule: {
    backgroundColor: colors.forestMuted,
    height: 1,
    width: 18,
  },
  restaurantText: {
    color: colors.forestText,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 4,
  },
  title: {
    color: colors.forestText,
    fontSize: 38,
    fontWeight: "700",
    lineHeight: 46,
    marginTop: spacing.md,
  },
  tagline: {
    color: colors.forestMuted,
    fontSize: 16,
    marginTop: 2,
  },
  titleAccent: {
    backgroundColor: colors.forestAccent,
    borderRadius: 4,
    height: 3,
    marginTop: spacing.sm,
    transform: [{ rotate: "-3deg" }],
    width: 44,
  },
  searchBar: {
    alignItems: "center",
    backgroundColor: "rgba(12, 35, 22, 0.8)",
    borderColor: "rgba(183, 199, 181, 0.48)",
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    width: "100%",
  },
  searchIcon: {
    borderColor: colors.forestText,
    borderRadius: 10,
    borderWidth: 2,
    height: 18,
    marginRight: 2,
    position: "relative",
    width: 18,
  },
  searchHandle: {
    backgroundColor: colors.forestText,
    borderRadius: 1,
    height: 8,
    position: "absolute",
    right: -5,
    top: 13,
    transform: [{ rotate: "-42deg" }],
    width: 2,
  },
  searchInput: {
    color: colors.forestText,
    flex: 1,
    fontSize: 16,
    minHeight: 50,
    paddingVertical: spacing.sm,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
  },
  reveal: {
    backgroundColor: "transparent",
    borderRadius: 0,
    borderWidth: 0,
    elevation: 0,
    padding: 0,
    shadowOpacity: 0,
  },
  dishCard: {
    alignItems: "stretch",
    backgroundColor: "rgba(12, 35, 22, 0.91)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 148,
    overflow: "hidden",
  },
  imageLink: {
    minHeight: 148,
    width: "41%",
  },
  dishImage: {
    backgroundColor: colors.forestSurface,
    height: 148,
    minHeight: 148,
    width: "100%",
  },
  imagePlaceholder: {
    alignItems: "center",
    backgroundColor: colors.forestSurface,
    justifyContent: "center",
  },
  placeholderText: {
    color: colors.forestMuted,
    fontSize: 12,
  },
  dishDetails: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dishNameLink: {
    flex: 1,
  },
  dishTopRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "space-between",
  },
  dishName: {
    color: colors.forestText,
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 21,
  },
  leafBadge: {
    alignItems: "center",
    height: 26,
    justifyContent: "center",
    width: 22,
  },
  badgeLeaf: {
    backgroundColor: colors.forestAccent,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 12,
    height: 18,
    transform: [{ rotate: "45deg" }],
    width: 12,
  },
  dishDescription: {
    color: colors.forestMuted,
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 3,
  },
  dishFooter: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  price: {
    color: colors.forestAccent,
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
  },
  addButton: {
    alignItems: "center",
    borderColor: colors.forestAccent,
    borderRadius: 11,
    borderWidth: 1.5,
    height: 38,
    justifyContent: "center",
    width: 42,
  },
  addButtonText: {
    color: colors.forestAccent,
    fontSize: 28,
    fontWeight: "400",
    lineHeight: 32,
    marginTop: -2,
  },
  messageCard: {
    backgroundColor: "rgba(12, 35, 22, 0.91)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 20,
    borderWidth: 1,
    marginTop: spacing.md,
    padding: spacing.lg,
  },
  messageTitle: {
    color: colors.forestText,
    fontSize: 18,
    fontWeight: "700",
  },
  message: {
    color: colors.forestMuted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  retry: {
    alignSelf: "flex-start",
    backgroundColor: colors.forestSurface,
    borderRadius: 12,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  retryText: {
    color: colors.forestAccent,
    fontWeight: "700",
  },
});
