'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { WeekPicker } from '@/components/availability/week-picker'
import { ScheduleBoard } from '@/components/schedule/schedule-board'
import { useUser } from '@/lib/hooks/use-user'
import { getWeekStart } from '@/lib/utils/date-helpers'

export default function AdminSchedulingPage() {
  const { profile, loading, isAdmin } = useUser()
  const router = useRouter()
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))

  useEffect(() => {
    if (!loading && !isAdmin) {
      router.push('/dashboard')
    }
  }, [loading, isAdmin, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return (
    <div className="space-y-4">
      {/* Header ve Hafta Seçici */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Vardiya Planlama</h1>
          <p className="text-sm text-muted-foreground">Haftalık vardiya çizelgesini düzenleyin</p>
        </div>
        <WeekPicker weekStart={weekStart} onWeekChange={setWeekStart} />
      </div>

      {/* Vardiya Board */}
      {profile && <ScheduleBoard weekStart={weekStart} adminId={profile.id} />}
    </div>
  )
}

