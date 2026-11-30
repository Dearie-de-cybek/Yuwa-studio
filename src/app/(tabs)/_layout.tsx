import { Tabs } from "expo-router/js-tabs";
import { Icon, type IconName } from "@/components/icon";
import { AlertsProvider, useAlerts } from "@/lib/alerts";
import { useMe } from "@/lib/session";
import { c, font } from "@/theme";

const tabs: [name: string, title: string, icon: IconName][] = [
  ["index", "Today", "today"], ["diary", "Diary", "diary"], ["new", "New", "plus"], ["money", "Money", "money"], ["more", "More", "more"],
];

function Bar() {
  const me = useMe();
  const { fresh } = useAlerts();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarHideOnKeyboard: true,
      tabBarActiveTintColor: c.rose,
      tabBarInactiveTintColor: c.muted,
      tabBarStyle: { backgroundColor: c.white, borderTopColor: c.blush },
      tabBarLabelStyle: { fontFamily: font.bold, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.6 },
      sceneStyle: { backgroundColor: c.porcelain },
    }}>
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{
          title,
          tabBarIcon: ({ color }) => <Icon name={icon} color={color} />,
          // Takings and reports are for owners.
          ...(name === "money" && me.role !== "owner" && { href: null }),
          ...(name === "index" && { tabBarBadge: fresh.length || undefined, tabBarBadgeStyle: { backgroundColor: c.rose, color: c.white } }),
        }} />
      ))}
    </Tabs>
  );
}

export default function TabsLayout() {
  return <AlertsProvider><Bar /></AlertsProvider>;
}
