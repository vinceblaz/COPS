/**
 * Acteur « character » : un cops (bible, chap. 6.2).
 */
import { attributesField, int, str, bool, html, resource, choice } from "./fields.mjs";
import { STANCES } from "../domain/keys.mjs";
import { characterMaxHitPoints, maxLanguages, isBelowHalfHitPoints, characterWarnings } from "../domain/rules/derived.mjs";

export class COPSCharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField, ArrayField, StringField, NumberField } = foundry.data.fields;
    return {
      identity: new SchemaField({
        firstName: str(), lastName: str(), nickname: str(), birthDate: str(),
        height: str(), weight: str(), badge: str(), distinctiveFeatures: str(),
        biography: html()
      }),
      rank: str(),
      attributes: attributesField(2),
      hitPoints: new SchemaField({
        value: int(26),
        max: int(26, { min: 0 }),
        bonus: int(0)
      }),
      adrenaline: resource(0, { min: 0 }),
      seniority: resource(0, { min: 0 }),
      partner: new StringField({ required: false, nullable: true, blank: false, initial: null }),
      teamLeader: bool(false),
      languages: new ArrayField(new StringField({ blank: false })),
      origin: new SchemaField({ social: str(), schooling: str(), enlistment: str() }),
      money: new SchemaField({ salary: int(1500, { min: 0 }), extraIncome: int(0), savings: int(0) }),
      combat: new SchemaField({
        stance: choice(STANCES, "normal"),
        initiative: int(0, { min: -2, max: 2 }),
        drawn: bool(false)
      }),
      progression: new SchemaField({ xp: int(0, { min: 0 }), xpSpent: int(0, { min: 0 }), xpTotal: int(0, { min: 0 }) }),
      notes: html()
    };
  }

  prepareDerivedData() {
    const a = this.attributes;
    this.hitPoints.max = characterMaxHitPoints(a.build.value, this.hitPoints.bonus);
    this.languagesMax = maxLanguages(a.education.value, a.charm.value);
    this.belowHalf = isBelowHalfHitPoints(this.hitPoints.value, this.hitPoints.max);
    this.warnings = characterWarnings({
      adrenalineMax: this.adrenaline.max,
      seniorityMax: this.seniority.max,
      languagesCount: this.languages.length,
      education: a.education.value,
      charm: a.charm.value
    });
  }
}
