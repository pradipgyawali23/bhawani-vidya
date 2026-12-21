import en from "./en.json";
import ne from "./ne.json";
export const nepali = localStorage.getItem("school-lang") === "ne";
document.documentElement.lang = nepali ? "ne" : "en";
export const t = (key) => (nepali ? ne : en)[key] || key;

export function changeLanguage() {
  localStorage.setItem("school-lang", nepali ? "en" : "ne");
  location.reload();
}
export const translated = (p) =>
  nepali
    ? {
        ...p,
        title: p.details?.titleNe || p.title,
        body: p.details?.bodyNe || p.body,
      }
    : p;
