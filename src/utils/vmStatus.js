/**
 * VM Status Utilities
 *
 * Maps QEMU/Infinibay Core VM states (Machine.status) to frontend display
 * categories and actions.
 *
 * Status Flow (from Infinibay Core/StateSync):
 *
 * QMP Status (QEMU)     →  DB Status (Machine.status)  →  Frontend Category
 * ───────────────────────────────────────────────────────────────────────────
 * 'running'             →  'running'                 →  'active'
 * 'paused'              →  'suspended'               →  'suspended'
 * 'shutdown'            →  'off'                     →  'off'
 * 'suspended'           →  'suspended'               →  'suspended'
 * 'inmigrate'           →  'starting'                →  'transitional'
 * 'postmigrate'         →  'starting'                →  'transitional'
 * 'prelaunch'           →  'starting'                →  'transitional'
 * 'finish-migrate'      →  'starting'                →  'transitional'
 * 'restore-vm'          →  'starting'                →  'transitional'
 * 'watchdog'            →  'error'                   →  'error'
 * 'guest-panicked'      →  'error'                   →  'error'
 * 'io-error'            →  'error'                   →  'error'
 * 'colo'                →  'running'                 →  'active'
 *
 * Additional DB statuses set by VMLifecycle:
 * 'starting'            →  'transitional'
 * 'updating_hardware'   →  'transitional'
 * 'powering_off_update' →  'transitional'
 *
 * "Is the OS installed and Infinibay Agent handshaked?" is an orthogonal
 * dimension stored in MachineConfiguration.setupComplete. UI uses
 * isInstalling()/isReadyToUse() (declared below) for that distinction.
 */

/**
 * All valid DB statuses from Infinibay Core (Machine.status only — does not
 * include the orthogonal setupComplete flag).
 * @type {string[]}
 */
export const DB_VM_STATUSES = [
  'running',
  'off',
  'suspended',
  'paused',
  'building',
  'creating',
  'starting',
  'updating_hardware',
  'powering_off_update',
  'rebuilding',
  'error'
]

/**
 * Status categories for visual grouping
 */
export const STATUS_CATEGORY = {
  ACTIVE: 'active',
  OFF: 'off',
  SUSPENDED: 'suspended',
  TRANSITIONAL: 'transitional',
  ERROR: 'error'
}

/**
 * Maps DB status to frontend category
 * @param {string} status - The VM status from the database
 * @returns {string} The status category
 */
export const getStatusCategory = (status) => {
  if (!status) return STATUS_CATEGORY.OFF

  const normalizedStatus = status.toLowerCase()

  // Active states - VM is running and usable
  if (normalizedStatus === 'running') {
    return STATUS_CATEGORY.ACTIVE
  }

  // Off states - VM is completely stopped
  if (['off', 'stopped', 'shutdown'].includes(normalizedStatus)) {
    return STATUS_CATEGORY.OFF
  }

  // Suspended states - VM is paused but can be resumed quickly
  if (['suspended', 'paused'].includes(normalizedStatus)) {
    return STATUS_CATEGORY.SUSPENDED
  }

  // Error states - something went wrong
  if (normalizedStatus === 'error') {
    return STATUS_CATEGORY.ERROR
  }

  // Transitional states - VM is changing state, actions disabled
  if ([
    'building',
    'creating',
    'rebuilding',
    'starting',
    'provisioning',
    'updating_hardware',
    'powering_off_update',
    'inmigrate',
    'postmigrate',
    'prelaunch'
  ].includes(normalizedStatus)) {
    return STATUS_CATEGORY.TRANSITIONAL
  }

  // Unknown status - treat as off for safety
  console.warn(`Unknown VM status: ${status}, treating as 'off'`)
  return STATUS_CATEGORY.OFF
}

/**
 * Gets the indicator color classes for a status
 * @param {string} status - The VM status from the database
 * @returns {string} Tailwind CSS classes for the status indicator
 */
export const getStatusColor = (status) => {
  const category = getStatusCategory(status)

  switch (category) {
    case STATUS_CATEGORY.ACTIVE:
      return 'bg-success'

    case STATUS_CATEGORY.OFF:
      return 'bg-fg-subtle'

    case STATUS_CATEGORY.SUSPENDED:
      return 'bg-warning'

    case STATUS_CATEGORY.TRANSITIONAL:
      return 'bg-info animate-pulse'

    case STATUS_CATEGORY.ERROR:
      return 'bg-danger'

    default:
      return 'bg-fg-subtle'
  }
}

/**
 * Gets theme-aware status colors for badges/pills (with WCAG 4.5:1 compliance)
 * @param {string} status - The VM status from the database
 * @returns {string} Tailwind CSS classes for status badges
 */
export const getStatusBadgeColors = (status) => {
  const category = getStatusCategory(status)

  switch (category) {
    case STATUS_CATEGORY.ACTIVE:
      return 'bg-success/15 text-success border-success/30 ring-1 ring-success/40'

    case STATUS_CATEGORY.OFF:
      return 'bg-fg-subtle/15 text-fg-muted border-fg-subtle/30 ring-1 ring-fg-subtle/40'

    case STATUS_CATEGORY.SUSPENDED:
      return 'bg-warning/15 text-warning border-warning/30 ring-1 ring-warning/40'

    case STATUS_CATEGORY.TRANSITIONAL:
      return 'bg-info/15 text-info border-info/30 ring-1 ring-info/40'

    case STATUS_CATEGORY.ERROR:
      return 'bg-danger/15 text-danger border-danger/30 ring-1 ring-danger/40'

    default:
      return 'bg-fg-subtle/15 text-fg-muted border-fg-subtle/30 ring-1 ring-fg-subtle/40'
  }
}

