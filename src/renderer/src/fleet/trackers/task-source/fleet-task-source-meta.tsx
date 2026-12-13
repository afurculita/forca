// Forca fork: how the 'fleet' task source (Asana, Local, Custom) appears in Orca's lists.
import { ListTodo } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const FLEET_TASK_SOURCE_LABEL = 'More trackers'

export function FleetTrackersIcon({ className }: { className?: string }): React.JSX.Element {
  return <ListTodo className={className} aria-hidden />
}

export const FLEET_TASK_PROVIDER_META = {
  label: FLEET_TASK_SOURCE_LABEL,
  description: 'Asana, Local tasks and your own scripts (Forca).',
  Icon: FleetTrackersIcon
}

export function FleetTaskSourceSetup({
  onOpenIntegrations
}: {
  onOpenIntegrations: () => void
}): React.JSX.Element {
  return (
    <div className="space-y-2 text-xs text-muted-foreground">
      <p>
        Local tasks work right away. Connect Asana or add your own script under Integrations → More
        task trackers.
      </p>
      <Button variant="outline" size="sm" onClick={onOpenIntegrations}>
        Open Integrations
      </Button>
    </div>
  )
}
