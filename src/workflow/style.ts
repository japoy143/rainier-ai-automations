import { BracketsCurly, ChatCircleDots, Cube, GitBranch, Globe, HourglassMedium, type Icon, Lightning, Sparkle, Stack } from "@phosphor-icons/react";
import type { NodeCategory } from "./types";

export const CATEGORY_ICON: Record<NodeCategory, Icon> = {
  trigger: Lightning,
  api: Globe,
  code: BracketsCurly,
  logic: GitBranch,
  data: Stack,
  app: Cube,
  notify: ChatCircleDots,
  ai: Sparkle,
  wait: HourglassMedium,
};
