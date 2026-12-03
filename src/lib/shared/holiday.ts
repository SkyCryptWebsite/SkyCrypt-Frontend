/** Holiday decorations run from December 1 through January 6 (Epiphany), in the visitor's local time. */
export function isHolidaySeason(date = new Date()) {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}

/** December 23 through 26, when the decorations can't be turned off. */
export function isHolidayForced(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 23 && date.getDate() <= 26;
}
