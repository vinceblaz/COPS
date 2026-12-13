/**
 * Relais MJ par socket (bible, chap. 4.5 ; D-018 et D-029 de The Troubleshooters).
 * Point d'entrée unique : RelayService.dispatch(action, payload).
 * - Le MJ (ou l'utilisateur qui a les droits suffisants, si l'action le permet) exécute localement.
 * - Sinon la demande part au MJ actif, qui la valide par des règles pures, l'exécute,
 *   et renvoie au demandeur tout refus ou erreur.
 */
import { validateRelayRequest } from "../domain/relay/rules.mjs";
import { COPS } from "../config.mjs";

const handlers = {};

export class RelayService {
  /**
   * Déclare une action relayable.
   * def : { immutable?, transitions?, stateField?, ownerOnly?,
   *         canRunLocally?(payload, user) → boolean,
   *         context?(payload) → Promise<{ before, after, ownerIds }>,
   *         execute(payload, requesterId) → Promise<any> }
   */
  static register(action, def) {
    handlers[action] = def;
  }

  static get spec() {
    return { actions: Object.fromEntries(Object.entries(handlers).map(([k, d]) => [k, d])) };
  }

  static init() {
    game.socket.on(COPS.socket, message => RelayService.#onSocket(message));
  }

  /** Exécute localement si possible, sinon relaie au MJ actif. */
  static async dispatch(action, payload = {}) {
    const def = handlers[action];
    if (!def) {
      ui.notifications.error(game.i18n.localize("COPS.Relay.Error.UnknownAction"));
      return null;
    }
    const local = game.user.isGM || (def.canRunLocally?.(payload, game.user) ?? false);
    if (local) {
      try {
        return await RelayService.#run(action, payload, game.user.id);
      } catch (err) {
        const reason = err instanceof RelayError ? err.reason : "Execution";
        if (!(err instanceof RelayError)) console.error("COPS | relais (local)", err);
        ui.notifications.error(game.i18n.format("COPS.Relay.Refused", {
          action: game.i18n.localize(`COPS.Relay.Action.${action}`),
          reason: game.i18n.localize(`COPS.Relay.Error.${reason}`)
        }));
        return null;
      }
    }

    const gm = game.users.activeGM;
    if (!gm) {
      ui.notifications.warn(game.i18n.localize("COPS.Relay.NoGM"));
      return null;
    }
    game.socket.emit(COPS.socket, { type: "request", action, payload, userId: game.user.id, gmId: gm.id });
    return true;
  }

  static async #run(action, payload, userId) {
    const def = handlers[action];
    const context = (await def.context?.(payload)) ?? {};
    const check = validateRelayRequest({ action, userId, payload }, RelayService.spec, context);
    if (!check.ok) throw new RelayError(check.reason);
    return def.execute(payload, userId);
  }

  static async #onSocket(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "request") {
      if (game.user.id !== message.gmId) return;
      try {
        await RelayService.#run(message.action, message.payload ?? {}, message.userId);
      } catch (err) {
        const reason = err instanceof RelayError ? err.reason : "Execution";
        if (!(err instanceof RelayError)) console.error("COPS | relais", err);
        game.socket.emit(COPS.socket, { type: "error", userId: message.userId, action: message.action, reason });
      }
    } else if (message.type === "error" && message.userId === game.user.id) {
      ui.notifications.error(game.i18n.format("COPS.Relay.Refused", {
        action: game.i18n.localize(`COPS.Relay.Action.${message.action}`),
        reason: game.i18n.localize(`COPS.Relay.Error.${message.reason}`)
      }));
    }
  }
}

export class RelayError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

/** Action de recette : un joueur demande au MJ de poster un message de contrôle. */
export function registerCoreRelayActions() {
  RelayService.register("ping", {
    async execute(payload, requesterId) {
      const requester = game.users.get(requesterId);
      return ChatMessage.create({
        content: `<p class="cops-relay-ping">${game.i18n.format("COPS.Relay.PingDone", { name: requester?.name ?? "?" })}</p>`,
        whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id)
      });
    }
  });
}
