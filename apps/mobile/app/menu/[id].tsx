import { useQuery } from "@tanstack/react-query";
import { Link, useLocalSearchParams } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { PublicPage } from "../../src/components/PublicPage";
import { useCart } from "../../src/cart/CartContext";
import { getPublicDish } from "../../src/services/publicApi";
import { colors, spacing } from "../../src/theme";
import { getDishImageSource } from "./dishImages";

const menuBackground = require("../../assets/menu/menu-background.png");

export default function MenuItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem } = useCart();
  const dishQuery = useQuery({
    queryKey: ["public-menu-item", id],
    queryFn: () => getPublicDish(id),
    enabled: Boolean(id),
  });
  const dish = dishQuery.data;

  return (
    <PublicPage
      activeTab="menu"
      appearance="forest"
      backgroundImage={menuBackground}
      showTopNavigation={false}
    >
      {dishQuery.isLoading ? (
        <Message title="Cargando plato">Estamos consultando sus detalles.</Message>
      ) : dishQuery.isError || !dish ? (
        <Message title="No encontramos este plato">
          {dishQuery.error instanceof Error
            ? dishQuery.error.message
            : "Puede que ya no esté disponible."}
        </Message>
      ) : (
        <View style={styles.card}>
          {getDishImageSource(dish) ? (
            <Image
              resizeMode="cover"
              source={getDishImageSource(dish)}
              style={styles.image}
            />
          ) : null}
          <View style={styles.content}>
            <Text style={styles.title}>{dish.name}</Text>
            <Text style={styles.price}>Precio {dish.price}</Text>
            {dish.description ? (
              <Text style={styles.description}>{dish.description}</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => addItem(dish)}
              style={styles.addButton}
            >
              <Text style={styles.addButtonText}>Agregar al carrito</Text>
            </Pressable>
            <Link href="/menu" asChild>
              <Pressable accessibilityRole="link" style={styles.button}>
                <Text style={styles.buttonText}>Volver al menú</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      )}
    </PublicPage>
  );
}

function Message({ children, title }: { children: string; title: string }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.description}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.forestSurface, borderColor: colors.forestBorder, borderRadius: 22, borderWidth: 1, marginTop: spacing.lg, overflow: "hidden" },
  image: { backgroundColor: colors.forest, height: 240, width: "100%" },
  content: { gap: spacing.sm, padding: spacing.lg },
  title: { color: colors.forestText, fontSize: 28, fontWeight: "700" },
  price: { color: colors.forestAccent, fontSize: 20, fontWeight: "700" },
  description: { color: colors.forestMuted, fontSize: 16, lineHeight: 24 },
  addButton: { alignItems: "center", alignSelf: "stretch", backgroundColor: colors.forestAccent, borderRadius: 14, marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  addButtonText: { color: colors.forest, fontWeight: "700" },
  button: { alignItems: "center", alignSelf: "flex-start", backgroundColor: colors.forestAccent, borderRadius: 14, marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  buttonText: { color: colors.forest, fontWeight: "700" },
  message: { backgroundColor: colors.forestSurface, borderColor: colors.forestBorder, borderRadius: 20, borderWidth: 1, marginTop: spacing.lg, padding: spacing.lg },
  messageTitle: { color: colors.forestText, fontSize: 19, fontWeight: "700" },
});
