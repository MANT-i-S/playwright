export type ToolSpec = {
  specName: string;
  specValue: string;
  specUnit: string | null;
};

export type Tool = {
  toolProductId: string;
  toolName: string;
  toolSpecs: readonly ToolSpec[];
};
