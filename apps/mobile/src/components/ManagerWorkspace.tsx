import type {
  CreateMenuItemInput,
  MenuCategory,
  MenuItem,
  PublicBusinessSettings,
  Staff,
} from "@hojaverde/contracts";
import type { PropsWithChildren, ComponentProps } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "expo-router";
import { useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteGate } from "../auth/RouteGate";
import { useSession } from "../auth/SessionContext";
import {
  createMenuCategory,
  createMenuItem,
  createStaff,
  deleteMenuCategory,
  deleteMenuItem,
  getAdminCategories,
  getAdminMenu,
  getStaff,
  updateBusinessSettings,
  updateMenuCategory,
  updateMenuItem,
  updateStaff,
} from "../services/managerApi";
import { getPublicBusiness } from "../services/publicApi";
import { colors, spacing } from "../theme";

type ManagerView = "menu" | "categories" | "business" | "staff";
type StaffRole = Staff["role"];

const viewTitles: Record<ManagerView, string> = {
  menu: "Menú",
  categories: "Categorías",
  business: "Negocio",
  staff: "Equipo",
};
const managementBackground = require("../../assets/menu/menu-background.png");
const brandLogo = require("../../assets/hojaverde-logo.png");

export function ManagerWorkspace({ view }: { view: ManagerView }) {
  return (
    <RouteGate allowedRole="manager">
      <ManagerContent view={view} />
    </RouteGate>
  );
}

