import { pickWeekly } from '@shared/catalog.ts'
import { api, type Feedback, type Profile } from './api'

/** This week's 3 tools. Feedback given this week does not reshuffle the list under the user's finger. */
export async function loadWeekly(profile: Profile) {
  const [tools, weekly, feedback] = await Promise.all([api.getTools(), api.getWeekly(), api.getFeedback()])
  const start = new Date(weekly.week_start).getTime()
  const dismissed = feedback.filter((f: Feedback) => new Date(f.created_at).getTime() < start).map((f) => f.slug)
  return {
    weekStart: weekly.week_start,
    tools: pickWeekly(tools, weekly.tool_slugs, { ...profile, currentTools: profile.current_tools }, dismissed),
  }
}
