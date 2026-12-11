"use client";

import { createTheme, MantineProvider } from "@mantine/core";

const theme = createTheme({
  primaryColor: "nanodes",
  primaryShade: { light: 6, dark: 4 },
  colors: {
    nanodes: [
      "#eef4ff",
      "#e0ebff",
      "#c9dcff",
      "#b7d1ff",
      "#a9c8ff",
      "#8aacef",
      "#7498df",
      "#5c7ec9",
      "#4a66a9",
      "#3b5189",
    ],
    dark: [
      "#ecf0f7",
      "#c2cbda",
      "#9aa7ba",
      "#64728a",
      "#485468",
      "#39414f",
      "#272e3a",
      "#1b1f29",
      "#161b23",
      "#11151c",
    ],
  },
  fontFamily: "var(--font-body), sans-serif",
  defaultRadius: "md",
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} forceColorScheme="dark">
      {children}
    </MantineProvider>
  );
}
