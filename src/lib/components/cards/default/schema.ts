type InputTypeMap = {
  checkbox: boolean;
  color: string;
};

type InputType = keyof InputTypeMap;

type OptionDefVariant<T extends InputType> = {
  readonly key: string;
  readonly label: string;
  readonly type: T;
  readonly defaultValue: InputTypeMap[T];
};

type OptionDef = { [T in InputType]: OptionDefVariant<T> }[InputType];

export type OptionGroup = {
  readonly groupName: string;
  readonly options: readonly OptionDef[];
};

type FlattenOptions<T extends readonly OptionGroup[]> = T[number]["options"][number];

export type InferSettings<T extends readonly OptionGroup[]> = {
  [O in FlattenOptions<T> as O["key"]]: InputTypeMap[O["type"]];
};

export const stylingGroup = {
  groupName: "Styling",
  options: [
    { key: "border", label: "Enable Border", type: "checkbox", defaultValue: false },
    { key: "borderColor", label: "Border Color", type: "color", defaultValue: "#ffffff" }
  ]
} as const satisfies OptionGroup;

export const cardConfigSchema = [
  {
    groupName: "Visibility Options",
    options: [
      { key: "showXP", label: "Show XP", type: "checkbox", defaultValue: false },
      { key: "showJoinedDate", label: "Show Joined Date", type: "checkbox", defaultValue: false },
      { key: "showFairySouls", label: "Show Fairy Souls", type: "checkbox", defaultValue: false },
      { key: "showMinecraftName", label: "Show Name", type: "checkbox", defaultValue: false },
      { key: "showDungeons", label: "Show Dungeons", type: "checkbox", defaultValue: true },
      { key: "showSkills", label: "Show Skills", type: "checkbox", defaultValue: true }
    ]
  },
  stylingGroup
] as const satisfies readonly OptionGroup[];

export type DefaultCardSettings = Partial<InferSettings<typeof cardConfigSchema>>;

export function getDefaults(schema: readonly OptionGroup[]): Record<string, boolean | string> {
  const defaults: Record<string, boolean | string> = {};
  for (const group of schema) {
    for (const option of group.options) {
      defaults[option.key] = option.defaultValue;
    }
  }
  return defaults;
}

export function parseSettingsFromParams(
  params: URLSearchParams,
  schema: readonly OptionGroup[] = cardConfigSchema
): DefaultCardSettings {
  const settings = getDefaults(schema);
  for (const group of schema) {
    for (const option of group.options) {
      const raw = params.get(option.key);
      if (raw === null) continue;
      // The card renderer fetches any url() in a style, so only a hex code or color name may pass.
      if (option.type === "color" && !/^#?\w+$/.test(raw)) continue;
      settings[option.key] = option.type === "checkbox" ? raw === "true" : raw;
    }
  }
  return settings as DefaultCardSettings;
}

export function settingsToParams(
  settings: Record<string, boolean | string>,
  schema: readonly OptionGroup[]
): URLSearchParams {
  const params = new URLSearchParams();
  for (const group of schema) {
    for (const option of group.options) {
      const value = settings[option.key];
      if (value !== option.defaultValue) {
        params.set(option.key, String(value));
      }
    }
  }
  return params;
}
