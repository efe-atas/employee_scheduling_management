'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { generateTimeOptions } from '@/lib/utils/date-helpers'

interface TimeRangePickerProps {
  startTime: string
  endTime: string
  onStartTimeChange: (time: string) => void
  onEndTimeChange: (time: string) => void
  disabled?: boolean
}

const timeOptions = generateTimeOptions()

export function TimeRangePicker({
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  disabled = false,
}: TimeRangePickerProps) {
  return (
    <div className="flex items-center gap-2">
      <Select
        value={startTime}
        onValueChange={onStartTimeChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-24 bg-input border-border">
          <SelectValue placeholder="Başlangıç" />
        </SelectTrigger>
        <SelectContent>
          {timeOptions.map((time) => (
            <SelectItem key={`start-${time}`} value={time}>
              {time}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span className="text-muted-foreground">-</span>

      <Select
        value={endTime}
        onValueChange={onEndTimeChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-24 bg-input border-border">
          <SelectValue placeholder="Bitiş" />
        </SelectTrigger>
        <SelectContent>
          {timeOptions
            .filter((time) => time > startTime)
            .map((time) => (
              <SelectItem key={`end-${time}`} value={time}>
                {time}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>
  )
}