function ManagerContent({ view }: { view: ManagerView }) {
  const { session, signOut } = useSession();
  const token = session?.accessToken ?? "";
  const client = useQueryClient();
  const menuQuery = useQuery({
    queryKey: ["admin-menu"],
    queryFn: () => getAdminMenu(token),
    enabled: Boolean(token) && view === "menu",
  });
  const categoriesQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => getAdminCategories(token),
    enabled: Boolean(token) && (view === "categories" || view === "menu"),
  });
  const staffQuery = useQuery({
    queryKey: ["admin-staff"],
    queryFn: () => getStaff(token),
    enabled: Boolean(token) && view === "staff",
  });
  const businessQuery = useQuery({
    queryKey: ["public-business"],
    queryFn: getPublicBusiness,
    enabled: view === "business",
  });

  const removeSession = () => {
    signOut();
    client.clear();
  };

  return (
    <View style={styles.screen}>
      <Image
        accessible={false}
        pointerEvents="none"
        resizeMode="cover"
        source={managementBackground}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.backgroundOverlay} />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <Image
                accessible={false}
                source={brandLogo}
                style={styles.brandLogo}
              />
              <View style={styles.brandCopy}>
                <Text style={styles.eyebrow}>GESTIÓN ADMINISTRATIVA</Text>
                <Text style={styles.brandName}>HojaVerde</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={removeSession}
                style={styles.logout}
              >
                <Text style={styles.logoutText}>Salir</Text>
              </Pressable>
            </View>
            <Text style={styles.title}>{viewTitles[view]}</Text>
            <Text style={styles.description}>
              Sesión de {session?.user.displayName}. Administra la operación del
              restaurante desde aquí.
            </Text>
          </View>
          <View style={styles.tabs}>
            <Link href="/admin" asChild>
              <Pressable
                accessibilityRole="link"
                style={({ pressed }) => [
                  styles.tab,
                  pressed && styles.tabPressed,
                ]}
              >
                <Text style={styles.tabText}>Panel</Text>
              </Pressable>
            </Link>
            {(["menu", "categories", "business", "staff"] as ManagerView[]).map(
              (tab) => (
                <Link
                  href={
                    tab === "menu"
                      ? "/admin/menu"
                      : `/admin/${tab === "business" ? "business" : tab === "staff" ? "staff" : "categories"}`
                  }
                  key={tab}
                  asChild
                >
                  <Pressable
                    accessibilityRole="link"
                    accessibilityState={{ selected: view === tab }}
                    style={({ pressed }) => [
                      styles.tab,
                      view === tab && styles.activeTab,
                      pressed && styles.tabPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        view === tab && styles.activeTabText,
                      ]}
                    >
                      {viewTitles[tab]}
                    </Text>
                  </Pressable>
                </Link>
              ),
            )}
          </View>

          {view === "menu" ? (
            <MenuManager
              categories={categoriesQuery.data ?? []}
              items={menuQuery.data ?? []}
              error={menuQuery.error ?? categoriesQuery.error}
              loading={menuQuery.isLoading || categoriesQuery.isLoading}
              token={token}
              onRefresh={() => {
                void menuQuery.refetch();
                void categoriesQuery.refetch();
              }}
            />
          ) : null}
          {view === "categories" ? (
            <CategoryManager
              categories={categoriesQuery.data ?? []}
              error={categoriesQuery.error}
              loading={categoriesQuery.isLoading}
              token={token}
            />
          ) : null}
          {view === "business" ? (
            <BusinessManager
              business={businessQuery.data}
              error={businessQuery.error}
              loading={businessQuery.isLoading}
              token={token}
            />
          ) : null}
          {view === "staff" ? (
            <StaffManager
              error={staffQuery.error}
              loading={staffQuery.isLoading}
              staff={staffQuery.data ?? []}
              token={token}
            />
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

type MenuDraft = {
  name: string;
  description: string;
  price: string;
  cost: string;
  date: string;
  categoryId: string;
  available: boolean;
};

function blankMenuDraft(): MenuDraft {
  return {
    name: "",
    description: "",
    price: "",
    cost: "",
    date: new Date().toISOString().slice(0, 10),
    categoryId: "",
    available: false,
  };
}

function normalizeMoneyInput(value: string): string | null {
  const raw = value.trim().replace(/\s/g, "").replace(/\$/g, "").replace(/COP/gi, "");
  if (!raw || !/^[\d.,]+$/.test(raw)) return null;

  const separators = [...raw.matchAll(/[.,]/g)];
  let whole = raw;
  let fraction = "";
  if (separators.length > 0) {
    const lastSeparator = separators[separators.length - 1];
    const decimalDigits = raw.length - (lastSeparator.index ?? 0) - 1;
    if (decimalDigits > 0 && decimalDigits <= 2) {
      whole = raw.slice(0, lastSeparator.index).replace(/[.,]/g, "");
      fraction = raw.slice((lastSeparator.index ?? 0) + 1);
    } else {
      const groups = raw.split(/[.,]/);
      if (
        groups[0].length > 3 ||
        groups.slice(1).some((group) => group.length !== 3)
      ) {
        return null;
      }
      whole = groups.join("");
    }
  }

  const normalizedWhole = whole.replace(/^0+(?=\d)/, "");
  if (!/^\d{1,10}$/.test(normalizedWhole)) return null;
  return `${normalizedWhole}.${fraction.padEnd(2, "0")}`;
}

function MenuManager({
  categories,
  error,
  items,
  loading,
  onRefresh,
  token,
}: {
  categories: MenuCategory[];
  error: unknown;
  items: MenuItem[];
  loading: boolean;
  onRefresh: () => void;
  token: string;
}) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<MenuDraft>(blankMenuDraft);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [formError, setFormError] = useState(false);
  const save = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: CreateMenuItemInput }) =>
      id ? updateMenuItem(token, id, input) : createMenuItem(token, input),
    onSuccess: () => {
      setDraft(blankMenuDraft());
      setEditing(null);
      setFormError(false);
      void client.invalidateQueries({ queryKey: ["admin-menu"] });
      void client.invalidateQueries({ queryKey: ["public-menu"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteMenuItem(token, id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin-menu"] });
      void client.invalidateQueries({ queryKey: ["public-menu"] });
    },
  });

  const submit = () => {
    const price = normalizeMoneyInput(draft.price);
    const cost = draft.cost.trim()
      ? normalizeMoneyInput(draft.cost)
      : null;
    if (!price || (draft.cost.trim() && !cost)) {
      setFormError(true);
      return;
    }
    setFormError(false);
    save.mutate({
      id: editing?.id ?? null,
      input: {
        name: draft.name.trim(),
        description: draft.description,
        price,
        cost,
        date: draft.date,
        categoryId: draft.categoryId || null,
        available: draft.available,
      },
    });
  };

  return (
    <>
      <Panel title={editing ? "Editar plato" : "Agregar plato"}>
        <Field label="Nombre" onChangeText={(name) => setDraft({ ...draft, name })} value={draft.name} />
        <Field label="Descripción" multiline onChangeText={(description) => setDraft({ ...draft, description })} value={draft.description} />
        <View style={styles.row}>
          <Field label="Precio público (COP)" keyboardType="decimal-pad" onChangeText={(price) => setDraft({ ...draft, price })} value={draft.price} />
          <Field label="Costo interno (COP, opcional)" keyboardType="decimal-pad" onChangeText={(cost) => setDraft({ ...draft, cost })} value={draft.cost} />
        </View>
        <Field label="Fecha (AAAA-MM-DD)" onChangeText={(date) => setDraft({ ...draft, date })} value={draft.date} />
        <Text style={styles.fieldLabel}>Categoría</Text>
        <View style={styles.choices}>
          <Choice active={!draft.categoryId} label="Sin categoría" onPress={() => setDraft({ ...draft, categoryId: "" })} />
          {categories.filter((category) => category.active).map((category) => (
            <Choice
              active={draft.categoryId === category.id}
              key={category.id}
              label={category.name}
              onPress={() => setDraft({ ...draft, categoryId: category.id })}
            />
          ))}
        </View>
        <Choice
          active={draft.available}
          label={draft.available ? "Disponible públicamente" : "Guardar como borrador"}
          onPress={() => setDraft({ ...draft, available: !draft.available })}
        />
        {formError || save.error ? <ErrorText error={save.error ?? new Error("invalid input")} /> : null}
        <View style={styles.row}>
          <Action disabled={save.isPending} label={save.isPending ? "Guardando…" : editing ? "Guardar cambios" : "Crear plato"} onPress={submit} />
          {editing ? <SecondaryAction label="Cancelar" onPress={() => { setEditing(null); setDraft(blankMenuDraft()); }} /> : null}
        </View>
      </Panel>
      <Panel title="Platos registrados">
        <ErrorOrLoading error={error} loading={loading} onRefresh={onRefresh} />
        {remove.error ? <ErrorText error={remove.error} /> : null}
        {!loading && !error && !items.length ? <Text style={styles.helper}>No hay platos registrados.</Text> : null}
        {items.map((item) => (
          <View key={item.id} style={styles.record}>
            <Text style={styles.recordTitle}>{item.name}</Text>
            <Text style={styles.helper}>
              Precio público: {item.price} · Costo interno: {item.cost ?? "No definido"}
            </Text>
            <Text style={styles.helper}>{item.categoryName ?? "Sin categoría"} · {item.available ? "Disponible" : "Borrador"}{item.deletedAt ? " · Eliminado" : ""}</Text>
            <View style={styles.row}>
              <SecondaryAction label="Editar" onPress={() => {
                setEditing(item);
                setDraft({
                  name: item.name,
                  description: item.description,
                  price: item.price,
                  cost: item.cost ?? "",
                  date: item.date,
                  categoryId: item.categoryId ?? "",
                  available: item.available,
                });
              }} />
              {!item.deletedAt ? <DangerAction label="Retirar" onPress={() => remove.mutate(item.id)} /> : null}
            </View>
          </View>
        ))}
      </Panel>
    </>
  );
}

function CategoryManager({
  categories,
  error,
  loading,
  token,
}: {
  categories: MenuCategory[];
  error: unknown;
  loading: boolean;
  token: string;
}) {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<MenuCategory | null>(null);
  const save = useMutation({
    mutationFn: () =>
      editing
        ? updateMenuCategory(token, editing.id, { name })
        : createMenuCategory(token, { name }),
    onSuccess: () => {
      setName("");
      setEditing(null);
      void client.invalidateQueries({ queryKey: ["admin-categories"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteMenuCategory(token, id),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin-categories"] }),
  });
  const toggleActive = useMutation({
    mutationFn: ({ category, active }: { category: MenuCategory; active: boolean }) =>
      updateMenuCategory(token, category.id, { active }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin-categories"] }),
  });

  return (
    <Panel title={editing ? "Editar categoría" : "Agregar categoría"}>
      <Field label="Nombre de categoría" onChangeText={setName} value={name} />
      {save.error ? <ErrorText error={save.error} /> : null}
      <View style={styles.row}>
        <Action label={save.isPending ? "Guardando…" : editing ? "Guardar cambios" : "Crear categoría"} onPress={() => save.mutate()} />
        {editing ? <SecondaryAction label="Cancelar" onPress={() => { setEditing(null); setName(""); }} /> : null}
      </View>
      <View style={styles.recordList}>
        <Text style={styles.sectionTitle}>Categorías</Text>
        <ErrorOrLoading error={error} loading={loading} />
        {remove.error ? <ErrorText error={remove.error} /> : null}
        {toggleActive.error ? <ErrorText error={toggleActive.error} /> : null}
        {categories.map((category) => (
          <View key={category.id} style={styles.record}>
            <Text style={styles.recordTitle}>{category.name}</Text>
            <Text style={styles.helper}>{category.active ? "Activa" : "Inactiva"}</Text>
            <View style={styles.row}>
              <SecondaryAction label="Editar" onPress={() => { setEditing(category); setName(category.name); }} />
              <SecondaryAction
                label={category.active ? "Desactivar" : "Activar"}
                onPress={() => toggleActive.mutate({ category, active: !category.active })}
              />
              {category.active ? <DangerAction label="Retirar" onPress={() => remove.mutate(category.id)} /> : null}
            </View>
          </View>
        ))}
      </View>
    </Panel>
  );
}

const businessFields: { key: keyof PublicBusinessSettings; label: string }[] = [
  { key: "name", label: "Nombre" },
  { key: "welcomeMessage", label: "Mensaje de bienvenida" },
  { key: "history", label: "Historia" },
  { key: "philosophy", label: "Filosofía" },
  { key: "address", label: "Dirección" },
  { key: "locationUrl", label: "Enlace de ubicación" },
  { key: "openingHours", label: "Horario" },
  { key: "whatsappUrl", label: "WhatsApp URL" },
  { key: "instagramUrl", label: "Instagram URL" },
  { key: "facebookUrl", label: "Facebook URL" },
  { key: "tiktokUrl", label: "TikTok URL" },
];

function BusinessManager({
  business,
  error,
  loading,
  token,
}: {
  business: PublicBusinessSettings | undefined;
  error: unknown;
  loading: boolean;
  token: string;
}) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Partial<PublicBusinessSettings>>({});
  const save = useMutation({
    mutationFn: () => updateBusinessSettings(token, draft),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["public-business"] }),
  });

  return (
    <Panel title="Información pública del negocio">
      <Text style={styles.helper}>
        Los campos vacíos se guardan como no definidos y no aparecerán en la página pública.
      </Text>
      <ErrorOrLoading error={error} loading={loading} />
      {business ? businessFields.map(({ key, label }) => (
        <Field
          key={key}
          label={label}
          multiline={["welcomeMessage", "history", "philosophy", "openingHours"].includes(key)}
          onChangeText={(value) => setDraft((current) => ({ ...current, [key]: value.trim() ? value : null }))}
          value={key in draft ? draft[key] ?? "" : business[key] ?? ""}
        />
      )) : null}
      {save.error ? <ErrorText error={save.error} /> : null}
      <Action label={save.isPending ? "Guardando…" : "Guardar información"} onPress={() => save.mutate()} />
    </Panel>
  );
}

function StaffManager({
  error,
  loading,
  staff,
  token,
}: {
  error: unknown;
  loading: boolean;
  staff: Staff[];
  token: string;
}) {
  const client = useQueryClient();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("waiter");
  const create = useMutation({
    mutationFn: () => createStaff(token, { username, displayName, password, role }),
    onSuccess: () => {
      setUsername("");
      setDisplayName("");
      setPassword("");
      void client.invalidateQueries({ queryKey: ["admin-staff"] });
    },
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { role?: StaffRole; active?: boolean } }) =>
      updateStaff(token, id, input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["admin-staff"] }),
  });

  return (
    <>
      <Panel title="Agregar integrante">
        <Field label="Usuario" autoCapitalize="none" onChangeText={setUsername} value={username} />
        <Field label="Nombre para mostrar" onChangeText={setDisplayName} value={displayName} />
        <Field label="Contraseña (mínimo 12 caracteres)" secureTextEntry onChangeText={setPassword} value={password} />
        <Text style={styles.fieldLabel}>Rol</Text>
        <View style={styles.choices}>
          {(["waiter", "cook", "manager"] as StaffRole[]).map((value) => (
            <Choice active={role === value} key={value} label={roleLabel(value)} onPress={() => setRole(value)} />
          ))}
        </View>
        {create.error ? <ErrorText error={create.error} /> : null}
        <Action label={create.isPending ? "Creando…" : "Crear cuenta"} onPress={() => create.mutate()} />
      </Panel>
      <Panel title="Personal registrado">
        <ErrorOrLoading error={error} loading={loading} />
        {staff.map((member) => (
          <StaffRecord
            key={member.id}
            member={member}
            onActiveChange={() => update.mutate({ id: member.id, input: { active: !member.active } })}
            onRoleChange={() => update.mutate({ id: member.id, input: { role: nextRole(member.role) } })}
          />
        ))}
      </Panel>
    </>
  );
}

