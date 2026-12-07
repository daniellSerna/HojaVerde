import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "../../src/auth/SessionContext";
import { ApiError } from "../../src/services/api";
import { login } from "../../src/services/authApi";
import { colors, spacing } from "../../src/theme";

const menuBackground = require("../../assets/menu/menu-background.png");

export default function LoginScreen() {
  const { signIn } = useSession();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (isSubmitting) return;
    if (!username.trim() || password.length === 0) {
      setError("Introduzca credenciales");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const value = await login({ username: username.trim(), password });
      queryClient.clear();
      signIn(value);
      setPassword("");
      if (value.user.role === "waiter") router.replace("/(waiter)/tables");
      else if (value.user.role === "cook") router.replace("/(kitchen)/board");
      else router.replace("/admin");
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        (requestError.status === 400 || requestError.status === 401)
      ) {
        setError("Credenciales incorrectas");
      } else {
        setError("No se pudo iniciar sesión. Verifica tu conexión e inténtalo de nuevo.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Image
        accessible={false}
        pointerEvents="none"
        resizeMode="cover"
        source={menuBackground}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.overlay} />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardArea}
        >
          <Pressable
            accessibilityLabel="Volver"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.replace("/menu")}
            style={styles.backButton}
          >
            <Text style={styles.backArrow}>←</Text>
          </Pressable>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.brand}>
              <View style={styles.brandLeaves}>
                <View style={[styles.leaf, styles.leftLeaf]} />
                <View style={[styles.leaf, styles.rightLeaf]} />
              </View>
              <Text style={styles.brandName}>
                Hoja<Text style={styles.brandAccent}>Verde</Text>
              </Text>
              <View style={styles.restaurantLabel}>
                <View style={styles.brandRule} />
                <Text style={styles.restaurantText}>RESTAURANTE</Text>
                <View style={styles.brandRule} />
              </View>
            </View>

            <View style={styles.form}>
              <Text style={styles.title}>Acceso Administrativo</Text>
              <Text style={styles.description}>
                Inicia sesión para gestionar el restaurante
              </Text>

              <View style={styles.inputRow}>
                <UserIcon />
                <TextInput
                  accessibilityLabel="Usuario"
                  autoCapitalize="none"
                  autoComplete="username"
                  autoCorrect={false}
                  onChangeText={setUsername}
                  onSubmitEditing={() => undefined}
                  placeholder="Usuario"
                  placeholderTextColor={colors.forestMuted}
                  returnKeyType="next"
                  style={styles.input}
                  textContentType="username"
                  value={username}
                />
              </View>

              <View style={styles.inputRow}>
                <LockIcon />
                <TextInput
                  accessibilityLabel="Contraseña"
                  autoCapitalize="none"
                  autoComplete="current-password"
                  onChangeText={setPassword}
                  onSubmitEditing={() => void submit()}
                  placeholder="Contraseña"
                  placeholderTextColor={colors.forestMuted}
                  returnKeyType="go"
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  textContentType="password"
                  value={password}
                />
                <Pressable
                  accessibilityLabel={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  accessibilityRole="button"
                  accessibilityState={{ selected: showPassword }}
                  hitSlop={8}
                  onPress={() => setShowPassword((visible) => !visible)}
                  style={styles.visibilityButton}
                >
                  <PasswordVisibilityIcon visible={showPassword} />
                </Pressable>
              </View>

              {error ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void submit()}
                style={({ pressed }) => [
                  styles.submitButton,
                  isSubmitting && styles.disabled,
                  pressed && !isSubmitting && styles.buttonPressed,
                ]}
              >
                <Text style={styles.submitText}>
                  {isSubmitting ? "Ingresando…" : "Iniciar Sesión"}
                </Text>
                <Text style={styles.submitArrow}>→</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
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

function LockIcon() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.lockIcon}
    >
      <View style={styles.lockShackle} />
      <View style={styles.lockBody}>
        <View style={styles.lockPlusVertical} />
        <View style={styles.lockPlusHorizontal} />
      </View>
    </View>
  );
}

