/* eslint-disable react-hooks/refs -- the reveal controller intentionally owns native view refs. */
import { Link } from "expo-router";
import { PropsWithChildren, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { colors, spacing } from "../theme";
import { useSession } from "../auth/SessionContext";
import { useCart } from "../cart/CartContext";
import { getPublicBusiness } from "../services/publicApi";
import {
  createScrollRevealController,
  ScrollRevealContext,
} from "./scrollRevealContext";

type PublicPageProps = PropsWithChildren<{
  activeTab: "menu" | "about" | "cart";
  appearance?: "default" | "forest";
  backgroundImage?: ImageSourcePropType;
  showTopNavigation?: boolean;
}>;

export function PublicPage({
  activeTab,
  appearance = "default",
  backgroundImage,
  children,
  showTopNavigation = true,
}: PublicPageProps) {
  const isForest = appearance === "forest";
  const revealController = useMemo(
    () => createScrollRevealController(),
    [],
  );
  const { session, signOut } = useSession();
  const { itemCount } = useCart();
  const queryClient = useQueryClient();
  const businessQuery = usePublicBusiness();
  const businessName = businessQuery.data?.name || "HojaVerde kitchen Park";

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    revealController.setScrollTop(event.nativeEvent.contentOffset.y);
    revealController.setViewport(event.nativeEvent.layoutMeasurement.height);
  };

  return (
    <ScrollRevealContext.Provider value={revealController}>
      <SafeAreaView
        style={[styles.safeArea, isForest && styles.forestSafeArea]}
      >
        <View style={[styles.page, isForest && styles.forestPage]}>
          {backgroundImage ? (
            <>
              <Image
                accessible={false}
                pointerEvents="none"
                resizeMode="cover"
                source={backgroundImage}
                style={StyleSheet.absoluteFill}
              />
              <View
                pointerEvents="none"
                style={styles.backgroundImageOverlay}
              />
            </>
          ) : null}
          {showTopNavigation ? (
            <View style={[styles.navbar, isForest && styles.forestNavbar]}>
              <View style={styles.brandRow}>
                <View
                  style={[styles.leafMark, isForest && styles.forestLeafMark]}
                >
                  <View
                    style={[
                      styles.leafShape,
                      isForest && styles.forestLeafShape,
                    ]}
                  >
                    <View
                      style={[
                        styles.leafVein,
                        isForest && styles.forestLeafVein,
                      ]}
                    />
                  </View>
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.brand, isForest && styles.forestBrand]}
                >
                  {businessName}
                </Text>
                <Link
                  href={session ? roleHref(session.user.role) : "/(auth)/login"}
                  asChild
                >
                  <Pressable
                    accessibilityLabel={
                      session ? "Abrir módulo de equipo" : "Iniciar sesión"
                    }
                    accessibilityRole="link"
                    style={StyleSheet.flatten([
                      styles.adminButton,
                      isForest && styles.forestAdminButton,
                    ])}
                  >
                    <View
                      style={[
                        styles.userHead,
                        isForest && styles.forestUserIcon,
                      ]}
                    />
                    <View
                      style={[
                        styles.userShoulders,
                        isForest && styles.forestUserIcon,
                      ]}
                    />
                  </Pressable>
                </Link>
              </View>
              <View style={styles.links}>
                <Link
                  accessibilityRole="link"
                  href="/menu"
                  style={StyleSheet.flatten([
                    styles.navLink,
                    isForest && styles.forestNavLink,
                    activeTab === "menu" && styles.activeLink,
                    isForest && activeTab === "menu" && styles.forestActiveLink,
                  ])}
                >
                  Menú
                </Link>
                <Link
                  accessibilityRole="link"
                  href="/about"
                  style={StyleSheet.flatten([
                    styles.navLink,
                    isForest && styles.forestNavLink,
                    activeTab === "about" && styles.activeLink,
                    isForest &&
                      activeTab === "about" &&
                      styles.forestActiveLink,
                  ])}
                >
                  Conócenos
                </Link>
                {session ? (
                  <>
                    {session.user.role === "waiter" ? (
                      <Link
                        accessibilityRole="link"
                        href="/(waiter)/tables"
                        style={StyleSheet.flatten([
                          styles.navLink,
                          isForest && styles.forestNavLink,
                        ])}
                      >
                        Mesero
                      </Link>
                    ) : null}
                    {session.user.role === "cook" ? (
                      <Link
                        accessibilityRole="link"
                        href="/(kitchen)/board"
                        style={StyleSheet.flatten([
                          styles.navLink,
                          isForest && styles.forestNavLink,
                        ])}
                      >
                        Cocina
                      </Link>
                    ) : null}
                    {session.user.role === "manager" ? (
                      <Link
                        accessibilityRole="link"
                        href="/admin"
                        style={StyleSheet.flatten([
                          styles.navLink,
                          isForest && styles.forestNavLink,
                        ])}
                      >
                        Administración
                      </Link>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        signOut();
                        queryClient.clear();
                      }}
                      style={styles.logoutButton}
                    >
                      <Text
                        style={[
                          styles.navText,
                          isForest && styles.forestNavText,
                        ]}
                      >
                        Cerrar sesión
                      </Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            </View>
          ) : null}
          <ScrollView
            contentContainerStyle={styles.content}
            onLayout={(event) =>
              revealController.setViewport(event.nativeEvent.layout.height)
            }
            onScroll={handleScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            <View
              ref={revealController.setContentView}
              onLayout={revealController.refresh}
            >
              {children}
              <Text style={[styles.footer, isForest && styles.forestFooter]}>
                {businessName}
              </Text>
            </View>
          </ScrollView>
          <View style={[styles.footerNav, isForest && styles.forestFooterNav]}>
            <FooterLink href="/" icon="⌂" label="Inicio" forest={isForest} />
            <FooterLink
              active={activeTab === "menu"}
              href="/menu"
              icon="☰"
              label="Menú"
              forest={isForest}
            />
            <FooterLink
              active={activeTab === "cart"}
              href="/cart"
              icon="🛒"
              label={itemCount ? `Carrito (${itemCount})` : "Carrito"}
              forest={isForest}
            />
            <FooterLink
              href={session ? roleHref(session.user.role) : "/(auth)/login"}
              icon="▤"
              label="Pedidos"
              forest={isForest}
            />
          </View>
        </View>
      </SafeAreaView>
    </ScrollRevealContext.Provider>
  );
}

function FooterLink({
  active = false,
  forest,
  href,
  icon,
  label,
}: {
  active?: boolean;
  forest: boolean;
  href:
    | "/"
    | "/menu"
    | "/cart"
    | "/(auth)/login"
    | "/(waiter)/tables"
    | "/(kitchen)/board"
    | "/admin";
  icon: string;
  label: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="link"
        accessibilityState={{ selected: active }}
        style={styles.footerNavItem}
      >
        <Text
          style={[
            styles.footerNavIcon,
            forest && styles.forestFooterNavText,
            active && styles.activeFooterNavText,
            forest && active && styles.forestActiveFooterNavText,
          ]}
        >
          {icon}
        </Text>
        <Text
          style={[
            styles.footerNavLabel,
            forest && styles.forestFooterNavText,
            active && styles.activeFooterNavText,
            forest && active && styles.forestActiveFooterNavText,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Link>
  );
}

function usePublicBusiness() {
  return usePublicBusinessQuery();
}

function usePublicBusinessQuery() {
  return useQuery({
    queryKey: ["public-business"],
    queryFn: getPublicBusiness,
    staleTime: 60_000,
  });
}

function roleHref(role: "waiter" | "cook" | "manager") {
  if (role === "waiter") return "/(waiter)/tables" as const;
  if (role === "cook") return "/(kitchen)/board" as const;
  return "/admin" as const;
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  forestSafeArea: {
    backgroundColor: colors.forest,
  },
  page: {
    backgroundColor: colors.background,
    flex: 1,
    marginHorizontal: "auto",
    maxWidth: 760,
    width: "100%",
  },
  forestPage: {
    backgroundColor: colors.forest,
  },
  backgroundImageOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(5, 20, 12, 0.62)",
  },
  navbar: {
    backgroundColor: colors.background,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  forestNavbar: {
    backgroundColor: colors.forest,
    borderBottomColor: colors.forestBorder,
  },
  brandRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  leafMark: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 16,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  forestLeafMark: {
    backgroundColor: colors.forestAccent,
  },
  leafShape: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 12,
    height: 17,
    justifyContent: "center",
    transform: [{ rotate: "45deg" }],
    width: 12,
  },
  forestLeafShape: {
    backgroundColor: colors.forest,
  },
  leafVein: {
    backgroundColor: colors.green,
    height: 12,
    width: 1,
  },
  forestLeafVein: {
    backgroundColor: colors.forestAccent,
  },
  brand: {
    color: colors.green,
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
  },
  forestBrand: {
    color: colors.forestText,
  },
  adminButton: {
    alignItems: "center",
    backgroundColor: colors.greenSoft,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    overflow: "hidden",
    width: 42,
  },
  forestAdminButton: {
    backgroundColor: colors.forestSurface,
    borderColor: colors.forestBorder,
  },
  userHead: {
    backgroundColor: colors.green,
    borderRadius: 6,
    height: 9,
    marginTop: 1,
    width: 9,
  },
  forestUserIcon: {
    backgroundColor: colors.forestAccent,
  },
  userShoulders: {
    backgroundColor: colors.green,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    height: 9,
    marginTop: 2,
    width: 18,
  },
  links: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  navLink: {
    color: colors.muted,
    fontSize: 13,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  navText: {
    color: colors.muted,
    fontSize: 13,
  },
  logoutButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  forestNavLink: {
    color: colors.forestMuted,
  },
  forestNavText: {
    color: colors.forestMuted,
  },
  activeLink: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    color: colors.green,
    fontWeight: "700",
  },
  forestActiveLink: {
    backgroundColor: colors.forestSurface,
    color: colors.forestAccent,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    paddingTop: spacing.xs,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    paddingBottom: spacing.xl,
    paddingTop: spacing.xl,
    textAlign: "center",
  },
  forestFooter: {
    color: colors.forestMuted,
  },
  footerNav: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  forestFooterNav: {
    backgroundColor: colors.forest,
    borderTopColor: colors.forestBorder,
  },
  footerNavItem: {
    alignItems: "center",
    flex: 1,
    gap: 2,
    paddingVertical: spacing.xs,
  },
  footerNavIcon: {
    color: colors.muted,
    fontSize: 19,
    lineHeight: 22,
  },
  footerNavLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  activeFooterNavText: {
    color: colors.green,
    fontWeight: "700",
  },
  forestFooterNavText: {
    color: colors.forestMuted,
  },
  forestActiveFooterNavText: {
    color: colors.forestAccent,
  },
});
