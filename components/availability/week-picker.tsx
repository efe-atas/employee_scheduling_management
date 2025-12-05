'use client'

import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  formatWeekRange,
  getPreviousWeek,
  getNextWeek,
} from '@/lib/utils/date-helpers'

interface WeekPickerProps {
  weekStart: Date
  onWeekChange: (newWeekStart: Date) => void
}

export function WeekPicker({ weekStart, onWeekChange }: WeekPickerProps) {
  return (
    <div className="flex items-center gap-4">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(getPreviousWeek(weekStart))}
        className="h-9 w-9"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="min-w-[200px] text-center">
        <span className="font-semibold text-foreground">
          {formatWeekRange(weekStart)}
        </span>
      </div>

      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(getNextWeek(weekStart))}
        className="h-9 w-9"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

