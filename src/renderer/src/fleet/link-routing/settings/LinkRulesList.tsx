import { useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type ScreenReaderInstructions,
  type UniqueIdentifier
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ruleMatchText } from '../link-reason-text'
import type { LinkRule, LinkRuleMatch } from '../link-rules'
import { useLinkRouting } from '../link-routing-store'
import { RuleTargetSelect } from './RuleTargetSelect'
import { targetFromValue, targetValue } from './rule-target'

/**
 * Forca fork: Settings › Links › Rules. In order; the first rule that is on and matches wins.
 * Drag a row by its handle to reorder (keyboard: focus the handle, Space, arrows, Space).
 */

function SourceLabel({ source }: { source: LinkRule['source'] }): React.JSX.Element | null {
  const t = useTranslate()
  if (source === 'manual') {
    return null
  }
  return (
    <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
      {source === 'arc'
        ? t('fleet.linkRouting.rules.fromArc', 'From Arc')
        : t('fleet.linkRouting.rules.learned', 'Learned')}
    </span>
  )
}

function RuleRow({ rule, index, count }: { rule: LinkRule; index: number; count: number }) {
  const t = useTranslate()
  const updateRule = useLinkRouting((state) => state.updateRule)
  const removeRule = useLinkRouting((state) => state.removeRule)
  const moveRule = useLinkRouting((state) => state.moveRule)
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging
  } = useSortable({ id: rule.id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-testid="fleet-link-rule"
      className={cn(
        'flex items-center gap-2 border-b border-border/60 bg-background py-2 last:border-b-0',
        isDragging && 'relative z-10 opacity-80 shadow-sm'
      )}
    >
      <Button
        ref={setActivatorNodeRef}
        type="button"
        variant="ghost"
        size="icon-xs"
        data-testid="fleet-link-rule-drag"
        className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
        aria-label={t('fleet.linkRouting.rules.drag', 'Drag to reorder')}
        {...attributes}
        {...listeners}
      >
        <GripVertical />
      </Button>
      <Switch
        checked={rule.enabled}
        onCheckedChange={(enabled) => updateRule(rule.id, { enabled })}
        aria-label={t('fleet.linkRouting.rules.on', 'Rule on')}
      />
      <span className="min-w-0 flex-1 truncate text-sm" title={ruleMatchText(t, rule.match)}>
        {ruleMatchText(t, rule.match)}
      </span>
      <SourceLabel source={rule.source} />
      <span aria-hidden className="text-muted-foreground">
        →
      </span>
      <RuleTargetSelect
        value={targetValue(rule.target)}
        ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
        onChange={(value) => {
          const target = targetFromValue(value)
          if (target) {
            updateRule(rule.id, { target })
          }
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={index === 0}
        aria-label={t('fleet.linkRouting.rules.up', 'Move up')}
        onClick={() => moveRule(index, index - 1)}
      >
        <ChevronUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={index === count - 1}
        aria-label={t('fleet.linkRouting.rules.down', 'Move down')}
        onClick={() => moveRule(index, index + 1)}
      >
        <ChevronDown />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('fleet.linkRouting.rules.delete', 'Delete rule')}
        onClick={() => removeRule(rule.id)}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

function isMatchKind(value: string): value is LinkRuleMatch['kind'] {
  return value === 'site' || value === 'contains' || value === 'exact'
}

function AddRuleForm(): React.JSX.Element {
  const t = useTranslate()
  const [kind, setKind] = useState<LinkRuleMatch['kind']>('site')
  const [value, setValue] = useState('')
  const [target, setTarget] = useState('on-screen')
  const addRules = useLinkRouting((state) => state.addRules)
  const add = (): void => {
    const parsed = targetFromValue(target)
    if (!value.trim() || !parsed) {
      return
    }
    addRules([{ match: { kind, value: value.trim() }, target: parsed, source: 'manual' }])
    setValue('')
  }
  return (
    <form
      className="flex flex-wrap items-center gap-2 pt-3"
      onSubmit={(event) => {
        event.preventDefault()
        add()
      }}
    >
      <Select value={kind} onValueChange={(next) => isMatchKind(next) && setKind(next)}>
        <SelectTrigger
          size="sm"
          className="w-36"
          aria-label={t('fleet.linkRouting.rules.when', 'When')}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="site">{t('fleet.linkRouting.match.site', 'Site is')}</SelectItem>
          <SelectItem value="contains">
            {t('fleet.linkRouting.match.contains', 'Address contains')}
          </SelectItem>
          <SelectItem value="exact">{t('fleet.linkRouting.match.exact', 'Address is')}</SelectItem>
        </SelectContent>
      </Select>
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={
          kind === 'site'
            ? t('fleet.linkRouting.rules.sitePlaceholder', 'linear.app/acme')
            : t('fleet.linkRouting.rules.textPlaceholder', 'Text or address')
        }
        aria-label={t('fleet.linkRouting.rules.value', 'Rule text')}
        className="h-8 min-w-40 flex-1"
      />
      <RuleTargetSelect
        value={target}
        onChange={setTarget}
        ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
      />
      <Button type="submit" size="sm" disabled={!value.trim()}>
        {t('fleet.linkRouting.rules.add', 'Add rule')}
      </Button>
    </form>
  )
}

// A small move before a drag starts, so a click on the handle stays a click.
const POINTER_SENSOR_OPTIONS = { activationConstraint: { distance: 5 } }
const KEYBOARD_SENSOR_OPTIONS = { coordinateGetter: sortableKeyboardCoordinates }

export function LinkRulesList(): React.JSX.Element {
  const t = useTranslate()
  const rules = useLinkRouting((state) => state.rules)
  const moveRule = useLinkRouting((state) => state.moveRule)
  const sensors = useSensors(
    useSensor(PointerSensor, POINTER_SENSOR_OPTIONS),
    useSensor(KeyboardSensor, KEYBOARD_SENSOR_OPTIONS)
  )
  // dnd-kit's own spoken messages read out rule ids; say the rule and its place instead.
  const ruleText = (id: UniqueIdentifier): string => {
    const rule = rules.find((item) => item.id === id)
    return rule ? ruleMatchText(t, rule.match) : ''
  }
  const place = (id: UniqueIdentifier | undefined): number =>
    rules.findIndex((rule) => rule.id === id) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t('fleet.linkRouting.rules.dragStart', 'Picked up rule {{rule}}.', {
        rule: ruleText(active.id)
      }),
    onDragOver: ({ active, over }) =>
      over
        ? t(
            'fleet.linkRouting.rules.dragOver',
            'Rule {{rule}} is at position {{place}} of {{count}}.',
            {
              rule: ruleText(active.id),
              place: place(over.id),
              count: rules.length
            }
          )
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? t(
            'fleet.linkRouting.rules.dragEnd',
            'Rule {{rule}} moved to position {{place}} of {{count}}.',
            {
              rule: ruleText(active.id),
              place: place(over.id),
              count: rules.length
            }
          )
        : undefined,
    onDragCancel: ({ active }) =>
      t('fleet.linkRouting.rules.dragCancel', 'Rule {{rule}} stays where it was.', {
        rule: ruleText(active.id)
      })
  }
  const screenReaderInstructions: ScreenReaderInstructions = {
    draggable: t(
      'fleet.linkRouting.rules.dragHelp',
      'To move a rule, press Space, use the arrow keys, then press Space again. Escape cancels.'
    )
  }
  const onDragEnd = ({ active, over }: DragEndEvent): void => {
    if (!over || active.id === over.id) {
      return
    }
    const from = rules.findIndex((rule) => rule.id === active.id)
    const to = rules.findIndex((rule) => rule.id === over.id)
    if (from !== -1 && to !== -1) {
      moveRule(from, to)
    }
  }
  return (
    <div>
      {rules.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">
          {t(
            'fleet.linkRouting.rules.empty',
            'No rules yet. Forca still places links it knows; add a rule for the rest, or import your Arc routes.'
          )}
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{ announcements, screenReaderInstructions }}
        >
          <SortableContext items={rules} strategy={verticalListSortingStrategy}>
            <ul>
              {rules.map((rule, index) => (
                <RuleRow key={rule.id} rule={rule} index={index} count={rules.length} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <AddRuleForm />
    </div>
  )
}
