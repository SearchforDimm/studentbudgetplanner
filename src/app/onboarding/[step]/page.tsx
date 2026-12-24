import { notFound } from 'next/navigation'
import { Onboarding } from '@/components/onboarding'
import { requireUser } from '@/lib/auth'
import { today } from '@/lib/clock'
import { STEPS, type Step } from '@/lib/steps'

export default async function Page({ params }: PageProps<'/onboarding/[step]'>) {
  const { step } = await params
  if (!STEPS.includes(step as Step)) notFound()
  const user = await requireUser()
  return <Onboarding step={step as Step} userId={user.id} today={today()} />
}
