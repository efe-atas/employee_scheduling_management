'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/layout/header'
import { WeekPicker } from '@/components/availability/week-picker'
import { Card, CardContent } from '@/components/ui/card'
import { ShiftCard } from '@/components/schedule/shift-card'
import { useUser } from '@/lib/hooks/use-user'
import { createClient } from '@/lib/supabase/client'
import { Shift } from '@/lib/types/database'
import {
  getWeekStart,
  getWeekDates,
  formatDate,
  DAY_NAMES,
  formatDateTurkish,
} from '@/lib/utils/date-helpers'
import { Loader2, CalendarX } from 'lucide-react'

export default function SchedulePage() {
  const { profile, loading: userLoading } = useUser()
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const weekDates = getWeekDates(weekStart)

  useEffect(() => {
    if (profile) {
      fetchShifts()
    }
  }, [weekStart, profile])

  async function fetchShifts() {
    setLoading(true)
    const supabase = createClient()
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .eq('user_id', profile!.id)
      .gte('shift_date', formatDate(weekStart))
      .lte('shift_date', formatDate(weekEnd))
      .order('shift_date', { ascending: true })
      .order('start_time', { ascending: true })

    if (error) {
      console.error('Error fetching shifts:', error)
    } else {
      setShifts(data || [])
    }
    setLoading(false)
  }

  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <>
      <Header
        title="Programım"
        description="Haftalık vardiya programınızı görüntüleyin"
      />

      <div className="mb-6 flex justify-center">
        <WeekPicker weekStart={weekStart} onWeekChange={setWeekStart} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : shifts.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CalendarX className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground">
              Bu hafta vardiya yok
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Henüz bu hafta için atanmış vardiya bulunmuyor.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {weekDates.map((date, dayIndex) => {
            const dayShifts = shifts.filter(
              (s) => s.shift_date === formatDate(date)
            )

            return (
              <Card key={dayIndex} className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-6">
                    <div className="min-w-[140px]">
                      <h3 className="font-semibold text-foreground">
                        {DAY_NAMES[dayIndex]}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {formatDateTurkish(date)}
                      </p>
                    </div>

                    <div className="flex-1">
                      {dayShifts.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic py-2">
                          Vardiya yok
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {dayShifts.map((shift) => (
                            <ShiftCard key={shift.id} shift={shift} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}

