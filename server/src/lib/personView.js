import { avatarColorOf, avatarOf } from './profile.js'
import { roleOf } from './permissions.js'
import { frameOf } from './levels.js'

export const personView = (user) => ({ username: user.username, avatar: avatarOf(user), avatarColor: avatarColorOf(user), frame: frameOf(user), role: roleOf(user) })
// The User fields personView needs.
export const PERSON_FIELDS = 'username role avatar avatarColor points frame championFrame unlockedAvatars freeAvatars'

export const proposerPopulation = {
  path: 'proposer',
  select: PERSON_FIELDS,
  transform: (user) => user ? personView(user) : null,
}
