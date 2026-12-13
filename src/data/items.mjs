/**
 * DataModels des items (bible, chap. 6.5).
 */
import { int, str, bool, choice, nullableInt, itemBase } from "./fields.mjs";
import {
  ATTRIBUTE_KEYS, SKILL_KEYS, WEAPON_CATEGORIES, RELOAD_TYPES, AMMO_TYPES, CONTACT_KINDS,
  ORIGIN_STEPS, RESTRICTIONS, HIT_LOCATIONS
} from "../domain/keys.mjs";
import { clampSkillLevel, isSpecializationRequired } from "../domain/rules/skills.mjs";

const fields = () => foundry.data.fields;
const strList = () => new (fields().ArrayField)(new (fields().StringField)({ blank: false }));

export class COPSSkillData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      key: new (fields().StringField)({ required: true, blank: true, initial: "", choices: ["", ...SKILL_KEYS] }),
      level: int(9, { min: 2, max: 9 }),
      defaultAttribute: choice(ATTRIBUTE_KEYS, "coordination"),
      specializationFrom: nullableInt({ min: 2, max: 9 }),
      specialization: str(),
      specializationOptions: strList(),
      adrenalineAllowed: bool(true),
      capKey: str(),
      ...itemBase()
    };
  }

  prepareDerivedData() {
    this.level = clampSkillLevel(this.level);
    this.specializationRequired = isSpecializationRequired(this.level, this.specializationFrom);
    this.missingSpecialization = this.specializationRequired && !this.specialization;
  }
}

export class COPSWeaponData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField } = fields();
    return {
      category: choice(WEAPON_CATEGORIES, "handgun"),
      skill: str(), specialization: str(),
      accuracy: int(0), power: int(0), stoppingPower: int(0),
      burst: nullableInt({ min: 0 }),
      range: int(0, { min: 0 }),
      suppression: nullableInt({ min: 0 }),
      rateOfFire: nullableInt({ min: 0 }),
      ammo: new SchemaField({
        capacity: int(0, { min: 0 }), reload: choice(RELOAD_TYPES, "magazine"),
        reloadCode: str(), loaded: int(0, { min: 0 })
      }),
      ammoType: choice(AMMO_TYPES, "normal"),
      damageFlat: int(0), area: bool(false),
      special: str(),
      price: int(0, { min: 0 }), restricted: choice(RESTRICTIONS, "none"),
      carry: str(),
      ...itemBase()
    };
  }
}

export class COPSArmorData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField, ArrayField, StringField } = fields();
    return {
      locations: new ArrayField(new StringField({ choices: [...HIT_LOCATIONS] })),
      protection: new SchemaField({ dice: int(0, { min: 0 }), flat: int(0, { min: 0 }) }),
      penalty: new SchemaField({ dice: int(0, { min: 0 }), scope: choice(["none", "physical", "perception"], "none") }),
      equipped: bool(false),
      price: int(0, { min: 0 }), restricted: choice(RESTRICTIONS, "none"),
      ...itemBase()
    };
  }
}

export class COPSTrainingData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { ObjectField, ArrayField } = fields();
    return {
      key: str(), track: str(), level: int(1, { min: 1, max: 3 }), nickname: str(),
      prerequisites: new ObjectField(),
      stackable: new ObjectField(),
      times: int(1, { min: 0 }),
      bonus: new ObjectField(),
      specialAbilities: new ArrayField(new ObjectField()),
      chosenAbilities: strList(),
      ...itemBase()
    };
  }
}

export class COPSContactData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField, ArrayField } = fields();
    return {
      level: int(1, { min: 1, max: 4 }),
      kind: choice(CONTACT_KINDS, "informant"),
      sector: str(),
      knowledgeDomains: new ArrayField(new SchemaField({ label: str(), value: int(0, { min: -3, max: 1 }) })),
      monthlyCost: int(0, { min: 0 }),
      pressured: bool(false),
      actorUuid: str(),
      ...itemBase()
    };
  }
}

export class COPSOriginData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { ObjectField, ArrayField } = fields();
    return {
      step: choice(ORIGIN_STEPS, "social"),
      contacts: new ObjectField(),
      skillPoints: new ObjectField(),
      adrenaline: int(0, { min: 0 }),
      seniority: int(0, { min: 0 }),
      perks: new ArrayField(new ObjectField()),
      ...itemBase()
    };
  }
}

export class COPSGearData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      quantity: int(1, { min: 0 }),
      price: int(0, { min: 0 }), restricted: choice(RESTRICTIONS, "none"),
      copsIssue: bool(false),
      ...itemBase()
    };
  }
}

export class COPSDrugData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField } = fields();
    return {
      resistance: new SchemaField({ attribute: choice(ATTRIBUTE_KEYS, "build"), difficulty: int(1, { min: 0 }) }),
      effects: str(), duration: str(), addiction: str(),
      price: int(0, { min: 0 }),
      ...itemBase()
    };
  }
}

export const ITEM_MODELS = {
  skill: COPSSkillData, weapon: COPSWeaponData, armor: COPSArmorData, training: COPSTrainingData,
  contact: COPSContactData, origin: COPSOriginData, gear: COPSGearData, drug: COPSDrugData
};
