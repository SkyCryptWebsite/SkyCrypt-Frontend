/** For ghost buttons: the muted text color is too dark for bright spots in the blurred background. */
export const quietButton =
  "cursor-pointer rounded-xl text-foreground/80 hover:bg-foreground/10 hover:text-foreground dark:hover:bg-foreground/10 aria-expanded:bg-transparent aria-expanded:text-foreground/80 aria-expanded:hover:bg-foreground/10 aria-expanded:hover:text-foreground data-[state=open]:bg-foreground/10 data-[state=open]:text-foreground";

export const floating =
  "rounded-xl border glass ring-0 glass-bg-popover before:hidden **:data-[slot$=-item]:cursor-pointer **:data-[slot$=-item]:rounded-lg **:data-[variant=destructive]:focus:bg-destructive/10! dark:**:data-[variant=destructive]:focus:bg-destructive/20!";
