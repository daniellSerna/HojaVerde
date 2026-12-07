import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../src/theme";

export default function WelcomeScreen() {
  return (
    <View style={styles.screen}>
      <Image
        accessible={false}
        resizeMode="cover"
        source={require("../assets/welcome-background.png")}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.overlay} />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <View style={styles.leaf} />
            </View>
            <Text style={styles.brandName}>HOJAVERDE</Text>
            <Text style={styles.brandLocation}>KITCHEN PARK</Text>
          </View>

          <View style={styles.welcome}>
            <View style={styles.welcomeContent}>
              <Text style={styles.eyebrow}>RESTAURANTE</Text>
              <Text style={styles.title}>Bienvenido</Text>
              <View style={styles.divider} />
              <Text style={styles.description}>
                Descubre nuestro menú y vive una gran experiencia.
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityLabel="Ver menú"
              accessibilityRole="button"
              onPress={() => router.push("/menu")}
              style={({ pressed }) => [
                styles.actionButton,
                styles.menuButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MenuIcon />
              <Text style={styles.actionText}>Ver menú</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Acceso administrador"
              accessibilityRole="button"
              onPress={() => router.push("/(auth)/login")}
              style={({ pressed }) => [
                styles.actionButton,
                styles.adminButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <UserIcon />
              <Text style={styles.actionText}>Acceso administrador</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function MenuIcon() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.menuIcon}
    >
      <View style={styles.forkProngs}>
        <View style={styles.forkProng} />
        <View style={styles.forkProng} />
        <View style={styles.forkProng} />
        <View style={styles.forkProng} />
      </View>
      <View style={styles.forkNeck} />
      <View style={styles.forkStem} />
      <View style={styles.plate}>
        <View style={styles.plateCenter} />
      </View>
    </View>
  );
}

function UserIcon() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.userIcon}
    >
      <View style={styles.userHead} />
      <View style={styles.userShoulders} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.green,
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(8, 18, 9, 0.48)",
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingBottom: 28,
    paddingHorizontal: 28,
    paddingTop: 24,
  },
  brand: {
    alignItems: "center",
    gap: 4,
  },
  brandMark: {
    alignItems: "center",
    borderColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    marginBottom: 7,
    width: 44,
  },
  leaf: {
    backgroundColor: "#F4F2E8",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderTopLeftRadius: 16,
    height: 20,
    transform: [{ rotate: "45deg" }],
    width: 14,
  },
  brandName: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 4,
  },
  brandLocation: {
    color: "#E8ECDD",
    fontSize: 10,
    letterSpacing: 3,
  },
  welcome: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 36,
  },
  welcomeContent: {
    alignItems: "center",
    transform: [{ translateY: -120 }],
    width: "100%",
  },
  eyebrow: {
    color: "#E5EBD9",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 3,
  },
  title: {
    color: "#FFFFFF",
    fontFamily: "serif",
    fontSize: 50,
    fontStyle: "italic",
    fontWeight: "700",
    lineHeight: 60,
    marginTop: 8,
    textAlign: "center",
  },
  divider: {
    backgroundColor: "#D6E4CE",
    borderRadius: 2,
    height: 3,
    marginTop: 14,
    width: 76,
  },
  description: {
    color: "#F4F2E8",
    fontSize: 17,
    lineHeight: 25,
    marginTop: 20,
    maxWidth: 320,
    textAlign: "center",
  },
  actions: {
    alignItems: "stretch",
    gap: 14,
    width: "100%",
  },
  actionButton: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 36,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    minHeight: 68,
    maxWidth: 420,
    paddingHorizontal: 22,
    width: "100%",
  },
  menuButton: {
    backgroundColor: colors.green,
    borderColor: "#D6E4CE",
  },
  adminButton: {
    backgroundColor: "rgba(22, 43, 23, 0.94)",
    borderColor: "#B9C9AC",
  },
  buttonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  menuIcon: {
    height: 32,
    position: "relative",
    width: 48,
  },
  forkProngs: {
    flexDirection: "row",
    gap: 2,
    left: 36,
    position: "absolute",
    top: 2,
  },
  forkProng: {
    backgroundColor: "#F4F2E8",
    borderRadius: 2,
    height: 9,
    width: 1.5,
  },
  forkNeck: {
    backgroundColor: "#F4F2E8",
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    height: 7,
    left: 39,
    position: "absolute",
    top: 7,
    width: 6,
  },
  forkStem: {
    backgroundColor: "#F4F2E8",
    borderRadius: 2,
    height: 18,
    left: 41,
    position: "absolute",
    top: 12,
    width: 2.5,
  },
  plate: {
    alignItems: "center",
    borderColor: "#F4F2E8",
    borderRadius: 16,
    borderWidth: 2.5,
    height: 30,
    justifyContent: "center",
    position: "absolute",
    left: 0,
    top: 1,
    width: 30,
  },
  plateCenter: {
    borderColor: "#F4F2E8",
    borderRadius: 11,
    borderWidth: 1.25,
    height: 21,
    width: 21,
  },
  userIcon: {
    alignItems: "center",
    height: 30,
    justifyContent: "center",
    width: 44,
  },
  userHead: {
    borderColor: "#F4F2E8",
    borderRadius: 9,
    borderWidth: 2,
    height: 13,
    width: 13,
  },
  userShoulders: {
    borderColor: "#F4F2E8",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderWidth: 2,
    height: 10,
    marginTop: 2,
    width: 24,
  },
});
