// Cards, tiles, rows, fields, notices and the confirm sheet.
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { c, font, radius } from "@/theme";
import { Icon, type IconName } from "./icon";
import { Body, Button, Display, Label, Press } from "./ui";

export const card = { borderRadius: 22, backgroundColor: c.white, borderWidth: 1.5, borderColor: c.blush, padding: 16 } as const;
export const Card = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View style={[card, { gap: 10 }]}>
    {!!title && <Display size={20} accessibilityRole="header">{title}</Display>}
    {children}
  </View>
);

export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6, minHeight: 32 }}>
      <Display size={22} accessibilityRole="header">{title}</Display>
      {action && onAction && (
        <Press onPress={onAction} accessibilityRole="link" style={{ minHeight: 44, justifyContent: "center", paddingLeft: 12 }}>
          <Label size={11} color={c.rose}>{action} →</Label>
        </Press>
      )}
    </View>
  );
}

const tones = { rose: [c.rose, c.white], butter: [c.butter, c.ink], ink: [c.ink, c.porcelain], blush: [c.blush, c.ink], pink: [c.pink, c.ink] };
/** A bento tile with one big number. */
export function Stat({ label, value, hint, tone, onPress, height = 108 }: { label: string; value: string; hint?: string; tone: keyof typeof tones; onPress?: () => void; height?: number }) {
  const [bg, fg] = tones[tone];
  const style = { minHeight: height, borderRadius: 24, backgroundColor: bg, padding: 14, justifyContent: "space-between", gap: 6 } as const;
  const body = (
    <>
      <Label size={10} color={fg}>{label}</Label>
      <View>
        <Display size={height > 150 ? 56 : 30} color={fg} numberOfLines={1} adjustsFontSizeToFit>{value}</Display>
        {!!hint && <Body size={12} color={fg} numberOfLines={2}>{hint}</Body>}
      </View>
    </>
  );
  return onPress ? <Press onPress={onPress} accessibilityLabel={[label, value, hint].filter(Boolean).join(". ")} style={style}>{body}</Press> : <View style={style}>{body}</View>;
}
export const Cols = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", gap: 10 }}>{children}</View>;
export const Col = ({ children }: { children: ReactNode }) => <View style={{ flex: 1, gap: 10 }}>{children}</View>;
export const Wrap = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;

export function Row({ title, hint, icon, trailing, onPress }: { title: string; hint?: string; icon?: IconName; trailing?: ReactNode; onPress?: () => void }) {
  const body = (
    <>
      {icon && <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.blush, alignItems: "center", justifyContent: "center" }}><Icon name={icon} color={c.rose} size={21} /></View>}
      <View style={{ flex: 1 }}>
        <Body size={15} style={{ fontFamily: font.semi }}>{title}</Body>
        {!!hint && <Body size={12} color={c.muted}>{hint}</Body>}
      </View>
      {trailing ?? (onPress && <Icon name="next" color={c.muted} size={18} />)}
    </>
  );
  const style = [card, { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, minHeight: 66 }] as const;
  return onPress ? <Press onPress={onPress} style={[...style]}>{body}</Press> : <View style={[...style]}>{body}</View>;
}

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View>
      <Label size={10}>{label}</Label>
      <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} {...p}
        style={{ fontFamily: font.body, fontSize: 16, color: c.ink, minHeight: p.multiline ? 88 : 48, marginTop: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, backgroundColor: c.white, borderWidth: 1.5, borderColor: c.dusty, textAlignVertical: p.multiline ? "top" : "center" }} />
    </View>
  );
}

export const Notice = ({ children, tone = "butter" }: { children: ReactNode; tone?: "butter" | "rose" }) => (
  <View accessibilityRole="alert" style={{ backgroundColor: tone === "rose" ? c.rose : c.butter, padding: 14, borderRadius: 18 }}>
    <Body size={13} color={tone === "rose" ? c.white : c.ink} style={{ fontFamily: font.semi }}>{children}</Body>
  </View>
);
/** What the last action did, or why it didn't. */
export const Result = ({ error, done }: { error?: string; done?: string }) => (error ? <Notice tone="rose">{error}</Notice> : done ? <Notice>{done}</Notice> : null);

export function Loading({ error, retry }: { error?: string; retry?: () => void }) {
  if (!error) return <ActivityIndicator color={c.rose} accessibilityLabel="Loading" style={{ margin: 24 }} />;
  return <View style={{ gap: 10 }}><Notice tone="rose">{error}</Notice>{retry && <Button tone="blush" title="Try again" onPress={retry} />}</View>;
}
export const Empty = ({ children }: { children: ReactNode }) => (
  <View style={{ backgroundColor: c.blush, borderRadius: 22, padding: 20 }}><Body size={14} style={{ textAlign: "center" }}>{children}</Body></View>
);

type Question = { title: string; body?: string; yes: string };
/** An "are you sure?" sheet. `ask` resolves true only if they press the yes button. */
export function useConfirm() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const ask = useCallback((question: Question) => new Promise<boolean>((answer) => setQ({ ...question, answer })), []);
  const close = (yes: boolean) => { q?.answer(yes); setQ(null); };
  const sheet = (
    <Modal visible={!!q} transparent animationType="fade" onRequestClose={() => close(false)}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#30101eaa" }}>
        <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={() => close(false)} />
        <View accessibilityViewIsModal style={{ backgroundColor: c.porcelain, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, padding: 20, paddingBottom: insets.bottom + 20, gap: 12 }}>
          <Display size={24}>{q?.title}</Display>
          {!!q?.body && <Body size={14}>{q.body}</Body>}
          <Button title={q?.yes ?? ""} onPress={() => close(true)} />
          <Button tone="blush" title="Go back" onPress={() => close(false)} />
        </View>
      </View>
    </Modal>
  );
  return [ask, sheet] as const;
}
