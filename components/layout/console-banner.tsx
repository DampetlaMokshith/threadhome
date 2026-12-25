'use client'

import { useEffect } from 'react'

let hasLoggedBanner = false

const THREADHOME_ASCII = [
  ' _____ _                        _ _   _',
  '|_   _| |__  _ __ ___  __ _  __| | | | | ___  _ __ ___   ___',
  "  | | | '_ \\| '__/ _ \\/ _` |/ _` | |_| |/ _ \\| '_ ` _ \\ / _ \\",
  '  | | | | | | | |  __/ (_| | (_| |  _  | (_) | | | | | |  __/',
  '  |_| |_| |_|_|  \\___|\\__,_|\\__,_|_| |_|\\___/|_| |_| |_|\\___|',
].join('\n')

export function ConsoleBanner() {
  useEffect(() => {
    if (hasLoggedBanner) return
    hasLoggedBanner = true

    console.info(
      `%c${THREADHOME_ASCII}\n\n%cFlagship Home Appliances & Smart TVs\n\n- Shop      https://threadhome.vercel.app/products\n- Brands    https://threadhome.vercel.app/brands\n- About     https://threadhome.vercel.app/about`,
      'color:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;line-height:1.25;',
      'color:#d4d4d8;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;line-height:1.6;'
    )
  }, [])

  return null
}
