'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { TimeRangePicker } from './time-range-picker'
import { Availability } from '@/lib/types/database'
import { DAY_NAMES, formatDate, getWeekDates, formatDateTurkish } from '@/lib/utils/date-helpers'
import { Plus, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface DayAvailability {
  id?: string
  dayOfWeek: number
  startTime: string
  endTime: string
}

interface AvailabilityGridProps {
  weekStart: Date
  userId: string
}

export function AvailabilityGrid({ weekStart, userId }: AvailabilityGridProps) {
  const [availability, setAvailability] = useState<DayAvailability[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const weekDates = getWeekDates(weekStart)

  useEffect(() => {
    fetchAvailability()
  }, [weekStart, userId])

  async function fetchAvailability() {
    setLoading(true)
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('availability')
      .select('*')
      .eq('user_id', userId)
      .eq('week_start', formatDate(weekStart))
      .order('day_of_week', { ascending: true })
      .order('start_time', { ascending: true })

    if (error) {
      toast.error('Müsaitlik bilgileri yüklenemedi')
      console.error(error)
    } else {
      setAvailability(
        (data || []).map((a: Availability) => ({
          id: a.id,
          dayOfWeek: a.day_of_week,
          startTime: a.start_time.slice(0, 5),
          endTime: a.end_time.slice(0, 5),
        }))
      )
    }
    setLoading(false)
  }

  function addTimeSlot(dayOfWeek: number) {
    setAvailability((prev) => [
      ...prev,
      {
        dayOfWeek,
        startTime: '09:00',
        endTime: '17:00',
      },
    ])
  }

  function removeTimeSlot(dayOfWeek: number, index: number) {
    setAvailability((prev) => {
      const daySlots = prev.filter((a) => a.dayOfWeek === dayOfWeek)
      const otherSlots = prev.filter((a) => a.dayOfWeek !== dayOfWeek)
      daySlots.splice(index, 1)
      return [...otherSlots, ...daySlots]
    })
  }

  function updateTimeSlot(
    dayOfWeek: number,
    index: number,
    field: 'startTime' | 'endTime',
    value: string
  ) {
    setAvailability((prev) => {
      const daySlots = prev.filter((a) => a.dayOfWeek === dayOfWeek)
      const otherSlots = prev.filter((a) => a.dayOfWeek !== dayOfWeek)
      daySlots[index] = { ...daySlots[index], [field]: value }
      return [...otherSlots, ...daySlots]
    })
  }

  async function saveAvailability() {
    setSaving(true)
    const supabase = createClient()

    // First, delete existing availability for this week
    const { error: deleteError } = await supabase
      .from('availability')
      .delete()
      .eq('user_id', userId)
      .eq('week_start', formatDate(weekStart))

    if (deleteError) {
      toast.error('Müsaitlik kaydedilemedi')
      console.error(deleteError)
      setSaving(false)
      return
    }

    // Then insert new availability
    if (availability.length > 0) {
      const { error: insertError } = await supabase.from('availability').insert(
        availability.map((a) => ({
          user_id: userId,
          week_start: formatDate(weekStart),
          day_of_week: a.dayOfWeek,
          start_time: a.startTime,
          end_time: a.endTime,
        }))
      )

      if (insertError) {
        toast.error('Müsaitlik kaydedilemedi')
        console.error(insertError)
        setSaving(false)
        return
      }
    }

    toast.success('Müsaitlik kaydedildi')
    fetchAvailability()
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3">
        {weekDates.map((date, dayIndex) => {
          const daySlots = availability
            .filter((a) => a.dayOfWeek === dayIndex)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))

          return (
            <Card key={dayIndex} className="bg-card border-border">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-[140px]">
                    <h3 className="font-semibold text-foreground">
                      {DAY_NAMES[dayIndex]}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTurkish(date)}
                    </p>
                  </div>

                  <div className="flex-1 space-y-2">
                    {daySlots.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">
                        Müsaitlik eklenmedi
                      </p>
                    ) : (
                      daySlots.map((slot, slotIndex) => (
                        <div
                          key={slotIndex}
                          className="flex items-center gap-3"
                        >
                          <TimeRangePicker
                            startTime={slot.startTime}
                            endTime={slot.endTime}
                            onStartTimeChange={(time) =>
                              updateTimeSlot(dayIndex, slotIndex, 'startTime', time)
                            }
                            onEndTimeChange={(time) =>
                              updateTimeSlot(dayIndex, slotIndex, 'endTime', time)
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeTimeSlot(dayIndex, slotIndex)}
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addTimeSlot(dayIndex)}
                    className="ml-4"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Ekle
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={saveAvailability} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Kaydediliyor...
            </>
          ) : (
            'Kaydet'
          )}
        </Button>
      </div>
    </div>
  )
}

