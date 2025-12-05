'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { useUser } from '@/lib/hooks/use-user'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Shift, Availability } from '@/lib/types/database'
import { formatDateTurkish, getWeekStart, formatDate, DAY_NAMES } from '@/lib/utils/date-helpers'
import { Calendar, Clock, Users, CalendarCheck } from 'lucide-react'

export default function DashboardPage() {
  const { profile, loading, isAdmin } = useUser()
  const router = useRouter()
  const [upcomingShifts, setUpcomingShifts] = useState<Shift[]>([])
  const [weeklyAvailability, setWeeklyAvailability] = useState<Availability[]>([])
  const [stats, setStats] = useState({
    totalEmployees: 0,
    thisWeekShifts: 0,
    pendingAvailability: 0,
  })

  useEffect(() => {
    if (!loading && profile) {
      if (isAdmin) {
        fetchAdminData()
      } else {
        fetchEmployeeData()
      }
    }
  }, [loading, profile, isAdmin])

  async function fetchEmployeeData() {
    const supabase = createClient()
    const today = new Date()
    const weekStart = getWeekStart(today)

    // Fetch upcoming shifts
    const { data: shifts } = await supabase
      .from('shifts')
      .select('*')
      .eq('user_id', profile!.id)
      .gte('shift_date', formatDate(today))
      .order('shift_date', { ascending: true })
      .limit(5)

    setUpcomingShifts(shifts || [])

    // Fetch this week's availability
    const { data: availability } = await supabase
      .from('availability')
      .select('*')
      .eq('user_id', profile!.id)
      .eq('week_start', formatDate(weekStart))
      .order('day_of_week', { ascending: true })

    setWeeklyAvailability(availability || [])
  }

  async function fetchAdminData() {
    const supabase = createClient()
    const today = new Date()
    const weekStart = getWeekStart(today)

    // Get employee count
    const { count: employeeCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'employee')

    // Get this week's shifts count
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    const { count: shiftsCount } = await supabase
      .from('shifts')
      .select('*', { count: 'exact', head: true })
      .gte('shift_date', formatDate(weekStart))
      .lte('shift_date', formatDate(weekEnd))

    // Get employees with availability this week
    const { data: availabilityData } = await supabase
      .from('availability')
      .select('user_id')
      .eq('week_start', formatDate(weekStart))

    const uniqueUsers = new Set((availabilityData as { user_id: string }[] | null)?.map(a => a.user_id) || [])

    setStats({
      totalEmployees: employeeCount || 0,
      thisWeekShifts: shiftsCount || 0,
      pendingAvailability: (employeeCount || 0) - uniqueUsers.size,
    })
  }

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
        title={`Hoş geldin, ${profile?.full_name?.split(' ')[0] || 'Kullanıcı'}!`}
        description={formatDateTurkish(new Date())}
      />

      {isAdmin ? (
        // Admin Dashboard
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Toplam Çalışan
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalEmployees}</div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Bu Hafta Vardiya
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.thisWeekShifts}</div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Müsaitlik Bekleyen
                </CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.pendingAvailability}</div>
                <p className="text-xs text-muted-foreground">
                  çalışan bu hafta için müsaitlik girmedi
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Hızlı Erişim</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <button
                onClick={() => router.push('/admin')}
                className="flex items-center gap-4 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent"
              >
                <div className="rounded-lg bg-primary/10 p-2">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Vardiya Planlama</h3>
                  <p className="text-sm text-muted-foreground">
                    Haftalık vardiya çizelgesini düzenle
                  </p>
                </div>
              </button>

              <button
                onClick={() => router.push('/admin/employees')}
                className="flex items-center gap-4 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent"
              >
                <div className="rounded-lg bg-primary/10 p-2">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Çalışanlar</h3>
                  <p className="text-sm text-muted-foreground">
                    Çalışan listesi ve müsaitlikler
                  </p>
                </div>
              </button>
            </CardContent>
          </Card>
        </div>
      ) : (
        // Employee Dashboard
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarCheck className="h-5 w-5 text-primary" />
                  Yaklaşan Vardiyalarım
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingShifts.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Yaklaşan vardiya bulunmuyor.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {upcomingShifts.map((shift) => (
                      <div
                        key={shift.id}
                        className="flex items-center justify-between rounded-lg bg-accent/30 p-3"
                      >
                        <div>
                          <p className="font-medium">
                            {formatDateTurkish(new Date(shift.shift_date))}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {shift.start_time.slice(0, 5)} - {shift.end_time.slice(0, 5)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Bu Hafta Müsaitliğim
                </CardTitle>
              </CardHeader>
              <CardContent>
                {weeklyAvailability.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground text-sm mb-3">
                      Bu hafta için müsaitlik girmediniz.
                    </p>
                    <button
                      onClick={() => router.push('/availability')}
                      className="text-primary text-sm font-medium hover:underline"
                    >
                      Müsaitlik Gir →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {weeklyAvailability.map((avail) => (
                      <div
                        key={avail.id}
                        className="flex items-center justify-between rounded-lg bg-available/10 p-2"
                      >
                        <span className="text-sm font-medium">
                          {DAY_NAMES[avail.day_of_week]}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {avail.start_time.slice(0, 5)} - {avail.end_time.slice(0, 5)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  )
}

