const APP_NAME = 'Incident Tracker'

export function buildTitle(page?: string | null): string {
  return page ? `${page} · ${APP_NAME}` : APP_NAME
}
