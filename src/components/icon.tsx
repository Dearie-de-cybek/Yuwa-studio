import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { c } from "@/theme";

const paths = {
  today: "M3 11.5 12 4l9 7.5M5.5 10v10h13V10",
  diary: "M4 6h16v15H4ZM4 10.5h16M8 3v5M16 3v5",
  plus: "M12 5v14M5 12h14",
  money: "M12 3v18M16.5 7.5C15.500 6 14 5.5 12 5.5c-2.500 0-4.500 1.200-4.500 3.200 0 4.300 9 2.300 9 6.600 0 2-2 3.200-4.500 3.200-2 0-3.700-.7-4.700-2.200",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  chat: "M4 5h16v11H9l-5 4Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2",
  phone: "M6 3h4l2 5-2.500 1.500a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z",
  mail: "M3 6h18v12H3ZM3 7l9 7 9-7",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16.500 16.500 21 21",
  web: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  exit: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
};
export type IconName = keyof typeof paths;

export function Icon({ name, color = c.ink, size = 24 }: { name: IconName; color?: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path d={paths[name]} stroke={color} strokeWidth={name === "more" ? 3.5 : 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
