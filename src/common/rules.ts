import rulesJson from '../../shared/rules.json' with { type: 'json' };

// Field limits and patterns (tech spec P-02, P-14). Read from shared/rules.json at build time; never hard-coded.
export interface TextRule {
  min: number;
  max: number;
  pattern?: string;
}

export interface Rules {
  username: TextRule;
  fullName: TextRule;
  password: TextRule;
  categoryName: TextRule;
  assetName: TextRule;
  notes: TextRule;
  image: { maxBytes: number; types: string[] };
}

export const rules: Rules = rulesJson;
