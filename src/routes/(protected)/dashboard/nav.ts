import HeartIcon from "@lucide/svelte/icons/heart";
import HouseIcon from "@lucide/svelte/icons/house";
import KeyRoundIcon from "@lucide/svelte/icons/key-round";
import SettingsIcon from "@lucide/svelte/icons/settings";

const DASHBOARD_BASE = "/dashboard";

export const navItems = [
  { title: "Overview", url: DASHBOARD_BASE, icon: HouseIcon },
  { title: "Donator perks", url: `${DASHBOARD_BASE}/donator-perks`, icon: HeartIcon },
  { title: "Account settings", url: `${DASHBOARD_BASE}/settings`, icon: SettingsIcon }
];

export const developerItems = [{ title: "API key", url: `${DASHBOARD_BASE}/developer`, icon: KeyRoundIcon }];

export const pageTitles: Record<string, string> = Object.fromEntries(
  [...navItems, ...developerItems].map(({ url, title }) => [url, url === DASHBOARD_BASE ? "Dashboard" : title])
);
