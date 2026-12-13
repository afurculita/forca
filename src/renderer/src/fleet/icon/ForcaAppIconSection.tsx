import { useState } from 'react'
import type React from 'react'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { AppIconSelector } from '@/components/settings/appearance/AppIconSelector'
import {
  CUSTOM_APP_ICON_ID,
  type AppIconId
} from '../../../../shared/app-lifecycle/identity/app-icon'
import { ForcaIconDesigner } from './ForcaIconDesigner'

type ForcaAppIconSectionProps = {
  value: AppIconId
  onChange: (value: AppIconId) => void
}

/** Forca fork: upstream's icon picker plus the Forca icon designer, which saves its art as the custom icon. */
export function ForcaAppIconSection({
  value,
  onChange
}: ForcaAppIconSectionProps): React.JSX.Element {
  // Remounting the picker makes it re-read the custom icon preview the designer just replaced.
  const [pickerRevision, setPickerRevision] = useState(0)
  const iconApi = isWebClientLocation() ? undefined : window.api.fleet?.icon
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <AppIconSelector key={pickerRevision} value={value} onChange={onChange} />
      {iconApi ? (
        <ForcaIconDesigner
          api={iconApi}
          isActive={value === CUSTOM_APP_ICON_ID}
          onApplied={() => {
            setPickerRevision((revision) => revision + 1)
            onChange(CUSTOM_APP_ICON_ID)
          }}
        />
      ) : null}
    </div>
  )
}
