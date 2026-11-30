// A QR code the client can scan with their camera. The encoder is "toqr" (MIT), the one Expo uses itself.
import { useMemo } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { toQR } from "toqr";

export function QR({ value, size }: { value: string; size: number }) {
  const { path, side } = useMemo(() => {
    const cells = toQR(value, 0); // medium error correction
    const side = Math.sqrt(cells.length);
    let path = "";
    // Four blank modules around the edge, which scanners need.
    cells.forEach((on, i) => { if (on) path += `M${(i % side) + 4} ${Math.floor(i / side) + 4}h1v1h-1z`; });
    return { path, side: side + 8 };
  }, [value]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="QR code for the client to scan and pay" style={{ backgroundColor: "#ffffff", borderRadius: 18, overflow: "hidden" }}>
      {/* Black on white on purpose: brand colours scan less reliably. */}
      <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}><Path d={path} fill="#000000" /></Svg>
    </View>
  );
}
