import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Field, Notice, Result } from "@/components/blocks";
import { Mark } from "@/components/logo";
import { Body, Button, Display, Italic, Poster } from "@/components/ui";
import { API } from "@/lib/api";
import { useAction } from "@/lib/data";
import { useSession } from "@/lib/session";
import { c } from "@/theme";

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { signIn, setupNeeded } = useSession();
  const act = useAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = () => act.run(() => signIn(email.trim(), password));
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "web" ? undefined : "padding"} style={{ flex: 1, backgroundColor: c.ink }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, gap: 20 }}>
        <View style={{ alignItems: "center", gap: 8 }}>
          <Mark size={96} inverted />
          <Poster size={56} color={c.porcelain}>Yuwa studio</Poster>
          <Display size={20} color={c.butter}>Your diary, <Italic color={c.pink}>in your pocket.</Italic></Display>
        </View>
        <View style={{ backgroundColor: c.porcelain, borderRadius: 28, padding: 18, gap: 14 }}>
          {setupNeeded && <Notice>No studio account exists yet. Create the owner account on the website at /admin first.</Notice>}
          <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={submit} returnKeyType="go" />
          <Result error={act.error} />
          <Button title={act.busy ? "Signing in…" : "Sign in"} disabled={act.busy || !email.trim() || !password} onPress={submit} />
          <Body size={12} color={c.muted} style={{ textAlign: "center" }}>Use the same email and password as the web studio. Forgotten it? The owner can set a new one under Team &amp; hours.</Body>
        </View>
        {__DEV__ && <Body size={11} color={c.dusty} style={{ textAlign: "center" }}>Server: {API || "this computer"}</Body>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
