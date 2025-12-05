'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Profile, Availability, ShiftWithEmployee } from '@/lib/types/database'
import {
  getWeekDates,
  formatDate,
  DAY_NAMES,
  SHORT_DAY_NAMES,
  formatTime,
} from '@/lib/utils/date-helpers'
import { Trash2, Loader2, User, Clock, Check, X, Calendar, Users, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ScheduleBoardProps {
  weekStart: Date
  adminId: string
}

// Çalışma saatleri (8:00 - 23:00)
const WORK_HOURS = Array.from({ length: 16 }, (_, i) => i + 8)

export function ScheduleBoard({ weekStart, adminId }: ScheduleBoardProps) {
  const [employees, setEmployees] = useState<Profile[]>([])
  const [availabilities, setAvailabilities] = useState<Availability[]>([])
  const [shifts, setShifts] = useState<ShiftWithEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState<number>(0) // 0 = Pazartesi
  const [selectedEmployee, setSelectedEmployee] = useState<Profile | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<{ date: Date; hour: number } | null>(null)
  const [assigning, setAssigning] = useState(false)
  const weekDates = getWeekDates(weekStart)

  useEffect(() => {
    fetchData()
  }, [weekStart])

  async function fetchData() {
    setLoading(true)
    const supabase = createClient()

    const { data: employeesData } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'employee')
      .order('full_name', { ascending: true })

    setEmployees(employeesData || [])

    const { data: availabilityData } = await supabase
      .from('availability')
      .select('*')
      .eq('week_start', formatDate(weekStart))

    setAvailabilities(availabilityData || [])

    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    const { data: shiftsData } = await supabase
      .from('shifts')
      .select('*, profiles(*)')
      .gte('shift_date', formatDate(weekStart))
      .lte('shift_date', formatDate(weekEnd))
      .order('shift_date', { ascending: true })
      .order('start_time', { ascending: true })

    setShifts(shiftsData || [])
    setLoading(false)
  }

  // Seçili güne göre sıralanmış çalışanlar (müsait olanlar önce)
  const sortedEmployees = useMemo(() => {
    return [...employees].sort((a, b) => {
      const aAvailable = availabilities.some(
        (av) => av.user_id === a.id && av.day_of_week === selectedDay
      )
      const bAvailable = availabilities.some(
        (av) => av.user_id === b.id && av.day_of_week === selectedDay
      )
      if (aAvailable && !bAvailable) return -1
      if (!aAvailable && bAvailable) return 1
      return 0
    })
  }, [employees, availabilities, selectedDay])

  // Seçili günde müsait çalışan sayısı
  const availableCountForDay = useMemo(() => {
    const uniqueUsers = new Set(
      availabilities
        .filter((a) => a.day_of_week === selectedDay)
        .map((a) => a.user_id)
    )
    return uniqueUsers.size
  }, [availabilities, selectedDay])

  // Çalışanın belirli bir günde müsait olduğu saatler
  function getEmployeeAvailability(employeeId: string, dayIndex: number) {
    return availabilities.filter(
      (a) => a.user_id === employeeId && a.day_of_week === dayIndex
    )
  }

  // Çalışanın belirli bir saatte müsait olup olmadığı
  function isEmployeeAvailableAt(employeeId: string, dayIndex: number, hour: number) {
    const empAvailability = getEmployeeAvailability(employeeId, dayIndex)
    return empAvailability.some((a) => {
      const startHour = parseInt(a.start_time.split(':')[0])
      const endHour = parseInt(a.end_time.split(':')[0])
      return hour >= startHour && hour < endHour
    })
  }

  // Belirli bir slot için vardiya
  function getShiftAtSlot(date: Date, hour: number) {
    const dateStr = formatDate(date)
    return shifts.find((s) => {
      const startHour = parseInt(s.start_time.split(':')[0])
      const endHour = parseInt(s.end_time.split(':')[0])
      return s.shift_date === dateStr && hour >= startHour && hour < endHour
    })
  }

  // Belirli bir gün için tüm vardiyalar
  function getShiftsForDay(dayIndex: number) {
    const dateStr = formatDate(weekDates[dayIndex])
    return shifts.filter((s) => s.shift_date === dateStr)
  }

  // Slot tıklama
  function handleSlotClick(date: Date, hour: number, dayIndex: number) {
    if (!selectedEmployee) {
      toast.info('Önce sağdaki listeden bir çalışan seçin')
      return
    }

    if (!isEmployeeAvailableAt(selectedEmployee.id, dayIndex, hour)) {
      toast.error('Seçili çalışan bu saatte müsait değil')
      return
    }

    const existingShift = getShiftAtSlot(date, hour)
    if (existingShift) {
      toast.error('Bu saatte zaten bir vardiya var')
      return
    }

    setSelectedSlot({ date, hour })
  }

  // Hızlı vardiya atama (çalışan kartından)
  async function handleQuickAssign(employee: Profile, hour: number) {
    const date = weekDates[selectedDay]
    
    if (!isEmployeeAvailableAt(employee.id, selectedDay, hour)) {
      toast.error('Bu çalışan seçili saatte müsait değil')
      return
    }

    const existingShift = getShiftAtSlot(date, hour)
    if (existingShift) {
      toast.error('Bu saatte zaten bir vardiya var')
      return
    }

    setAssigning(true)
    const supabase = createClient()

    const startTime = `${hour.toString().padStart(2, '0')}:00`
    const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`

    const { error } = await supabase.from('shifts').insert({
      user_id: employee.id,
      shift_date: formatDate(date),
      start_time: startTime,
      end_time: endTime,
      notes: null,
      created_by: adminId,
    })

    if (error) {
      toast.error('Vardiya atanamadı', { description: error.message })
    } else {
      toast.success(`${employee.full_name} için vardiya atandı`)
      fetchData()
    }
    setAssigning(false)
  }

  // Vardiya ata (dialog'dan)
  async function handleAssignShift() {
    if (!selectedEmployee || !selectedSlot) return

    setAssigning(true)
    const supabase = createClient()

    const startTime = `${selectedSlot.hour.toString().padStart(2, '0')}:00`
    const endTime = `${(selectedSlot.hour + 1).toString().padStart(2, '0')}:00`

    const { error } = await supabase.from('shifts').insert({
      user_id: selectedEmployee.id,
      shift_date: formatDate(selectedSlot.date),
      start_time: startTime,
      end_time: endTime,
      notes: null,
      created_by: adminId,
    })

    if (error) {
      toast.error('Vardiya atanamadı', { description: error.message })
    } else {
      toast.success(`${selectedEmployee.full_name} için vardiya atandı`)
      fetchData()
    }

    setSelectedSlot(null)
    setAssigning(false)
  }

  // Vardiya sil
  async function handleDeleteShift(shiftId: string, e: React.MouseEvent) {
    e.stopPropagation()
    const supabase = createClient()
    const { error } = await supabase.from('shifts').delete().eq('id', shiftId)

    if (error) {
      toast.error('Vardiya silinemedi')
    } else {
      toast.success('Vardiya silindi')
      fetchData()
    }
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
      {/* Üst: Gün seçici */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {weekDates.map((date, idx) => {
          const dayShifts = getShiftsForDay(idx)
          const availableCount = new Set(
            availabilities.filter((a) => a.day_of_week === idx).map((a) => a.user_id)
          ).size

          return (
            <button
              key={idx}
              onClick={() => {
                setSelectedDay(idx)
                setSelectedEmployee(null)
              }}
              className={cn(
                'flex-1 min-w-[120px] p-3 rounded-xl border-2 transition-all',
                selectedDay === idx
                  ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                  : 'border-border bg-card hover:border-primary/50 hover:bg-accent/50'
              )}
            >
              <div className="text-center">
                <p className={cn(
                  'text-lg font-bold',
                  selectedDay === idx ? 'text-primary' : 'text-foreground'
                )}>
                  {DAY_NAMES[idx]}
                </p>
                <p className="text-xs text-muted-foreground">
                  {date.getDate()}/{date.getMonth() + 1}
                </p>
                <div className="flex items-center justify-center gap-3 mt-2">
                  <div className="flex items-center gap-1">
                    <Users className="h-3 w-3 text-available-foreground" />
                    <span className="text-xs text-available-foreground font-medium">{availableCount}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-shift-foreground" />
                    <span className="text-xs text-shift-foreground font-medium">{dayShifts.length}</span>
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Ana içerik */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Sol: Seçili günün takvimi */}
        <div className="xl:col-span-2">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {DAY_NAMES[selectedDay]} - {weekDates[selectedDay].getDate()}/{weekDates[selectedDay].getMonth() + 1}
                </CardTitle>
                <Badge variant="secondary" className="bg-available/20 text-available-foreground">
                  <Users className="h-3 w-3 mr-1" />
                  {availableCountForDay} müsait çalışan
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                {WORK_HOURS.map((hour) => {
                  const shift = getShiftAtSlot(weekDates[selectedDay], hour)
                  const isAvailable = selectedEmployee
                    ? isEmployeeAvailableAt(selectedEmployee.id, selectedDay, hour)
                    : false
                  const isSelected =
                    selectedSlot?.date.getTime() === weekDates[selectedDay].getTime() &&
                    selectedSlot?.hour === hour

                  // Bu saatte müsait çalışan sayısı
                  const availableAtHour = employees.filter((emp) =>
                    isEmployeeAvailableAt(emp.id, selectedDay, hour)
                  ).length

                  return (
                    <div
                      key={hour}
                      onClick={() => handleSlotClick(weekDates[selectedDay], hour, selectedDay)}
                      className={cn(
                        'relative p-3 rounded-xl border-2 min-h-[100px] cursor-pointer transition-all',
                        shift && 'bg-shift/20 border-shift/40',
                        !shift && isAvailable && 'bg-available/10 border-available/30 hover:bg-available/20 hover:border-available/50',
                        !shift && !isAvailable && selectedEmployee && 'bg-muted/30 border-border cursor-not-allowed opacity-50',
                        !shift && !selectedEmployee && 'bg-card border-border hover:border-primary/50 hover:bg-accent/30',
                        isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
                      )}
                    >
                      {/* Saat başlığı */}
                      <div className="text-center mb-2">
                        <span className={cn(
                          'text-sm font-bold',
                          shift ? 'text-shift-foreground' : 'text-foreground'
                        )}>
                          {hour.toString().padStart(2, '0')}:00
                        </span>
                      </div>

                      {shift ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-center gap-1">
                            <User className="h-3 w-3 text-shift-foreground" />
                            <span className="text-xs font-medium text-shift-foreground truncate">
                              {shift.profiles?.full_name?.split(' ')[0]}
                            </span>
                          </div>
                          <button
                            onClick={(e) => handleDeleteShift(shift.id, e)}
                            className="w-full text-center py-1 rounded bg-destructive/10 hover:bg-destructive/20 transition-colors"
                          >
                            <X className="h-3 w-3 text-destructive mx-auto" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-center">
                          {!selectedEmployee && availableAtHour > 0 && (
                            <span className="text-[10px] text-muted-foreground">
                              {availableAtHour} kişi müsait
                            </span>
                          )}
                          {selectedEmployee && isAvailable && (
                            <div className="flex flex-col items-center gap-1">
                              <Plus className="h-4 w-4 text-available-foreground" />
                              <span className="text-[10px] text-available-foreground">Ekle</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Seçili günün mevcut vardiayları */}
          {getShiftsForDay(selectedDay).length > 0 && (
            <Card className="bg-card border-border mt-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Bu Günün Vardiayları</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {getShiftsForDay(selectedDay).map((shift) => (
                    <div
                      key={shift.id}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-shift/20 border border-shift/30"
                    >
                      <Clock className="h-4 w-4 text-shift-foreground" />
                      <span className="text-sm font-medium text-shift-foreground">
                        {formatTime(shift.start_time)}-{formatTime(shift.end_time)}
                      </span>
                      <span className="text-sm text-muted-foreground">•</span>
                      <span className="text-sm">{shift.profiles?.full_name}</span>
                      <button
                        onClick={(e) => handleDeleteShift(shift.id, e)}
                        className="ml-1 p-1 rounded hover:bg-destructive/20 transition-colors"
                      >
                        <X className="h-3 w-3 text-destructive" />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sağ: Çalışanlar (müsait olanlar önce) */}
        <div className="xl:col-span-1">
          <Card className="bg-card border-border sticky top-4">
            <CardHeader className="pb-2 border-b border-border">
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Çalışanlar
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {DAY_NAMES[selectedDay]} günü müsait olanlar önce gösterilir
              </p>
            </CardHeader>
            <CardContent className="p-2">
              <ScrollArea className="h-[500px]">
                <div className="space-y-2 pr-2">
                  {sortedEmployees.map((employee) => {
                    const dayAvailability = getEmployeeAvailability(employee.id, selectedDay)
                    const isAvailableToday = dayAvailability.length > 0
                    const isSelected = selectedEmployee?.id === employee.id
                    const initials = employee.full_name
                      ?.split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2)

                    return (
                      <div
                        key={employee.id}
                        className={cn(
                          'rounded-xl border-2 transition-all overflow-hidden',
                          isAvailableToday
                            ? isSelected
                              ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                              : 'border-available/30 bg-available/5 hover:border-available/50'
                            : 'border-border bg-muted/30 opacity-60'
                        )}
                      >
                        {/* Çalışan header - tıklanabilir */}
                        <div
                          onClick={() => isAvailableToday && setSelectedEmployee(isSelected ? null : employee)}
                          className={cn(
                            'flex items-center gap-3 p-3',
                            isAvailableToday ? 'cursor-pointer' : 'cursor-not-allowed'
                          )}
                        >
                          <Avatar className="h-10 w-10">
                            <AvatarFallback
                              className={cn(
                                'text-sm font-bold',
                                isSelected
                                  ? 'bg-primary text-primary-foreground'
                                  : isAvailableToday
                                  ? 'bg-available/30 text-available-foreground'
                                  : 'bg-muted text-muted-foreground'
                              )}
                            >
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">{employee.full_name}</p>
                            {isAvailableToday ? (
                              <p className="text-xs text-available-foreground">
                                {dayAvailability.map((a) => 
                                  `${formatTime(a.start_time)}-${formatTime(a.end_time)}`
                                ).join(', ')}
                              </p>
                            ) : (
                              <p className="text-xs text-muted-foreground">Bugün müsait değil</p>
                            )}
                          </div>
                          {isSelected && (
                            <Check className="h-5 w-5 text-primary shrink-0" />
                          )}
                        </div>

                        {/* Hızlı atama butonları - sadece seçili ve müsait ise */}
                        {isSelected && isAvailableToday && (
                          <div className="px-3 pb-3 pt-1 border-t border-border/50">
                            <p className="text-[10px] text-muted-foreground mb-2">Hızlı Atama:</p>
                            <div className="flex flex-wrap gap-1">
                              {dayAvailability.map((avail) => {
                                const startHour = parseInt(avail.start_time.split(':')[0])
                                const endHour = parseInt(avail.end_time.split(':')[0])
                                const hours = Array.from(
                                  { length: endHour - startHour },
                                  (_, i) => startHour + i
                                )

                                return hours.map((hour) => {
                                  const hasShift = getShiftAtSlot(weekDates[selectedDay], hour)
                                  return (
                                    <button
                                      key={hour}
                                      onClick={() => !hasShift && handleQuickAssign(employee, hour)}
                                      disabled={!!hasShift || assigning}
                                      className={cn(
                                        'px-2 py-1 text-xs rounded-md transition-all',
                                        hasShift
                                          ? 'bg-muted text-muted-foreground cursor-not-allowed line-through'
                                          : 'bg-primary/20 text-primary hover:bg-primary/30 font-medium'
                                      )}
                                    >
                                      {hour.toString().padStart(2, '0')}:00
                                    </button>
                                  )
                                })
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Atama Onay Modal */}
      {selectedSlot && selectedEmployee && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-sm bg-card border-border shadow-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Vardiya Onayla
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {selectedEmployee.full_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{selectedEmployee.full_name}</p>
                  <p className="text-sm text-muted-foreground">Çalışan</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 rounded-lg bg-shift/10 border border-shift/20">
                <Clock className="h-8 w-8 text-shift-foreground" />
                <div>
                  <p className="font-semibold text-shift-foreground">
                    {selectedSlot.hour.toString().padStart(2, '0')}:00 - {(selectedSlot.hour + 1).toString().padStart(2, '0')}:00
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {DAY_NAMES[selectedDay]}, {selectedSlot.date.getDate()}/{selectedSlot.date.getMonth() + 1}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setSelectedSlot(null)}
                  disabled={assigning}
                >
                  İptal
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleAssignShift}
                  disabled={assigning}
                >
                  {assigning ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      Onayla
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
