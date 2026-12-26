import { Tooltip, type TooltipContentPropsWithoutHTML } from "bits-ui";
import type { ClassValue } from "svelte/elements";
import type { StrippedItem } from "#lib/shared/api/orval-generated";

type ItemTooltipPayload = {
  skyblockItem?: StrippedItem;
  inViewport?: boolean;
};

type GenericTooltipPayload = TooltipContentPropsWithoutHTML & {
  class: ClassValue | undefined | null;
  showTooltip?: boolean;
};

const itemTooltipTether = Tooltip.createTether<ItemTooltipPayload>();

const genericTooltipTether = Tooltip.createTether<GenericTooltipPayload>();

export { genericTooltipTether, itemTooltipTether };
