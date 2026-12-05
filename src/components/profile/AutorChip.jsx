import { Link } from 'react-router-dom'
import { profilePath } from '../../lib/profile'
import Avatar from './Avatar'
import RoleBadge from '../RoleBadge'

export default function AutorChip({ author, label = 'Propuesto por' }) {
  if (!author?.username) return null
  return <Link to={profilePath(author.username)} className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-2 text-sm font-bold text-tp-ink">
    <Avatar id={author.avatar} color={author.avatarColor} frame={author.frame} size="sm" />
    {label} <span className="break-all underline decoration-tp-violet decoration-2 underline-offset-4">@{author.username}</span>
    <RoleBadge role={author.role} />
  </Link>
}
