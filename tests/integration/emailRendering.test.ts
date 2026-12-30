import { render } from '@react-email/components'
import { createElement } from 'react'
import { expect, it } from 'vitest'
import { GuestMagicLink } from '@/emails/GuestMagicLink'

it.each(['en', 'th', 'zh'])('preserves the sign-in link in %s HTML and plain text', async locale => {
  const magicUrl = 'https://example.com/guest/sign-in?token=example'
  const email = createElement(GuestMagicLink, { magicUrl, locale })
  expect(await render(email)).toContain(`href="${magicUrl}"`)
  expect(await render(email, { plainText: true })).toContain(magicUrl)
})
