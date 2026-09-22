import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import Preloader from '../components/shell/Preloader'
import Home from '../components/Home'

// The loader is an intro, not a tax — one play per session. Refreshing
// mid-boot still counts as seen, so it never replays on the same session.
function seenLoader() {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem('pl_seen') === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem('pl_seen', '1')
  } catch {
    /* storage unavailable — loader just replays */
  }
}

export default function App() {
  const [seen] = useState(seenLoader)
  // `introReady` flips when the curtain lift starts. Home mounts UNDER the
  // fixed curtain from t=0 so the lift reveals a live page — one continuous
  // motion, not two separate mounts. Hero entrances stay parked until then.
  const [introReady, setIntroReady] = useState(seen)

  useEffect(() => {
    if (!seen) markSeen()
  }, [seen])

  // Fires when the curtain lift starts.
  const onExitStart = useCallback(() => setIntroReady(true), [])

  return (
    <>
      <Home introReady={introReady} />
      <AnimatePresence>{!introReady && <Preloader onDone={onExitStart} />}</AnimatePresence>
    </>
  )
}
