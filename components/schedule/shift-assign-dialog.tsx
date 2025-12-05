'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TimeRangePicker } from '@/components/availability/time-range-picker'
import { Profile, Availability } from '@/lib/types/database'
import { formatDateTurkish, DAY_NAMES } from '@/lib/utils/date-helpers'
import { Loader2, Clock, User } from 'lucide-react'

interface ShiftAssignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: Date
  employees: Profile[]
  availabilities: Availability[]
  onAssign: (
    userId: string,
    startTime: string,
    endTime: string,
    notes: string
  ) => Promise<void>
}

export function ShiftAssignDialog({
  open,
  onOpenChange,
  date,
  employees,
  availabilities,
  onAssign,
}: ShiftAssignDialogProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const dayOfWeek = (date.getDay() + 6) % 7 // Convert to 0=Monday format

  // Get employees who are available on this day
  const availableEmployees = employees.filter((emp) =>
    availabilities.some(
      (a) => a.user_id === emp.id && a.day_of_week === dayOfWeek
    )
  )

  // Get availability for selected employee on this day
  const selectedAvailability = availabilities.filter(
    (a) => a.user_id === selectedEmployee && a.day_of_week === dayOfWeek
  )

  async function handleSubmit() {
    if (!selectedEmployee) return

    setLoading(true)
    await onAssign(selectedEmployee, startTime, endTime, notes)
    setLoading(false)
    
    // Reset form
    setSelectedEmployee('')
    setStartTime('09:00')
    setEndTime('17:00')
    setNotes('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Vardiya Ata</DialogTitle>
          <DialogDescription>
            {DAY_NAMES[dayOfWeek]}, {formatDateTurkish(date)} için vardiya ataması yapın
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Employee selection */}
          <div className="space-y-2">
            <Label>Çalışan</Label>
            <Select
              value={selectedEmployee}
              onValueChange={setSelectedEmployee}
            >
              <SelectTrigger className="bg-input border-border">
                <SelectValue placeholder="Çalışan seçin" />
              </SelectTrigger>
              <SelectContent>
                {employees.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">
                    Çalışan bulunamadı
                  </div>
                ) : (
                  employees.map((emp) => {
                    const isAvailable = availableEmployees.some(
                      (a) => a.id === emp.id
                    )
                    return (
                      <SelectItem key={emp.id} value={emp.id}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span>{emp.full_name}</span>
                          {isAvailable && (
                            <span className="text-xs text-primary ml-1">
                              (Müsait)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    )
                  })
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Show employee's availability if selected */}
          {selectedEmployee && selectedAvailability.length > 0 && (
            <div className="rounded-lg bg-available/10 border border-available/20 p-3">
              <div className="flex items-center gap-2 text-sm font-medium text-available-foreground mb-2">
                <Clock className="h-4 w-4" />
                Müsait Saatler
              </div>
              <div className="space-y-1">
                {selectedAvailability.map((a, idx) => (
                  <div key={idx} className="text-sm text-muted-foreground">
                    {a.start_time.slice(0, 5)} - {a.end_time.slice(0, 5)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Time selection */}
          <div className="space-y-2">
            <Label>Vardiya Saatleri</Label>
            <TimeRangePicker
              startTime={startTime}
              endTime={endTime}
              onStartTimeChange={setStartTime}
              onEndTimeChange={setEndTime}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Not (Opsiyonel)</Label>
            <Input
              id="notes"
              placeholder="Vardiya ile ilgili not ekleyin..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-input border-border"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            İptal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedEmployee || loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Atanıyor...
              </>
            ) : (
              'Vardiya Ata'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

