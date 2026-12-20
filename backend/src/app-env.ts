import type { MeetingTypeStore } from './domain/meeting-types.js'

export type AppEnv = {
  Variables: {
    store: MeetingTypeStore
    now: () => Date
  }
}
