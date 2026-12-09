const TZ_OFFSET_HOURS = 7; // WIB, the site's audience

/** Start of today in WIB, as a UTC Date. The server itself runs in UTC. */
export function startOfTodayWib(now = new Date()) {
  const shifted = new Date(now.getTime() + TZ_OFFSET_HOURS * 3600_000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - TZ_OFFSET_HOURS * 3600_000);
}
