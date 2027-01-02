import { createApp } from "vue";
import App from "./interfaz/app/App.vue";
import { marcarRecursosRoturas } from "./interfaz/recursos.ts";
import "./interfaz/tema.css";

marcarRecursosRoturas();
window.addEventListener("contextmenu", (evento) => evento.preventDefault());
createApp(App).mount("#app");

// El service worker precarga el shell para uso offline. En desarrollo se omite
// para no interferir con el recambio en caliente; en escritorio Wails ya sirve
// todos los recursos incrustados.
if (import.meta.env.PROD && import.meta.env.MODE !== "desktop" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  });
}