function PasswordVisibilityIcon({ visible }: { visible: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.eyeIcon}
    >
      <View style={styles.eyeOutline}>
        <View style={styles.eyePupil} />
      </View>
      {!visible ? <View style={styles.eyeSlash} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.forest,
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(4, 22, 12, 0.58)",
  },
  safeArea: {
    flex: 1,
  },
  keyboardArea: {
    flex: 1,
  },
  backButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(18, 53, 31, 0.8)",
    borderColor: "rgba(183, 199, 181, 0.5)",
    borderRadius: 22,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    marginLeft: spacing.lg,
    marginTop: spacing.sm,
    width: 48,
  },
  backArrow: {
    color: colors.forestText,
    fontSize: 32,
    lineHeight: 36,
    marginTop: -4,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: spacing.xl,
    paddingHorizontal: 28,
    paddingTop: spacing.md,
  },
  brand: {
    alignItems: "center",
    marginBottom: 52,
  },
  brandLeaves: {
    alignItems: "flex-end",
    flexDirection: "row",
    height: 64,
    justifyContent: "center",
    width: 104,
  },
  leaf: {
    borderColor: colors.forestAccent,
    borderTopLeftRadius: 42,
    borderTopRightRadius: 4,
    borderWidth: 3,
    height: 54,
    position: "absolute",
    width: 34,
  },
  leftLeaf: {
    left: 18,
    top: 10,
    transform: [{ rotate: "-42deg" }],
  },
  rightLeaf: {
    left: 52,
    top: 0,
    transform: [{ rotate: "24deg" }],
  },
  brandName: {
    color: colors.forestText,
    fontSize: 42,
    fontWeight: "700",
    letterSpacing: -1.5,
    lineHeight: 50,
    marginTop: 4,
  },
  brandAccent: {
    color: colors.forestAccent,
  },
  restaurantLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: 4,
  },
  brandRule: {
    backgroundColor: colors.forestText,
    height: 1,
    width: 28,
  },
  restaurantText: {
    color: colors.forestText,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 5,
  },
  form: {
    gap: spacing.md,
    width: "100%",
  },
  title: {
    color: colors.forestText,
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 34,
    textAlign: "center",
  },
  description: {
    color: colors.forestMuted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.md,
    textAlign: "center",
  },
  inputRow: {
    alignItems: "center",
    backgroundColor: "rgba(19, 53, 32, 0.86)",
    borderColor: "rgba(181, 211, 155, 0.48)",
    borderRadius: 22,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 62,
    paddingHorizontal: spacing.md,
  },
  input: {
    color: colors.forestText,
    flex: 1,
    fontSize: 16,
    minHeight: 58,
    paddingVertical: spacing.sm,
  },
  userIcon: {
    alignItems: "center",
    height: 32,
    justifyContent: "center",
    width: 34,
  },
  userHead: {
    borderColor: colors.forestText,
    borderRadius: 8,
    borderWidth: 2,
    height: 14,
    width: 14,
  },
  userShoulders: {
    borderColor: colors.forestText,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderWidth: 2,
    height: 11,
    marginTop: 2,
    width: 27,
  },
  lockIcon: {
    alignItems: "center",
    height: 32,
    justifyContent: "flex-end",
    width: 34,
  },
  lockShackle: {
    borderColor: colors.forestText,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    borderWidth: 2,
    borderBottomWidth: 0,
    height: 15,
    position: "absolute",
    top: 0,
    width: 17,
  },
  lockBody: {
    alignItems: "center",
    borderColor: colors.forestText,
    borderRadius: 5,
    borderWidth: 2,
    height: 19,
    justifyContent: "center",
    position: "relative",
    width: 27,
  },
  lockPlusVertical: {
    backgroundColor: colors.forestText,
    height: 9,
    position: "absolute",
    width: 2,
  },
  lockPlusHorizontal: {
    backgroundColor: colors.forestText,
    height: 2,
    position: "absolute",
    width: 9,
  },
  visibilityButton: {
    alignItems: "center",
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  eyeIcon: {
    alignItems: "center",
    height: 24,
    justifyContent: "center",
    position: "relative",
    width: 30,
  },
  eyeOutline: {
    alignItems: "center",
    borderColor: colors.forestText,
    borderRadius: 14,
    borderWidth: 2,
    height: 16,
    justifyContent: "center",
    width: 27,
  },
  eyePupil: {
    backgroundColor: colors.forestText,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  eyeSlash: {
    backgroundColor: colors.forestText,
    height: 2,
    position: "absolute",
    transform: [{ rotate: "45deg" }],
    width: 34,
  },
  error: {
    color: "#FFD4CE",
    fontSize: 13,
    textAlign: "center",
  },
  submitButton: {
    alignItems: "center",
    backgroundColor: colors.forestAccent,
    borderColor: "#D0E7AE",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    marginTop: spacing.md,
    minHeight: 66,
    paddingHorizontal: spacing.lg,
    position: "relative",
  },
  submitText: {
    color: colors.forest,
    fontSize: 19,
    fontWeight: "800",
  },
  submitArrow: {
    color: colors.forest,
    fontSize: 32,
    lineHeight: 38,
    position: "absolute",
    right: spacing.lg,
    top: 11,
  },
  disabled: {
    opacity: 0.65,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
});
