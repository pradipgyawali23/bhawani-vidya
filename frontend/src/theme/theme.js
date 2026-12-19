import "./theme.css";

export const defaults = {
  primary: "#124D89",
  secondary: "#09274A",
  tertiary: "#FFC752",
  sidebar: "#102857",
  page: "#F3F6FC",
  surface: "#FFFFFF",
  ink: "#10284D",
};
export const isHex = (value) => /^#[0-9a-f]{6}$/i.test(value);

function luminance(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((part) => {
      const channel = parseInt(part, 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
export function contrast(a, b) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function variables(theme) {
  const values = {};
  for (const key of Object.keys(defaults)) {
    const color = theme[key];
    values["--school-" + key] = color;
    values["--on-" + key] = luminance(color) > 0.179 ? "#000000" : "#ffffff";
  }
  return values;
}
const darkPalette = {
  primary: "#285ca0", secondary: "#102845", tertiary: "#ffc752",
  sidebar: "#10223b", page: "#0b1627", surface: "#172941", ink: "#edf4ff"
};
export function applyTheme(theme, dark = false) {
  const root = document.documentElement;
  root.toggleAttribute("data-dark", dark);
  if (dark) theme = darkPalette;
  const valid =
    theme && Object.keys(defaults).every((key) => isHex(theme[key]));
  root.toggleAttribute("data-school-theme", !!valid);
  for (const [key, value] of Object.entries(
    variables(valid ? theme : defaults),
  )) {
    if (valid) root.style.setProperty(key, value);
    else root.style.removeProperty(key);
  }
}
