'use client'

import React, { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Add01Icon,
  Delete02Icon,
  Sofa01Icon,
} from '@hugeicons/core-free-icons'
import { Persona } from '@/components/ai-elements/persona'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TextMorph } from '@/components/ui/text-morph'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  SettingsCard,
  SettingsSectionHeader,
  SettingSwitchRow,
} from '@/components/settings/settings-shared'
import {
  AVAILABLE_MATERIALS,
  AVAILABLE_STYLES,
  type RoomSpace,
  type SpacesSettings,
} from '@/components/settings/settings-types'

interface SpacesSectionProps {
  rooms: RoomSpace[]
  onRoomsChange: (next: RoomSpace[]) => void
  spaces: SpacesSettings
  onSpacesChange: (next: SpacesSettings) => void
}

export function SpacesSection({
  rooms,
  onRoomsChange,
  spaces,
  onSpacesChange,
}: SpacesSectionProps) {
  const [isOrbReady, setIsOrbReady] = useState(false)
  const [roomDialogOpen, setRoomDialogOpen] = useState(false)
  const [draft, setDraft] = useState({
    name: '',
    dimensions: '',
    wallMaterial: 'Reinforced Brick & Plaster',
    maxTvSpan: '',
    powerPoint: '16A Surge Outlet',
    notes: '',
  })

  const toggleChip = (list: string[], value: string): string[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.name.trim() || !draft.dimensions.trim()) {
      toast.error('Please enter a room name and dimensions')
      return
    }
    const created: RoomSpace = {
      id: `room-${Date.now()}`,
      name: draft.name.trim(),
      dimensions: draft.dimensions.trim(),
      wallMaterial: draft.wallMaterial.trim() || 'Standard Drywall',
      maxTvSpan: draft.maxTvSpan.trim() || 'Up to 55 in',
      powerPoint: draft.powerPoint.trim() || '16A Standard',
      notes: draft.notes.trim(),
    }
    onRoomsChange([...rooms, created])
    setRoomDialogOpen(false)
    setDraft({
      name: '',
      dimensions: '',
      wallMaterial: 'Reinforced Brick & Plaster',
      maxTvSpan: '',
      powerPoint: '16A Surge Outlet',
      notes: '',
    })
    toast.success('Room dimensions added', { description: created.name })
  }

  const activeHobCount = [
    spaces.hobUseRoomDims,
    spaces.hobPrioritizeBee5Star,
    spaces.hobSuggestComplements,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Spaces &amp; Aesthetic Profile"
        description="Save room dimensions, wall construction, electrical capacity, and preferred materials for furniture and appliance compatibility."
        action={
          <Button
            type="button"
            onClick={() => setRoomDialogOpen(true)}
            className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 h-9 px-3.5 text-xs font-medium active:scale-[0.97] transition-transform duration-150 cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
            Add Room Spec
          </Button>
        }
      />

      {/* Saved Room Profiles */}
      <SettingsCard
        title="Saved Room Specs &amp; Clearance"
        description="Reference measurements for TV screen distances, washer alcoves, and sofa footprints"
        headerAction={
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{rooms.length}</TextMorph>
            <span>{rooms.length === 1 ? 'room' : 'rooms'}</span>
          </span>
        }
      >
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200/80 bg-white p-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8  flex items-center justify-center shrink-0">
                      <HugeiconsIcon icon={Sofa01Icon} className="size-6 text-neutral-700" />
                    </div>
                    <div>
                      <p className="type-small-body font-medium text-foreground">{room.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {room.dimensions}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      onRoomsChange(rooms.filter((r) => r.id !== room.id))
                      toast.success('Room removed', { description: room.name })
                    }}
                    aria-label={`Remove ${room.name}`}
                    className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-neutral-50/80 border border-gray-100 rounded-lg p-2.5">
                  <div>
                    <span className="text-muted-foreground block">Clearance / Span</span>
                    <span className="font-medium text-foreground tabular-nums">{room.maxTvSpan}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Power Point</span>
                    <span className="font-medium text-foreground tabular-nums">{room.powerPoint}</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-gray-100">
                    <span className="text-muted-foreground block">Wall / Floor Surface</span>
                    <span className="font-medium text-foreground">{room.wallMaterial}</span>
                  </div>
                </div>

                {room.notes && (
                  <p className="text-xs text-muted-foreground leading-relaxed">{room.notes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </SettingsCard>

      {/* Taste & Material Affinity */}
      <SettingsCard
        title="Interior Styles &amp; Finish Affinity"
        description="Highlight compatible finishes across ThreadHome home furniture and appliance collections"
        footer={
          <>
            <span className="type-body-12-400 text-muted-foreground inline-flex items-center flex-wrap gap-x-1">
              <TextMorph className="font-medium text-foreground">{spaces.styles.length}</TextMorph>
              <span>styles and</span>
              <TextMorph className="font-medium text-foreground">{spaces.materials.length}</TextMorph>
              <span>materials selected</span>
            </span>
            <Button
              type="button"
              onClick={() => toast.success('Design & material profile saved')}
              className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
            >
              Save Taste Profile
            </Button>
          </>
        }
      >
        <div className="p-5 sm:p-6 flex flex-col gap-3">
          <p className="type-small-body font-medium text-foreground">Design Aesthetics</p>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_STYLES.map((style) => {
              const active = spaces.styles.includes(style)
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() =>
                    onSpacesChange({
                      ...spaces,
                      styles: toggleChip(spaces.styles, style),
                    })
                  }
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium border transition-colors duration-150 cursor-pointer active:scale-[0.97]',
                    active
                      ? 'bg-neutral-950 text-white border-neutral-950'
                      : 'bg-white text-neutral-700 border-gray-200/80 hover:border-neutral-400 hover:bg-neutral-50'
                  )}
                >
                  {style}
                </button>
              )
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-3">
          <p className="type-small-body font-medium text-foreground">
            Preferred Materials &amp; Finishes
          </p>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_MATERIALS.map((mat) => {
              const active = spaces.materials.includes(mat)
              return (
                <button
                  key={mat}
                  type="button"
                  onClick={() =>
                    onSpacesChange({
                      ...spaces,
                      materials: toggleChip(spaces.materials, mat),
                    })
                  }
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium border transition-colors duration-150 cursor-pointer active:scale-[0.97]',
                    active
                      ? 'bg-neutral-950 text-white border-neutral-950'
                      : 'bg-white text-neutral-700 border-gray-200/80 hover:border-neutral-400 hover:bg-neutral-50'
                  )}
                >
                  {mat}
                </button>
              )
            })}
          </div>
        </div>
      </SettingsCard>

      {/* Hob AI Assistant Calibration */}
      <SettingsCard
        title="Hob Specialist Calibration"
        description="Tailor ThreadHome’s AI product specialist to your spaces and energy requirements"
        headerAction={
          <span
            style={{
              backgroundImage: "url('/image%20copy.webp')",
              backgroundSize: 'cover',
              backgroundPosition: '50% 86%',
            }}
            className="inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full text-xs font-medium bg-[#060918] text-white border border-white/15 shadow-xs overflow-hidden"
          >
            <span className="relative size-5 rounded-full overflow-hidden flex items-center justify-center shrink-0">
              {!isOrbReady && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#f5b8e8_0%,#d946b8_48%,#86198f_100%)] opacity-85"
                />
              )}
              <Persona
                variant="opal"
                state="idle"
                onReady={() => setIsOrbReady(true)}
                className="size-5"
              />
            </span>
            <span className="shimmer-text-light drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">Hob AI</span>
            <span aria-hidden="true" className="text-white/40">•</span>
            <span className="inline-flex items-center tabular-nums text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              <TextMorph>{activeHobCount}</TextMorph>
              <span>/3</span>
            </span>
          </span>
        }
      >
        <SettingSwitchRow
          id="hob-room-dims"
          title="Filter Recommendations by Saved Room Dimensions"
          description="Prevent Hob from recommending TVs or appliances that exceed your saved wall span or alcove width."
          checked={spaces.hobUseRoomDims}
          onCheckedChange={(hobUseRoomDims) =>
            onSpacesChange({ ...spaces, hobUseRoomDims })
          }
        />
        <SettingSwitchRow
          id="hob-bee"
          title="Prioritize 5-Star BEE &amp; Inverter Appliances"
          description="Prefer energy-efficient motors, low-dB wash cycles, and eco-standby displays in product comparisons."
          checked={spaces.hobPrioritizeBee5Star}
          onCheckedChange={(hobPrioritizeBee5Star) =>
            onSpacesChange({ ...spaces, hobPrioritizeBee5Star })
          }
        />
        <SettingSwitchRow
          id="hob-match"
          title="Suggest Complementary Finishes"
          description="Show finish pairings (such as Onyx Black appliances with dark walnut stands) during consultations."
          checked={spaces.hobSuggestComplements}
          onCheckedChange={(hobSuggestComplements) =>
            onSpacesChange({ ...spaces, hobSuggestComplements })
          }
        />
      </SettingsCard>

      {/* Add Room Dialog */}
      <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
        <DialogContent className="sm:max-w-md font-switzer">
          <DialogHeader>
            <DialogTitle>Add Room Specification</DialogTitle>
            <DialogDescription>
              Save clearances and electrical points for smarter product sizing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRoom} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="room-name">Room Name</Label>
              <Input
                id="room-name"
                placeholder="e.g. Primary Bedroom, Kitchen"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="room-dims">Dimensions</Label>
                <Input
                  id="room-dims"
                  placeholder="14 × 12 ft"
                  value={draft.dimensions}
                  onChange={(e) => setDraft({ ...draft, dimensions: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="room-span">Max Span / Width</Label>
                <Input
                  id="room-span"
                  placeholder="Up to 55 in / 700mm"
                  value={draft.maxTvSpan}
                  onChange={(e) => setDraft({ ...draft, maxTvSpan: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="room-wall">Wall / Surface</Label>
                <Input
                  id="room-wall"
                  value={draft.wallMaterial}
                  onChange={(e) => setDraft({ ...draft, wallMaterial: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="room-power">Power Point</Label>
                <Input
                  id="room-power"
                  value={draft.powerPoint}
                  onChange={(e) => setDraft({ ...draft, powerPoint: e.target.value })}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="room-notes">Lighting / Water Notes</Label>
              <Input
                id="room-notes"
                placeholder="Sunlight angle, hard water inlet, acoustic needs..."
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoomDialogOpen(false)}
                className="rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer"
              >
                Save Room
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
