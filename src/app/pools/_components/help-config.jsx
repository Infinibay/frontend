import { Layers, Move3d, Pause } from 'lucide-react';

// ---------------------------------------------------------------------------
// Contextual help (matches the house pattern used across the app).
// Extracted verbatim from the page so the page body stays focused on data flow.
// ---------------------------------------------------------------------------

export const HELP_CONFIG = {
  title: 'Pools',
  description: 'Keep a group of ready-to-use desktops running in the background so users can connect right away.',
  icon: <Layers size={20} />,
  sections: [
    {
      id: 'types',
      title: 'Personal vs shared pools',
      icon: <Layers size={16} />,
      content: (
        <p>
          <strong>Persistent</strong> pools give each user their own dedicated desktop that keeps
          files and settings between sessions. <strong>Non-persistent</strong> pools hand out any
          available desktop and automatically reset it to a clean starting state when the user signs
          out.
        </p>
      )
    },
    {
      id: 'sizing',
      title: 'Pool size & auto-scaling',
      icon: <Move3d size={16} />,
      content: (
        <p>
          <strong>Minimum ready</strong> is how many desktops stay pre-started in the background so
          users never wait for a boot. <strong>Maximum</strong> limits how many desktops the pool can
          create during busy periods.
        </p>
      )
    },
    {
      id: 'draining',
      title: 'Pausing new sessions',
      icon: <Pause size={16} />,
      content: (
        <p>
          Pausing a pool stops assigning new users while letting current sessions finish naturally —
          useful before updates or maintenance. Click <strong>Resume sessions</strong> to accept new
          connections again.
        </p>
      )
    }
  ],
  quickTips: [
    'Click any pool to inspect its desktops and settings',
    'Pause new sessions before maintenance so active users are not disconnected',
    'Set Minimum ready for instant logins and Maximum to cap resource usage'
  ]
};
