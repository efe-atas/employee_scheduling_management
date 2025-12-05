'use client'

import { useUser } from '@/lib/hooks/use-user'
import { Badge } from '@/components/ui/badge'

interface HeaderProps {
  title: string
  description?: string
}

export function Header({ title, description }: HeaderProps) {
  const { isAdmin } = useUser()

  return (
    <header className="mb-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {isAdmin && (
          <Badge variant="secondary" className="bg-primary/20 text-primary">
            Yönetici
          </Badge>
        )}
      </div>
      {description && (
        <p className="mt-1 text-muted-foreground">{description}</p>
      )}
    </header>
  )
}

