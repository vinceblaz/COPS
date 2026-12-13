/**
 * Document Item du système.
 */
import { formatSkillLabel } from "../domain/rules/skills.mjs";

export class COPSItem extends Item {
  /** Notation « Compétence [spécialisation] 7+ » pour une compétence. */
  get skillLabel() {
    if (this.type !== "skill") return this.name;
    return formatSkillLabel(this.name, this.system.specialization, this.system.level);
  }
}
