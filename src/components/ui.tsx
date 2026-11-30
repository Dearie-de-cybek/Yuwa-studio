// Shared type and controls: the same three voices as the website and the customer app.
import * as Haptics from "expo-haptics";
import { useRef, type ReactNode } from "react";
import { Animated, Platform, Pressable, Text, type PressableProps, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { c, font, radius } from "@/theme";

type T = TextProps & { size?: number; color?: string };
// Phones clip tall or deep glyphs when the line is tighter than the font's own height; browsers don't.
const line = (web: number, device: number) => (Platform.OS === "web" ? web : device);

export const Display = ({ size = 40, color = c.ink, style, ...p }: T) => (
  <Text maxFontSizeMultiplier={1.3} {...p} style={[{ fontFamily: font.display, fontSize: size, lineHeight: size * line(1.08, 1.24), letterSpacing: -size * 0.02, color }, style]} />
);
export const Italic = ({ style, color = c.rose, ...p }: TextProps & { color?: string }) => <Text {...p} style={[{ fontFamily: font.italic, color }, style]} />;
export const Poster = ({ size = 48, color = c.rose, style, ...p }: T) => (
  <Text maxFontSizeMultiplier={1.3} {...p} style={[{ fontFamily: font.poster, fontSize: size, lineHeight: size * line(1.02, 1.2), textTransform: "uppercase", color }, style]} />
);
export const Label = ({ size = 12, color = c.ink, style, ...p }: T) => (
  <Text maxFontSizeMultiplier={1.4} {...p} style={[{ fontFamily: font.bold, fontSize: size, letterSpacing: size * 0.12, textTransform: "uppercase", color }, style]} />
);
export const Body = ({ size = 15, color = c.ink, style, ...p }: T) => (
  <Text {...p} style={[{ fontFamily: font.body, fontSize: size, lineHeight: size * 1.5, color }, style]} />
);

export const tap = () => { if (Platform.OS === "ios") Haptics.selectionAsync(); };

/** Pressable that sinks slightly under the finger. */
export function Press({ children, style, onPress, ...p }: Omit<PressableProps, "style" | "children"> & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.timing(scale, { toValue: v, duration: 120, useNativeDriver: Platform.OS !== "web" }).start();
  return (
    <Pressable accessibilityRole="button" {...p} onPress={(e) => { tap(); onPress?.(e); }} onPressIn={() => to(0.97)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

const buttons = {
  rose: { bg: c.rose, fg: c.white },
  butter: { bg: c.butter, fg: c.ink },
  ink: { bg: c.ink, fg: c.porcelain },
  blush: { bg: c.blush, fg: c.ink },
};

export function Button({ title, onPress, tone = "rose", disabled, style }: { title: string; onPress: () => void; tone?: keyof typeof buttons; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = buttons[tone];
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityState={{ disabled }}
      style={[{ minHeight: 52, borderRadius: radius.pill, backgroundColor: t.bg, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, opacity: disabled ? 0.45 : 1 }, style]}>
      <Label color={t.fg} style={{ textAlign: "center" }}>{title}</Label>
    </Press>
  );
}

export function Chip({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityState={{ selected: active }} aria-selected={active}
      style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: "center", backgroundColor: active ? c.rose : c.blush }}>
      <Label size={11} color={active ? c.white : c.ink}>{title}</Label>
    </Press>
  );
}
