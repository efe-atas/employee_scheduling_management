'use client'

import { Shift, Profile } from '@/lib/types/database'
import { formatTime } from '@/lib/utils/date-helpers'
import { Clock, User } from 'lucide-react'

interface ShiftCardProps {
  shift: Shift & { profiles?: Profile }
  showEmployee?: boolean
}

export function ShiftCard({ shift, showEmployee = false }: ShiftCardProps) {
  return (
    <div className="rounded-lg bg-shift/20 border border-shift/30 p-3">
      <div className="flex items-center gap-2 text-shift-foreground">
        <Clock className="h-4 w-4" />
        <span className="font-medium">
          {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
        </span>
      </div>
      
      {showEmployee && shift.profiles && (
        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
          <User className="h-3 w-3" />
          <span>{shift.profiles.full_name}</span>
        </div>
      )}
      
      {shift.notes && (
        <p className="mt-2 text-sm text-muted-foreground italic">
          {shift.notes}
        </p>
      )}
    </div>
  )
}

