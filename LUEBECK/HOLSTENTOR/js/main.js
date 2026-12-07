/* HOLSTENTOR — page entry. The page carries no logic of its own: the universal
   orchestrator reads <html data-monument> and content/monument.content.json. */
import { bootMonumentPage } from "../../js/engines/monument-page.js?v=41a";
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootMonumentPage); else bootMonumentPage();
