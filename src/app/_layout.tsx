import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold } from "@expo-google-fonts/figtree";
import { Fraunces_400Regular, Fraunces_400Regular_Italic } from "@expo-google-fonts/fraunces";
import { LeagueGothic_400Regular } from "@expo-google-fonts/league-gothic";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { Mark } from "@/components/logo";
import { Body, Button, Poster } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";
import { c } from "@/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fraunces_400Regular, Fraunces_400Regular_Italic, LeagueGothic_400Regular,
    Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold,
  });
  useEffect(() => { if (loaded || error) SplashScreen.hideAsync(); }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Screens />
    </SessionProvider>
  );
}

/** The opening screen while we check who is signed in, and when there is no connection. */
function Opening({ offline, retry, signOut }: { offline: boolean; retry: () => void; signOut: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.ink, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 }}>
      <Mark size={140} inverted />
      <Poster size={52} color={c.porcelain}>Yuwa studio</Poster>
      {offline && (
        <View style={{ alignSelf: "stretch", gap: 12 }}>
          <Body color={c.butter} style={{ textAlign: "center" }}>Can&apos;t reach the studio server. Check your connection, then try again.</Body>
          <Button tone="butter" title="Try again" onPress={retry} />
          <Button tone="blush" title="Sign out" onPress={signOut} />
        </View>
      )}
    </View>
  );
}

function Screens() {
  const { ready, user, offline, retry, signOut } = useSession();
  if (!ready || (offline && !user)) return <Opening offline={ready && offline} retry={retry} signOut={signOut} />;
  // Protected screens simply don't exist until someone is signed in.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.porcelain } }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="booking/[ref]" />
        <Stack.Screen name="pay/[ref]" />
        <Stack.Screen name="clients/index" />
        <Stack.Screen name="clients/[id]" />
        <Stack.Screen name="time-off" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="waitlist" />
      </Stack.Protected>
    </Stack>
  );
}
