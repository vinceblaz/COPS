/**
 * Acteur « npc » : PNJ (bible, chap. 6.3 et 17).
 */
import { attributesField, int, str, html, resource, choice, nullableInt } from "./fields.mjs";
import { NPC_TEMPLATES, INTERROGATION_APPROACHES, HIT_LOCATIONS } from "../domain/keys.mjs";
import { isBelowHalfHitPoints } from "../domain/rules/derived.mjs";

export class COPSNpcData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField, ArrayField, BooleanField } = foundry.data.fields;
    const reaction = () => new SchemaField({ value: int(0, { min: -2, max: 2 }), immune: new BooleanField({ initial: false }) });
    return {
      template: choice(NPC_TEMPLATES, "citizen"),
      attributes: attributesField(2),
      hitPoints: new SchemaField({ value: int(16), max: int(16, { min: 0 }) }),
      adrenaline: resource(0, { min: 0 }),
      reactions: new SchemaField(Object.fromEntries(INTERROGATION_APPROACHES.map(k => [k, reaction()]))),
      resistanceBonus: int(0),
      affinities: str(),
      aversions: str(),
      attacks: new ArrayField(new SchemaField({
        name: str(), skill: str(), threshold: int(7, { min: 2, max: 10 }), dice: int(2, { min: 0 }),
        accuracy: int(0), power: int(0), stoppingPower: int(0), range: str(), ammo: str(), notes: str()
      })),
      armor: new ArrayField(new SchemaField({
        location: choice(["all", ...HIT_LOCATIONS], "torso"), dice: int(0, { min: 0 }), flat: int(0, { min: 0 })
      })),
      knowledgeDomains: new ArrayField(new SchemaField({ label: str(), value: int(0, { min: -3, max: 1 }) })),
      description: html()
    };
  }

  prepareDerivedData() {
    // Les PV max d'un PNJ sont saisis (valeur par défaut 10 + Carrure × 3 proposée à la création).
    this.belowHalf = isBelowHalfHitPoints(this.hitPoints.value, this.hitPoints.max);
  }
}