function StaffRecord({
  member,
  onActiveChange,
  onRoleChange,
}: {
  member: Staff;
  onActiveChange: () => void;
  onRoleChange: () => void;
}) {
  return (
    <View style={styles.record}>
      <Text style={styles.recordTitle}>{member.displayName}</Text>
      <Text style={styles.helper}>@{member.username} · {roleLabel(member.role)} · {member.active ? "Activo" : "Inactivo"}</Text>
      <View style={styles.row}>
        <SecondaryAction label="Cambiar rol" onPress={onRoleChange} />
        <SecondaryAction label={member.active ? "Desactivar" : "Activar"} onPress={onActiveChange} />
      </View>
    </View>
  );
}

function nextRole(role: StaffRole): StaffRole {
  if (role === "waiter") return "cook";
  if (role === "cook") return "manager";
  return "waiter";
}

function roleLabel(role: StaffRole) {
  if (role === "waiter") return "Mesero";
  if (role === "cook") return "Cocina";
  return "Gerencia";
}

function Panel({ children, title }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.panel}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Field({
  label,
  multiline,
  ...props
}: ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        autoCapitalize={
          props.autoCapitalize ??
          (props.secureTextEntry ? "none" : "sentences")
        }
        autoCorrect={props.autoCorrect ?? !props.secureTextEntry}
        keyboardType={props.keyboardType ?? "default"}
        multiline={multiline}
        placeholderTextColor={colors.forestMuted}
        style={[styles.input, multiline && styles.multiline]}
      />
    </View>
  );
}

