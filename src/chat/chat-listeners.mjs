/**
 * Actions des cartes de chat du système (sans jQuery).
 * « S'opposer » relance un jet de l'acteur de l'utilisateur contre la carte (phase 2) ;
 * « Dépenser de l'ancienneté » sauve un jet raté, par le relais MJ (phase 3).
 * Le résultat est porté par la nouvelle carte (créée par l'utilisateur) : aucune écriture sur la carte
 * d'origine, donc pas de relais MJ nécessaire ici.
 */
import { RollService } from "../services/roll-service.mjs";
import { PointsService } from "../services/points-service.mjs";

export function registerChatListeners() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!message.getFlag("cops", "card")) return;
    for (const button of html.querySelectorAll("[data-cops-action]")) {
      button.addEventListener("click", event => onCardAction(event, message));
    }
  });
}

async function onCardAction(event, message) {
  event.preventDefault();
  const action = event.currentTarget.dataset.copsAction;
  if (action === "oppose") {
    const actor = RollService.responderActor();
    if (!actor) return ui.notifications.warn(game.i18n.localize("COPS.Roll.NoResponder"));
    return RollService.rollPool({ actor, opposition: { messageId: message.id } });
  }
  if (action === "spendSeniority") return PointsService.spendSeniority(message);
}