/**
 * Gets a user-friendly label for a status
 * @param {string} status - The VM status from the database
 * @returns {string} Human-readable status label
 */
export const getStatusLabel = (status) => {
  if (!status) return 'Unknown'

  const labels = {
    // Active
    'running': 'Running',

    // Off
    'off': 'Off',
    'stopped': 'Stopped',
    'shutdown': 'Shut Down',

    // Suspended
    'suspended': 'Suspended',
    'paused': 'Paused',

    // Transitional
    'building': 'Building...',
    'creating': 'Building...',
    'rebuilding': 'Rebuilding...',
    'starting': 'Starting...',
    'provisioning': 'Building...',
    'updating_hardware': 'Updating...',
    'powering_off_update': 'Updating...',
    'inmigrate': 'Migrating...',
    'postmigrate': 'Migrating...',
    'prelaunch': 'Preparing...',

    // Error
    'error': 'Error'
  }

  return labels[status.toLowerCase()] || status
}

/**
 * Available actions for each status
 */
export const VM_ACTIONS = {
  START: 'start',
  CONNECT: 'connect',
  PAUSE: 'pause',
  RESUME: 'resume',
  STOP: 'stop',
  RESET: 'reset',
  DELETE: 'delete'
}

/**
 * Gets available actions for a given status
 * @param {string} status - The VM status from the database
 * @returns {string[]} Array of available action names
 */
export const getAvailableActions = (status) => {
  const category = getStatusCategory(status)

  switch (category) {
    case STATUS_CATEGORY.ACTIVE:
      // Running: can connect, pause, stop, reset
      return [VM_ACTIONS.CONNECT, VM_ACTIONS.PAUSE, VM_ACTIONS.STOP, VM_ACTIONS.RESET]

    case STATUS_CATEGORY.OFF:
      // Off: can start or delete
      return [VM_ACTIONS.START, VM_ACTIONS.DELETE]

    case STATUS_CATEGORY.SUSPENDED:
      // Suspended: can resume or stop
      return [VM_ACTIONS.RESUME, VM_ACTIONS.STOP]

    case STATUS_CATEGORY.TRANSITIONAL:
      // Transitional: no actions available (wait for transition to complete)
      return []

    case STATUS_CATEGORY.ERROR:
      // Error: can try to start again or delete
      return [VM_ACTIONS.START, VM_ACTIONS.DELETE]

    default:
      return [VM_ACTIONS.START, VM_ACTIONS.DELETE]
  }
}

/**
 * Checks if a specific action is available for a status
 * @param {string} status - The VM status from the database
 * @param {string} action - The action to check (from VM_ACTIONS)
 * @returns {boolean} True if the action is available
 */
export const isActionAvailable = (status, action) => {
  return getAvailableActions(status).includes(action)
}

/**
 * Checks if the VM is in a transitional state (actions should be disabled)
 * @param {string} status - The VM status from the database
 * @returns {boolean} True if the VM is transitioning
 */
export const isTransitioning = (status) => {
  return getStatusCategory(status) === STATUS_CATEGORY.TRANSITIONAL
}

/**
 * Checks if the VM is running and connectable
 * @param {string} status - The VM status from the database
 * @returns {boolean} True if the VM is running
 */
export const isRunning = (status) => {
  return getStatusCategory(status) === STATUS_CATEGORY.ACTIVE
}

/**
 * True while the VM is running but the OS install / first Infinibay Agent
 * handshake hasn't completed. UI shows "Installing…" in this state.
 * @param {string} status
 * @param {boolean} setupComplete
 */
export const isInstalling = (status, setupComplete) =>
  status === 'running' && !setupComplete

/**
 * True when the VM is fully usable: process running AND OS finished setup.
 * Use this to gate features like "Run script", "Connect", health checks, etc.
 * @param {string} status
 * @param {boolean} setupComplete
 */
export const isReadyToUse = (status, setupComplete) =>
  status === 'running' && !!setupComplete

/**
 * Combined display label: respects the orthogonal setupComplete flag so the
 * UI can differentiate "Installing…" from "Running" without flipping the
 * underlying Machine.status (which is owned by QEMU/QMP).
 * @param {string} status
 * @param {boolean} setupComplete
 */
export const getDisplayLabel = (status, setupComplete) => {
  if (isInstalling(status, setupComplete)) return 'Installing...'
  return getStatusLabel(status)
}

/**
 * Same as getStatusCategory but treats `running && !setupComplete` as
 * transitional, so the UI shows the "in-progress" tone/animation.
 * @param {string} status
 * @param {boolean} setupComplete
 */
export const getDisplayCategory = (status, setupComplete) => {
  if (isInstalling(status, setupComplete)) return STATUS_CATEGORY.TRANSITIONAL
  return getStatusCategory(status)
}

/**
 * Checks if the VM can be started
 * @param {string} status - The VM status from the database
 * @returns {boolean} True if the VM can be started
 */
export const canStart = (status) => {
  const category = getStatusCategory(status)
  return category === STATUS_CATEGORY.OFF || category === STATUS_CATEGORY.ERROR
}

/**
 * Checks if the VM can be stopped
 * @param {string} status - The VM status from the database
 * @returns {boolean} True if the VM can be stopped
 */
export const canStop = (status) => {
  const category = getStatusCategory(status)
  return category === STATUS_CATEGORY.ACTIVE || category === STATUS_CATEGORY.SUSPENDED
}
