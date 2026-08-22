import { useState } from 'react'

const PORTRAITS = [
  'https://api.dicebear.com/9.x/lorelei/png?seed=Amara&backgroundColor=eceaff&size=96',
  'https://api.dicebear.com/9.x/lorelei/png?seed=Kofi&backgroundColor=d8d2ff&size=96',
  'https://api.dicebear.com/9.x/lorelei/png?seed=Zainab&backgroundColor=f2e7ca&size=96',
  'https://api.dicebear.com/9.x/lorelei/png?seed=Chike&backgroundColor=e2f4ed&size=96',
  'https://api.dicebear.com/9.x/notionists/png?seed=Ngozi&backgroundColor=eceaff&size=96',
  'https://api.dicebear.com/9.x/notionists/png?seed=Ibrahim&backgroundColor=d8d2ff&size=96',
  'https://api.dicebear.com/9.x/notionists/png?seed=Adaeze&backgroundColor=f8f2e5&size=96',
  'https://api.dicebear.com/9.x/adventurer/png?seed=Tunde&backgroundColor=eceaff&size=96',
  'https://api.dicebear.com/9.x/adventurer/png?seed=Fatima&backgroundColor=d8d2ff&size=96',
  'https://api.dicebear.com/9.x/adventurer/png?seed=Kwame&backgroundColor=e2ddff&size=96',
  'https://api.dicebear.com/9.x/lorelei/png?seed=Sade&backgroundColor=fff0f2&size=96',
  'https://api.dicebear.com/9.x/notionists/png?seed=Emeka&backgroundColor=f3f0ff&size=96',
]

function portraitFor(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return PORTRAITS[hash % PORTRAITS.length]
}

export function UserAvatar({
  seed,
  initials,
  className,
}: {
  seed: string
  initials: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  return (
    <span className={`avatar ${className ?? ''}`.trim()}>
      {failed ? (
        initials
      ) : (
        <img
          src={portraitFor(seed)}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  )
}
