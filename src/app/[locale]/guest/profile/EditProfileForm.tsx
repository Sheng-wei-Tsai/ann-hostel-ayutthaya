'use client'

import { useActionState } from 'react'
import { updateGuestProfile } from '@/server/actions/updateGuestProfile'
import { Button } from '@/components/ui/button'
import { useTranslations } from 'next-intl'
import type { GuestAccount } from '@db/schema'

interface Props {
  account: GuestAccount
}

const initialState: { ok: boolean; error?: string } = { ok: false }

export function EditProfileForm({ account }: Props) {
  const t = useTranslations('guest.profile')
  const [state, action, pending] = useActionState(updateGuestProfile, initialState)

  return (
    <form action={action} className="space-y-4">
      {state.ok && (
        <p className="text-sm font-body text-success">{t('saved')}</p>
      )}
      {state.error && (
        <p className="text-sm font-body text-error">{state.error}</p>
      )}

      <div>
        <label className="block text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-1">
          {t('fullName')}
        </label>
        <input
          name="fullName"
          type="text"
          required
          aria-required="true"
          defaultValue={account.fullName}
          className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-cream"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-1">
            {t('phone')}
          </label>
          <input
            name="phone"
            type="tel"
            defaultValue={account.phone ?? ''}
            className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-cream"
          />
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-1">
            {t('country')}
          </label>
          <input
            name="country"
            type="text"
            defaultValue={account.country ?? ''}
            className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-cream"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-1">
            {t('gender')}
          </label>
          <select
            name="gender"
            defaultValue={account.gender ?? ''}
            className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-cream"
          >
            <option value="">—</option>
            <option value="male">{t('genderMale')}</option>
            <option value="female">{t('genderFemale')}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-1">
            {t('idLast4')}
          </label>
          <input
            name="idDocumentLast4"
            type="text"
            maxLength={4}
            pattern="[0-9A-Za-z]{4}"
            defaultValue={account.idDocumentLast4 ?? ''}
            className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-cream"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm font-body text-charcoal/70 cursor-pointer">
        <input
          type="checkbox"
          name="marketingOptIn"
          value="true"
          defaultChecked={account.marketingOptIn}
          className="rounded accent-brown"
        />
        {t('marketing')}
      </label>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? '…' : t('save')}
      </Button>
    </form>
  )
}
