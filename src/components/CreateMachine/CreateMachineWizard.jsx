'use client';

import React, { useState } from 'react';
import { CreateDesktopWizard } from './CreateDesktopWizard';
import { HostCapacityImpactPanel } from './HostCapacityImpactPanel';

/**
 * Full-page wrapper for the 5-step Create Desktop Wizard (/desktops/new and
 * /departments/[name]/desktops/new) paired with the live Host Capacity Impact panel.
 */
export default function CreateMachineWizard({
  departmentId = null,
  initialBlueprintId = null,
}) {
  const [requestedHardware, setRequestedHardware] = useState({
    cores: 4,
    ram: 8,
    storage: 60,
    label: 'Selected configuration',
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      <div className="studio-card p-6 min-w-0">
        <CreateDesktopWizard
          departmentId={departmentId}
          initialBlueprintId={initialBlueprintId}
          onHardwareChange={setRequestedHardware}
        />
      </div>

      <aside aria-label="Host capacity impact" className="lg:sticky lg:top-20">
        <HostCapacityImpactPanel requested={requestedHardware} />
      </aside>
    </div>
  );
}
