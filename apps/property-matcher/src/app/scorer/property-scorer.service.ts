import { Injectable } from '@nestjs/common';
import { MatchedProperty, PriorityTier, RoofType } from '@fireshield/alert-types';

// Higher score = dispatch first
const TIER_WEIGHT: Record<PriorityTier, number> = {
  CRITICAL: 1000,
  HIGH: 500,
  STANDARD: 200,
  LOW: 50,
};

// Roof type risk multiplier — thatch is catastrophic if it ignites
const ROOF_MULTIPLIER: Record<RoofType, number> = {
  THATCH: 3.0,
  TIMBER: 2.0,
  TILE: 1.0,
  METAL: 0.8,
  CONCRETE: 0.5,
};

@Injectable()
export class PropertyScorerService {
  /**
   * Priority score formula:
   *   score = (tierWeight × roofMultiplier) / (distanceM / 1000)^0.5
   *
   * Rationale:
   * - Higher-tier properties score much higher
   * - Thatch roofs triple the score (catastrophic fire spread risk)
   * - Distance penalises farther properties but with sqrt decay (not linear)
   *   so a nearby standard property can outrank a distant critical one
   */
  scoreProperty(property: MatchedProperty): number {
    const tierW = TIER_WEIGHT[property.priorityTier] ?? TIER_WEIGHT.STANDARD;
    const roofM = ROOF_MULTIPLIER[property.roofType] ?? 1.0;
    const distanceKm = Math.max(property.distanceM / 1000, 0.1); // min 100m
    return (tierW * roofM) / Math.sqrt(distanceKm);
  }

  scoreAndSort(properties: MatchedProperty[]): MatchedProperty[] {
    return properties
      .map(p => ({ ...p, priorityScore: this.scoreProperty(p) }))
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }
}
