'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { WeekPicker } from '@/components/availability/week-picker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useUser } from '@/lib/hooks/use-user'
import { createClient } from '@/lib/supabase/client'
import { Profile, Availability } from '@/lib/types/database'
import {
  getWeekStart,
  formatDate,
  DAY_NAMES,
  SHORT_DAY_NAMES,
  formatTime,
} from '@/lib/utils/date-helpers'
import { Loader2, Eye, Clock, CheckCircle, XCircle } from 'lucide-react'

interface EmployeeWithAvailability extends Profile {
  availability: Availability[]
}

export default function AdminEmployeesPage() {
  const { loading: userLoading, isAdmin } = useUser()
  const router = useRouter()
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))
  const [employees, setEmployees] = useState<EmployeeWithAvailability[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedEmployee, setSelectedEmployee] =
    useState<EmployeeWithAvailability | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    if (!userLoading && !isAdmin) {
      router.push('/dashboard')
    }
  }, [userLoading, isAdmin, router])

  useEffect(() => {
    if (isAdmin) {
      fetchEmployees()
    }
  }, [weekStart, isAdmin])

  async function fetchEmployees() {
    setLoading(true)
    const supabase = createClient()

    // Fetch all employees
    const { data: employeesData } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'employee')
      .order('full_name', { ascending: true })

    if (!employeesData || employeesData.length === 0) {
      setEmployees([])
      setLoading(false)
      return
    }

    // Fetch availability for this week
    const { data: availabilityData } = await supabase
      .from('availability')
      .select('*')
      .eq('week_start', formatDate(weekStart))

    // Combine data
    const employeesWithAvailability: EmployeeWithAvailability[] = (employeesData as Profile[]).map((emp) => ({
      ...emp,
      availability:
        (availabilityData as Availability[] | null)?.filter((a) => a.user_id === emp.id) || [],
    }))

    setEmployees(employeesWithAvailability)
    setLoading(false)
  }

  function openEmployeeDetails(employee: EmployeeWithAvailability) {
    setSelectedEmployee(employee)
    setDialogOpen(true)
  }

  function getAvailabilityDays(availability: Availability[]): number[] {
    return [...new Set(availability.map((a) => a.day_of_week))].sort()
  }

  if (userLoading) {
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
    <>
      <Header
        title="Çalışanlar"
        description="Çalışan listesi ve haftalık müsaitlik durumları"
      />

      <div className="mb-6 flex justify-center">
        <WeekPicker weekStart={weekStart} onWeekChange={setWeekStart} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : employees.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <h3 className="text-lg font-semibold text-foreground">
              Çalışan bulunamadı
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Henüz sisteme kayıtlı çalışan bulunmuyor.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Çalışan Listesi ({employees.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead>Çalışan</TableHead>
                  <TableHead>E-posta</TableHead>
                  <TableHead>Müsaitlik Durumu</TableHead>
                  <TableHead>Müsait Günler</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => {
                  const availableDays = getAvailabilityDays(
                    employee.availability
                  )
                  const hasAvailability = employee.availability.length > 0

                  const initials = employee.full_name
                    ?.split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)

                  return (
                    <TableRow key={employee.id} className="border-border">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary/20 text-primary text-xs">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">
                            {employee.full_name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {employee.email}
                      </TableCell>
                      <TableCell>
                        {hasAvailability ? (
                          <Badge
                            variant="secondary"
                            className="bg-available/20 text-available-foreground"
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Girildi
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-destructive/20 text-destructive"
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Girilmedi
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {hasAvailability ? (
                          <div className="flex gap-1">
                            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                              <span
                                key={day}
                                className={`text-xs px-1.5 py-0.5 rounded ${
                                  availableDays.includes(day)
                                    ? 'bg-available/20 text-available-foreground'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {SHORT_DAY_NAMES[day]}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEmployeeDetails(employee)}
                          disabled={!hasAvailability}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Detay
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Employee Availability Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedEmployee && (
                <>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/20 text-primary text-sm">
                      {selectedEmployee.full_name
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  {selectedEmployee.full_name}
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Bu haftaki müsaitlik detayları
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[400px]">
            <div className="space-y-3 py-4">
              {DAY_NAMES.map((dayName, dayIndex) => {
                const dayAvailability =
                  selectedEmployee?.availability.filter(
                    (a) => a.day_of_week === dayIndex
                  ) || []

                return (
                  <div
                    key={dayIndex}
                    className="flex items-start gap-4 rounded-lg bg-accent/30 p-3"
                  >
                    <div className="min-w-[100px]">
                      <span className="font-medium">{dayName}</span>
                    </div>
                    <div className="flex-1">
                      {dayAvailability.length === 0 ? (
                        <span className="text-sm text-muted-foreground italic">
                          Müsait değil
                        </span>
                      ) : (
                        <div className="space-y-1">
                          {dayAvailability.map((a, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 text-sm text-available-foreground"
                            >
                              <Clock className="h-3 w-3" />
                              <span>
                                {formatTime(a.start_time)} -{' '}
                                {formatTime(a.end_time)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  )
}

