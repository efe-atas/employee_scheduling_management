'use client'

import { useState } from 'react'
import { Header } from '@/components/layout/header'
import { WeekPicker } from '@/components/availability/week-picker'
import { AvailabilityGrid } from '@/components/availability/availability-grid'
import { useUser } from '@/lib/hooks/use-user'
import { getWeekStart } from '@/lib/utils/date-helpers'

export default function AvailabilityPage() {
  const { profile, loading } = useUser()
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <>
      <Header
        title="Müsaitlik"
        description="Haftalık müsaitliğinizi belirleyin"
      />

      <div className="mb-6 flex justify-center">
        <WeekPicker weekStart={weekStart} onWeekChange={setWeekStart} />
      </div>

      {profile && (
        <AvailabilityGrid weekStart={weekStart} userId={profile.id} />
      )}
    </>
  )
}

