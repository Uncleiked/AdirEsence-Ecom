export function isLiveContentOriginAllowed(origin: string, configured: string) {
  return configured.split(",").some((value) => {
    try {
      return new URL(value.trim()).origin === origin;
    } catch {
      return false;
    }
  });
}