function Choice({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, active && styles.activeChoice]}>
      <Text style={[styles.choiceText, active && styles.activeChoiceText]}>{label}</Text>
    </Pressable>
  );
}

function Action({
  disabled = false,
  label,
  onPress,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        disabled && styles.disabledAction,
        pressed && !disabled && styles.pressedAction,
      ]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.secondaryAction}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

function DangerAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.dangerAction}>
      <Text style={styles.dangerText}>{label}</Text>
    </Pressable>
  );
}

function ErrorOrLoading({
  error,
  loading,
  onRefresh,
}: {
  error: unknown;
  loading: boolean;
  onRefresh?: () => void;
}) {
  if (loading) return <Text style={styles.helper}>Cargando desde la API…</Text>;
  if (error) {
    return (
      <>
        <ErrorText error={error} />
        {onRefresh ? <SecondaryAction label="Reintentar" onPress={onRefresh} /> : null}
      </>
    );
  }
  return null;
}

function ErrorText({ error }: { error: unknown }) {
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {error instanceof Error ? error.message : "Ocurrió un error inesperado."}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.forest, flex: 1 },
  backgroundOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(5, 20, 12, 0.62)",
  },
  safeArea: { flex: 1 },
  content: {
    alignSelf: "center",
    gap: spacing.md,
    maxWidth: 760,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    width: "100%",
  },
  hero: {
    backgroundColor: "rgba(12, 35, 22, 0.94)",
    borderColor: "rgba(181, 211, 155, 0.45)",
    borderRadius: 22,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  heroTop: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  brandLogo: { height: 46, width: 46 },
  brandCopy: { flex: 1, gap: 2 },
  brandName: { color: colors.forestText, fontSize: 17, fontWeight: "800" },
  eyebrow: {
    color: colors.forestAccent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  title: {
    color: colors.forestText,
    fontSize: 28,
    fontWeight: "800",
    marginTop: spacing.xs,
  },
  description: {
    color: colors.forestMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  logout: {
    backgroundColor: "rgba(183, 199, 181, 0.12)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  logoutText: { color: colors.forestText, fontSize: 12, fontWeight: "700" },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  tab: {
    alignItems: "center",
    backgroundColor: "rgba(12, 35, 22, 0.9)",
    borderColor: "rgba(183, 199, 181, 0.28)",
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  tabText: { color: colors.forestMuted, fontSize: 12, fontWeight: "700" },
  activeTab: {
    backgroundColor: colors.forestAccent,
    borderColor: colors.forestAccent,
  },
  activeTabText: { color: colors.forest },
  tabPressed: { opacity: 0.78 },
  panel: {
    backgroundColor: "rgba(12, 35, 22, 0.94)",
    borderColor: "rgba(181, 211, 155, 0.38)",
    borderRadius: 22,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md,
  },
  sectionTitle: {
    color: colors.forestText,
    fontSize: 19,
    fontWeight: "800",
  },
  helper: { color: colors.forestMuted, fontSize: 13, lineHeight: 20 },
  field: { flex: 1, gap: spacing.xs },
  fieldLabel: {
    color: colors.forestMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    backgroundColor: "rgba(5, 20, 12, 0.7)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 13,
    borderWidth: 1,
    color: colors.forestText,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multiline: { minHeight: 82, textAlignVertical: "top" },
  row: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  choice: {
    backgroundColor: "rgba(5, 20, 12, 0.7)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  activeChoice: {
    backgroundColor: colors.forestAccent,
    borderColor: colors.forestAccent,
  },
  choiceText: { color: colors.forestText, fontSize: 12, fontWeight: "600" },
  activeChoiceText: { color: colors.forest },
  action: {
    alignItems: "center",
    backgroundColor: colors.forestAccent,
    borderRadius: 14,
    justifyContent: "center",
    minHeight: 46,
    paddingHorizontal: spacing.md,
  },
  disabledAction: { opacity: 0.6 },
  pressedAction: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  actionText: { color: colors.forest, fontSize: 13, fontWeight: "800" },
  secondaryAction: {
    alignItems: "center",
    backgroundColor: "rgba(183, 199, 181, 0.15)",
    borderColor: "rgba(183, 199, 181, 0.28)",
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: spacing.md,
  },
  secondaryText: { color: colors.forestText, fontSize: 13, fontWeight: "700" },
  dangerAction: {
    alignItems: "center",
    backgroundColor: "rgba(161, 42, 37, 0.16)",
    borderColor: "rgba(255, 177, 168, 0.6)",
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: spacing.md,
  },
  dangerText: { color: "#FFB1A8", fontSize: 13, fontWeight: "700" },
  recordList: { gap: spacing.sm, marginTop: spacing.lg },
  record: {
    backgroundColor: "rgba(5, 20, 12, 0.55)",
    borderColor: "rgba(183, 199, 181, 0.2)",
    borderRadius: 15,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  recordTitle: { color: colors.forestText, fontSize: 16, fontWeight: "800" },
  error: { color: "#FFB1A8", fontSize: 13, lineHeight: 20 },
});
