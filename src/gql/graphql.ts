/* eslint-disable */
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null | undefined;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** A date-time string at UTC, such as 2007-12-03T10:15:30Z, compliant with the `date-time` format outlined in section 5.6 of the RFC 3339 profile of the ISO 8601 standard for representation of dates and times using the Gregorian calendar.This scalar is serialized to a string in ISO 8601 format and parsed from a string in ISO 8601 format. */
  DateTimeISO: { input: any; output: any; }
  /** The `JSON` scalar type represents JSON values as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSON: { input: any; output: any; }
  /** The `JSONObject` scalar type represents JSON objects as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSONObject: { input: any; output: any; }
  /** The javascript `Date` as integer. Type represents date and time as number of milliseconds from start of UNIX epoch. */
  Timestamp: { input: any; output: any; }
};

export type ActivityEvent = {
  __typename?: 'ActivityEvent';
  action: Scalars['String']['output'];
  id: Scalars['String']['output'];
  resource: Scalars['String']['output'];
  severity: Scalars['String']['output'];
  source: Scalars['String']['output'];
  summary: Scalars['String']['output'];
  timestamp: Scalars['String']['output'];
  title: Scalars['String']['output'];
};

export type AddDepartmentPortForwardInput = {
  hostPort?: Scalars['Int']['input'];
  label?: InputMaybe<Scalars['String']['input']>;
  machineId?: InputMaybe<Scalars['String']['input']>;
  protocol?: InputMaybe<Scalars['String']['input']>;
  targetIp?: Scalars['String']['input'];
  targetPort?: Scalars['Int']['input'];
};

export type AddDepartmentVpnPeerResultType = {
  __typename?: 'AddDepartmentVpnPeerResultType';
  clientConfig: Scalars['String']['output'];
  peer: DepartmentVpnPeerType;
};

export type AppSettings = {
  __typename?: 'AppSettings';
  accent2Color?: Maybe<Scalars['String']['output']>;
  accent3Color?: Maybe<Scalars['String']['output']>;
  accentColor?: Maybe<Scalars['String']['output']>;
  brandName?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  id: Scalars['ID']['output'];
  interfaceSize: Scalars['String']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  theme: Scalars['String']['output'];
  themePreset?: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['DateTimeISO']['output'];
  wallpaper: Scalars['String']['output'];
};

export type AppSettingsInput = {
  accent2Color?: InputMaybe<Scalars['String']['input']>;
  accent3Color?: InputMaybe<Scalars['String']['input']>;
  accentColor?: InputMaybe<Scalars['String']['input']>;
  brandName?: InputMaybe<Scalars['String']['input']>;
  interfaceSize?: InputMaybe<Scalars['String']['input']>;
  logoUrl?: InputMaybe<Scalars['String']['input']>;
  theme?: InputMaybe<Scalars['String']['input']>;
  themePreset?: InputMaybe<Scalars['String']['input']>;
  wallpaper?: InputMaybe<Scalars['String']['input']>;
};

export type ApplicationInfo = {
  __typename?: 'ApplicationInfo';
  installDate?: Maybe<Scalars['DateTimeISO']['output']>;
  installLocation?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  publisher?: Maybe<Scalars['String']['output']>;
  sizeInMB?: Maybe<Scalars['Float']['output']>;
  version?: Maybe<Scalars['String']['output']>;
};

export type ApplicationInventory = {
  __typename?: 'ApplicationInventory';
  applications: Array<ApplicationInfo>;
  error?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  totalCount: Scalars['Int']['output'];
  vmId: Scalars['ID']['output'];
};

export type ApplicationType = {
  __typename?: 'ApplicationType';
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  icon?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  installCommand: Scalars['JSONObject']['output'];
  name: Scalars['String']['output'];
  os: Array<Scalars['String']['output']>;
  parameters?: Maybe<Scalars['JSONObject']['output']>;
};

export type ApplicationUpdateInfo = {
  __typename?: 'ApplicationUpdateInfo';
  applicationName: Scalars['String']['output'];
  availableVersion: Scalars['String']['output'];
  canUpdate: Scalars['Boolean']['output'];
  currentVersion: Scalars['String']['output'];
  downloadUrl?: Maybe<Scalars['String']['output']>;
  installDate?: Maybe<Scalars['DateTimeISO']['output']>;
  installLocation?: Maybe<Scalars['String']['output']>;
  installType?: Maybe<Scalars['String']['output']>;
  isSecurityUpdate: Scalars['Boolean']['output'];
  lastUpdateCheck?: Maybe<Scalars['DateTimeISO']['output']>;
  registryKey?: Maybe<Scalars['String']['output']>;
  releaseDate?: Maybe<Scalars['DateTimeISO']['output']>;
  sizeInMB?: Maybe<Scalars['Float']['output']>;
  updateSizeBytes?: Maybe<Scalars['Float']['output']>;
  updateSource?: Maybe<Scalars['String']['output']>;
  updateType?: Maybe<Scalars['String']['output']>;
  vendor?: Maybe<Scalars['String']['output']>;
};

export type ApplicationUpdates = {
  __typename?: 'ApplicationUpdates';
  availableUpdates: Array<ApplicationUpdateInfo>;
  error?: Maybe<Scalars['String']['output']>;
  executionTimeMs?: Maybe<Scalars['Int']['output']>;
  microsoftStoreUpdatesCount?: Maybe<Scalars['Int']['output']>;
  success: Scalars['Boolean']['output'];
  summary?: Maybe<Scalars['String']['output']>;
  timestamp: Scalars['DateTimeISO']['output'];
  totalUpdatesCount: Scalars['Int']['output'];
  vmId: Scalars['ID']['output'];
  windowsUpdatesCount?: Maybe<Scalars['Int']['output']>;
};

export type AssignUserRoleInput = {
  roleId?: Scalars['ID']['input'];
  userId?: Scalars['ID']['input'];
};

export type BackgroundHealthServiceStatus = {
  __typename?: 'BackgroundHealthServiceStatus';
  activeQueues: Scalars['Int']['output'];
  cronActive: Scalars['Boolean']['output'];
  isRunning: Scalars['Boolean']['output'];
  lastRun: Scalars['DateTimeISO']['output'];
  nextRun?: Maybe<Scalars['DateTimeISO']['output']>;
  pendingChecks: Scalars['Int']['output'];
  totalVMsMonitored: Scalars['Int']['output'];
};

export type Backup = {
  __typename?: 'Backup';
  backupId: Scalars['String']['output'];
  completedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  compression: BackupCompression;
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  disks?: Maybe<Array<BackupDiskInfo>>;
  durationMs?: Maybe<Scalars['Float']['output']>;
  errorMessage?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  parentBackupId?: Maybe<Scalars['String']['output']>;
  progressPercent?: Maybe<Scalars['Float']['output']>;
  status: BackupStatus;
  tags?: Maybe<Array<Scalars['String']['output']>>;
  totalOriginalSize: Scalars['Float']['output'];
  totalSize: Scalars['Float']['output'];
  type: BackupType;
  vmId: Scalars['String']['output'];
};

export enum BackupCompression {
  Gzip = 'GZIP',
  None = 'NONE',
  Qcow2 = 'QCOW2'
}

export type BackupDiskInfo = {
  __typename?: 'BackupDiskInfo';
  backingFile?: Maybe<Scalars['String']['output']>;
  backupPath: Scalars['String']['output'];
  backupSize: Scalars['Float']['output'];
  format: Scalars['String']['output'];
  originalSize: Scalars['Float']['output'];
  sourcePath: Scalars['String']['output'];
};

export type BackupListResult = {
  __typename?: 'BackupListResult';
  backups: Array<Backup>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type BackupRestoreResult = {
  __typename?: 'BackupRestoreResult';
  backupId?: Maybe<Scalars['String']['output']>;
  durationMs?: Maybe<Scalars['Float']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  restoredDiskPaths?: Maybe<Array<Scalars['String']['output']>>;
  success: Scalars['Boolean']['output'];
  vmId?: Maybe<Scalars['String']['output']>;
};

export type BackupResult = {
  __typename?: 'BackupResult';
  backupId?: Maybe<Scalars['String']['output']>;
  disks?: Maybe<Array<BackupDiskInfo>>;
  durationMs?: Maybe<Scalars['Float']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  totalSize?: Maybe<Scalars['Float']['output']>;
  type?: Maybe<BackupType>;
  vmId?: Maybe<Scalars['String']['output']>;
};

export type BackupSchedule = {
  __typename?: 'BackupSchedule';
  compression: BackupCompression;
  createdAt: Scalars['DateTimeISO']['output'];
  cronExpression: Scalars['String']['output'];
  destinationDir: Scalars['String']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  label?: Maybe<Scalars['String']['output']>;
  lastBackupId?: Maybe<Scalars['String']['output']>;
  lastRunAt?: Maybe<Scalars['DateTimeISO']['output']>;
  nextRunAt?: Maybe<Scalars['DateTimeISO']['output']>;
  retentionCount: Scalars['Float']['output'];
  scheduleId: Scalars['String']['output'];
  type: BackupType;
  updatedAt: Scalars['DateTimeISO']['output'];
  vmId: Scalars['String']['output'];
};

export enum BackupStatus {
  Cancelled = 'CANCELLED',
  Completed = 'COMPLETED',
  Failed = 'FAILED',
  InProgress = 'IN_PROGRESS',
  Pending = 'PENDING'
}

export enum BackupType {
  Full = 'FULL',
  Incremental = 'INCREMENTAL',
  Snapshot = 'SNAPSHOT'
}

export type BlueprintDensityInput = {
  cores?: Scalars['Int']['input'];
  goldenImageId?: InputMaybe<Scalars['ID']['input']>;
  gpuEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  gpuMode?: InputMaybe<Scalars['String']['input']>;
  gpuVramMinMb?: InputMaybe<Scalars['Int']['input']>;
  ram?: Scalars['Int']['input'];
  storage?: Scalars['Int']['input'];
};

export type BlueprintGoldenImageSummary = {
  __typename?: 'BlueprintGoldenImageSummary';
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  sealedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  sizeBytes: Scalars['Float']['output'];
  status: Scalars['String']['output'];
  version: Scalars['Int']['output'];
};

export type BrNetfilterDiagnosticsType = {
  __typename?: 'BrNetfilterDiagnosticsType';
  callArptables: Scalars['Int']['output'];
  callIp6tables: Scalars['Int']['output'];
  callIptables: Scalars['Int']['output'];
  moduleLoaded: Scalars['Boolean']['output'];
  persistenceFileExists: Scalars['Boolean']['output'];
};

export type BridgeDiagnosticsType = {
  __typename?: 'BridgeDiagnosticsType';
  attachedInterfaces: Array<Scalars['String']['output']>;
  exists: Scalars['Boolean']['output'];
  ipAddresses: Array<Scalars['String']['output']>;
  isUp: Scalars['Boolean']['output'];
  mtu?: Maybe<Scalars['Int']['output']>;
  state?: Maybe<Scalars['String']['output']>;
};

export type BridgeNameInput = {
  bridgeName?: Scalars['String']['input'];
  networkName?: Scalars['String']['input'];
};

export type CaptureGoldenImageFromMachineInput = {
  destroySource?: InputMaybe<Scalars['Boolean']['input']>;
  hardeningOptions?: InputMaybe<Scalars['JSONObject']['input']>;
  machineId: Scalars['String']['input'];
  name: Scalars['String']['input'];
  notes?: InputMaybe<Scalars['String']['input']>;
  parentImageId?: InputMaybe<Scalars['String']['input']>;
  sanitizeUserData?: InputMaybe<Scalars['Boolean']['input']>;
};

export type CleanupResultType = {
  __typename?: 'CleanupResultType';
  filterNames: Array<Scalars['String']['output']>;
  filtersRemoved: Scalars['Int']['output'];
  success: Scalars['Boolean']['output'];
};

export type CommandExecutionResponseType = {
  __typename?: 'CommandExecutionResponseType';
  message: Scalars['String']['output'];
  response?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

/** Generic command execution result */
export type CommandResult = {
  __typename?: 'CommandResult';
  /** Error message if command failed */
  error?: Maybe<Scalars['String']['output']>;
  /** Command output */
  output?: Maybe<Scalars['String']['output']>;
  /** Standard error */
  stderr?: Maybe<Scalars['String']['output']>;
  /** Standard output */
  stdout?: Maybe<Scalars['String']['output']>;
  /** Whether the command was successful */
  success: Scalars['Boolean']['output'];
};

/** Type of rule conflict */
export enum ConflictType {
  Contradictory = 'CONTRADICTORY',
  Duplicate = 'DUPLICATE',
  PortOverlap = 'PORT_OVERLAP',
  PriorityConflict = 'PRIORITY_CONFLICT'
}

export type CreateApplicationInputType = {
  description?: InputMaybe<Scalars['String']['input']>;
  installCommand: Scalars['JSONObject']['input'];
  name?: Scalars['String']['input'];
  os?: Array<Scalars['String']['input']>;
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
};

export type CreateBackupInput = {
  compression?: InputMaybe<BackupCompression>;
  description?: InputMaybe<Scalars['String']['input']>;
  destinationDir?: InputMaybe<Scalars['String']['input']>;
  diskPaths: Array<Scalars['String']['input']>;
  parentBackupId?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  type: BackupType;
  vmId: Scalars['String']['input'];
};

export type CreateDepartmentFirewallInput = {
  firewallCustomRules?: InputMaybe<Scalars['JSON']['input']>;
  firewallDefaultConfig?: InputMaybe<Scalars['String']['input']>;
  firewallPolicy?: FirewallPolicy;
};

export type CreateFirewallRuleInput = {
  action: RuleAction;
  connectionState?: InputMaybe<Scalars['JSONObject']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  direction: RuleDirection;
  dstIpAddr?: InputMaybe<Scalars['String']['input']>;
  dstIpMask?: InputMaybe<Scalars['String']['input']>;
  dstPortEnd?: InputMaybe<Scalars['Int']['input']>;
  dstPortStart?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  overridesDept?: InputMaybe<Scalars['Boolean']['input']>;
  priority: Scalars['Int']['input'];
  protocol?: InputMaybe<Scalars['String']['input']>;
  srcIpAddr?: InputMaybe<Scalars['String']['input']>;
  srcIpMask?: InputMaybe<Scalars['String']['input']>;
  srcPortEnd?: InputMaybe<Scalars['Int']['input']>;
  srcPortStart?: InputMaybe<Scalars['Int']['input']>;
};

export type CreateGoldenImageFromTemplateInput = {
  autoDeprecatePrevious?: InputMaybe<Scalars['Boolean']['input']>;
  /** Hardening script toggles — shape is { scriptFileName: boolean }. */
  hardeningOptions?: InputMaybe<Scalars['JSONObject']['input']>;
  name: Scalars['String']['input'];
  notes?: InputMaybe<Scalars['String']['input']>;
  /** If set, record this build as a new version of the given family. */
  parentImageId?: InputMaybe<Scalars['String']['input']>;
  templateId: Scalars['String']['input'];
};

export type CreateIdentityProviderInput = {
  attributes?: InputMaybe<Scalars['JSONObject']['input']>;
  baseDn?: Scalars['String']['input'];
  bindDn?: InputMaybe<Scalars['String']['input']>;
  bindPassword?: InputMaybe<Scalars['String']['input']>;
  domain?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  groupFilter?: InputMaybe<Scalars['String']['input']>;
  host?: Scalars['String']['input'];
  name?: Scalars['String']['input'];
  port?: InputMaybe<Scalars['Float']['input']>;
  providerType?: IdentityProviderKind;
  tlsCa?: InputMaybe<Scalars['String']['input']>;
  tlsInsecureSkipVerify?: InputMaybe<Scalars['Boolean']['input']>;
  useTls?: InputMaybe<Scalars['Boolean']['input']>;
  userFilter?: InputMaybe<Scalars['String']['input']>;
};

export type CreateMachineInputType = {
  applications?: Array<MachineApplicationInputType>;
  customCores?: InputMaybe<Scalars['Int']['input']>;
  customRam?: InputMaybe<Scalars['Int']['input']>;
  customStorage?: InputMaybe<Scalars['Int']['input']>;
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  firstBootScripts?: Array<FirstBootScriptInputType>;
  /** GPU attachment mode: 'none' | 'vfio' | 'shared' */
  gpuMode?: InputMaybe<Scalars['String']['input']>;
  /** Preferred DRM render node for shared GPU mode (e.g. '/dev/dri/renderD128') */
  gpuRenderNode?: InputMaybe<Scalars['String']['input']>;
  /** Maximum burst VRAM in MB for shared GPU mode (default: 8192) */
  gpuVramMaxMb?: InputMaybe<Scalars['Int']['input']>;
  /** Minimum guaranteed VRAM in MB for shared GPU mode (default: 2048) */
  gpuVramMinMb?: InputMaybe<Scalars['Int']['input']>;
  keyboard?: InputMaybe<Scalars['String']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  name?: Scalars['String']['input'];
  os?: MachineOs;
  password?: Scalars['String']['input'];
  pciBus?: InputMaybe<Scalars['String']['input']>;
  productKey?: InputMaybe<Scalars['String']['input']>;
  templateId?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
  username?: Scalars['String']['input'];
};

export type CreateMaintenanceTaskInput = {
  cronSchedule?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  isEnabled?: Scalars['Boolean']['input'];
  isRecurring?: Scalars['Boolean']['input'];
  machineId: Scalars['ID']['input'];
  name: Scalars['String']['input'];
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
  runAt?: InputMaybe<Scalars['DateTimeISO']['input']>;
  taskType: MaintenanceTaskType;
};

export type CreateNetworkInput = {
  bridgeName?: Scalars['String']['input'];
  description?: Scalars['String']['input'];
  enableIntraNetworkCommunication?: InputMaybe<Scalars['Boolean']['input']>;
  enabledServices?: InputMaybe<Array<Scalars['String']['input']>>;
  ipConfig?: InputMaybe<NetworkIpConfigInput>;
  name?: Scalars['String']['input'];
};

export type CreatePoolInput = {
  departmentId: Scalars['ID']['input'];
  goldenImageId?: InputMaybe<Scalars['ID']['input']>;
  idleTimeoutMinutes?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  resetOnLogoff?: InputMaybe<Scalars['Boolean']['input']>;
  sizeMax?: InputMaybe<Scalars['Int']['input']>;
  sizeMin?: InputMaybe<Scalars['Int']['input']>;
  templateId: Scalars['ID']['input'];
  type?: InputMaybe<PoolType>;
};

export type CreateRoleInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: Scalars['String']['input'];
  permissions?: InputMaybe<Array<GrantInput>>;
};

export type CreateScheduleInput = {
  compression?: InputMaybe<BackupCompression>;
  cronExpression: Scalars['String']['input'];
  destinationDir?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  retentionCount?: InputMaybe<Scalars['Float']['input']>;
  type: BackupType;
  vmId: Scalars['String']['input'];
};

export type CreateScriptInput = {
  category?: InputMaybe<Scalars['String']['input']>;
  content: Scalars['String']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  format: ScriptFormat;
  name: Scalars['String']['input'];
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateSnapshotInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  machineId: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type CreateUserInputType = {
  /** User avatar image path */
  avatar?: InputMaybe<Scalars['String']['input']>;
  email?: Scalars['String']['input'];
  firstName?: Scalars['String']['input'];
  lastName?: Scalars['String']['input'];
  password?: Scalars['String']['input'];
  passwordConfirmation?: Scalars['String']['input'];
  role?: UserRole;
};

export type DefenderScanResult = {
  __typename?: 'DefenderScanResult';
  error?: Maybe<Scalars['String']['output']>;
  filesScanned: Scalars['Int']['output'];
  scanDuration: Scalars['Float']['output'];
  scanType: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
  threatsFound: Scalars['Int']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type DeleteBackupInput = {
  backupId: Scalars['String']['input'];
  vmId: Scalars['String']['input'];
};

export type DeleteNetworkInput = {
  name: Scalars['String']['input'];
};

export type DeleteSnapshotInput = {
  machineId: Scalars['String']['input'];
  snapshotName: Scalars['String']['input'];
};

export type DepartmentActionResultType = {
  __typename?: 'DepartmentActionResultType';
  affectedCount: Scalars['Int']['output'];
  failedCount: Scalars['Int']['output'];
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type DepartmentActivityItemType = {
  __typename?: 'DepartmentActivityItemType';
  detail: Scalars['String']['output'];
  id: Scalars['String']['output'];
  severity: Scalars['String']['output'];
  timestamp: Scalars['Timestamp']['output'];
  title: Scalars['String']['output'];
};

export type DepartmentDhcpLeaseType = {
  __typename?: 'DepartmentDhcpLeaseType';
  expiresAt?: Maybe<Scalars['Timestamp']['output']>;
  hostname?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  ipAddress: Scalars['String']['output'];
  isPinned: Scalars['Boolean']['output'];
  macAddress: Scalars['String']['output'];
  machineId?: Maybe<Scalars['String']['output']>;
  machineName?: Maybe<Scalars['String']['output']>;
  machineStatus?: Maybe<Scalars['String']['output']>;
  reservationId?: Maybe<Scalars['String']['output']>;
};

export type DepartmentMemberType = {
  __typename?: 'DepartmentMemberType';
  departmentId: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  role: DepartmentRole;
  userEmail: Scalars['String']['output'];
  userGlobalRole: UserRole;
  userId: Scalars['String']['output'];
  userName: Scalars['String']['output'];
};

export type DepartmentNetworkConfigType = {
  __typename?: 'DepartmentNetworkConfigType';
  airGappedEnabled: Scalars['Boolean']['output'];
  bridgeName?: Maybe<Scalars['String']['output']>;
  departmentId: Scalars['ID']['output'];
  dhcpLeases: Array<DepartmentDhcpLeaseType>;
  gatewayIP?: Maybe<Scalars['String']['output']>;
  ipSubnet?: Maybe<Scalars['String']['output']>;
  portForwards: Array<DepartmentPortForwardType>;
  privateDnsDomain: Scalars['String']['output'];
  privateDnsEnabled: Scalars['Boolean']['output'];
  vmIsolationEnabled: Scalars['Boolean']['output'];
  vpnEnabled: Scalars['Boolean']['output'];
  vpnEndpoint?: Maybe<Scalars['String']['output']>;
  vpnInterface: Scalars['String']['output'];
  vpnPeers: Array<DepartmentVpnPeerType>;
  vpnPort?: Maybe<Scalars['Int']['output']>;
  vpnPublicKey?: Maybe<Scalars['String']['output']>;
  vpnSubnet?: Maybe<Scalars['String']['output']>;
};

export type DepartmentNetworkDiagnosticsType = {
  __typename?: 'DepartmentNetworkDiagnosticsType';
  brNetfilter: BrNetfilterDiagnosticsType;
  bridge: BridgeDiagnosticsType;
  departmentId: Scalars['String']['output'];
  departmentName: Scalars['String']['output'];
  dnsmasq: DnsmasqDiagnosticsType;
  manualCommands: Array<Scalars['String']['output']>;
  nat: NatDiagnosticsType;
  recommendations: Array<Scalars['String']['output']>;
  timestamp: Scalars['Timestamp']['output'];
};

export type DepartmentOverviewType = {
  __typename?: 'DepartmentOverviewType';
  allocatedRamGB: Scalars['Int']['output'];
  allocatedStorageGB: Scalars['Int']['output'];
  allocatedVcpus: Scalars['Int']['output'];
  autoSleepEnabled: Scalars['Boolean']['output'];
  autoSleepIdleMinutes: Scalars['Int']['output'];
  backupStorageGB: Scalars['Float']['output'];
  departmentId: Scalars['ID']['output'];
  gpuDesktops: Scalars['Int']['output'];
  idleDesktopsCount: Scalars['Int']['output'];
  idleMachineIds: Array<Scalars['String']['output']>;
  maxDesktops?: Maybe<Scalars['Int']['output']>;
  maxRamGB?: Maybe<Scalars['Int']['output']>;
  maxStorageGB?: Maybe<Scalars['Int']['output']>;
  maxVcpus?: Maybe<Scalars['Int']['output']>;
  maxVramGB?: Maybe<Scalars['Int']['output']>;
  membersCount: Scalars['Int']['output'];
  poolsCount: Scalars['Int']['output'];
  privateDnsDomain: Scalars['String']['output'];
  privateDnsEnabled: Scalars['Boolean']['output'];
  protectedDesktops: Scalars['Int']['output'];
  recentActivity: Array<DepartmentActivityItemType>;
  reclaimableRamGB: Scalars['Int']['output'];
  reclaimableVramGB: Scalars['Float']['output'];
  reservedVramMaxGB: Scalars['Float']['output'];
  reservedVramMinGB: Scalars['Float']['output'];
  runningDesktops: Scalars['Int']['output'];
  runningRamGB: Scalars['Int']['output'];
  runningVcpus: Scalars['Int']['output'];
  runningVramGB: Scalars['Float']['output'];
  sharedStorageEnabled: Scalars['Boolean']['output'];
  totalDesktops: Scalars['Int']['output'];
  vpnEnabled: Scalars['Boolean']['output'];
  vpnPeersCount: Scalars['Int']['output'];
};

export type DepartmentPortForwardType = {
  __typename?: 'DepartmentPortForwardType';
  createdAt: Scalars['Timestamp']['output'];
  enabled: Scalars['Boolean']['output'];
  hostPort: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  label?: Maybe<Scalars['String']['output']>;
  machineId?: Maybe<Scalars['String']['output']>;
  machineName?: Maybe<Scalars['String']['output']>;
  protocol: Scalars['String']['output'];
  targetIp: Scalars['String']['output'];
  targetPort: Scalars['Int']['output'];
};

/** Role a user holds within a single department */
export enum DepartmentRole {
  Manager = 'MANAGER',
  Member = 'MEMBER'
}

export type DepartmentSharedStorageType = {
  __typename?: 'DepartmentSharedStorageType';
  departmentId: Scalars['ID']['output'];
  enabled: Scalars['Boolean']['output'];
  entries: Array<SharedStorageEntryType>;
  fileCount: Scalars['Int']['output'];
  hostPath: Scalars['String']['output'];
  mountTag: Scalars['String']['output'];
  quotaGB: Scalars['Int']['output'];
  usedBytes: Scalars['Float']['output'];
};

export type DepartmentType = {
  __typename?: 'DepartmentType';
  airGappedEnabled: Scalars['Boolean']['output'];
  autoSleepEnabled: Scalars['Boolean']['output'];
  autoSleepIdleMinutes: Scalars['Int']['output'];
  bridgeName?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  dnsServers?: Maybe<Array<Scalars['String']['output']>>;
  firewallCustomRules?: Maybe<Scalars['JSON']['output']>;
  firewallDefaultConfig?: Maybe<Scalars['String']['output']>;
  firewallPolicy: FirewallPolicy;
  gatewayIP?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  internetSpeed?: Maybe<Scalars['Int']['output']>;
  ipSubnet?: Maybe<Scalars['String']['output']>;
  maxDesktops?: Maybe<Scalars['Int']['output']>;
  maxRamGB?: Maybe<Scalars['Int']['output']>;
  maxStorageGB?: Maybe<Scalars['Int']['output']>;
  maxVcpus?: Maybe<Scalars['Int']['output']>;
  maxVramGB?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  ntpServers?: Maybe<Array<Scalars['String']['output']>>;
  privateDnsDomain?: Maybe<Scalars['String']['output']>;
  privateDnsEnabled: Scalars['Boolean']['output'];
  sharedStorageEnabled: Scalars['Boolean']['output'];
  sharedStorageQuotaGB: Scalars['Int']['output'];
  totalMachines?: Maybe<Scalars['Float']['output']>;
  vmIsolationEnabled: Scalars['Boolean']['output'];
  vpnEnabled: Scalars['Boolean']['output'];
};

export type DepartmentVpnPeerType = {
  __typename?: 'DepartmentVpnPeerType';
  allowedIp: Scalars['String']['output'];
  createdAt: Scalars['Timestamp']['output'];
  id: Scalars['ID']['output'];
  lastHandshakeAt?: Maybe<Scalars['Timestamp']['output']>;
  name: Scalars['String']['output'];
  publicKey: Scalars['String']['output'];
};

export type DhcpPacketSummaryType = {
  __typename?: 'DhcpPacketSummaryType';
  ackPackets: Scalars['Int']['output'];
  discoverPackets: Scalars['Int']['output'];
  offerPackets: Scalars['Int']['output'];
  requestPackets: Scalars['Int']['output'];
  totalPackets: Scalars['Int']['output'];
};

export type DhcpTrafficCaptureType = {
  __typename?: 'DhcpTrafficCaptureType';
  bridgeName: Scalars['String']['output'];
  duration: Scalars['Int']['output'];
  packets: Array<Scalars['String']['output']>;
  summary: DhcpPacketSummaryType;
};

export type DiskCleanupResult = {
  __typename?: 'DiskCleanupResult';
  drive: Scalars['String']['output'];
  error?: Maybe<Scalars['String']['output']>;
  filesDeleted: Scalars['Int']['output'];
  spaceClearedMB: Scalars['Float']['output'];
  success: Scalars['Boolean']['output'];
  targetsProcessed: Array<Scalars['String']['output']>;
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type DiskDriveInfo = {
  __typename?: 'DiskDriveInfo';
  drive: Scalars['String']['output'];
  freeGB: Scalars['Float']['output'];
  label: Scalars['String']['output'];
  status: HealthCheckSeverity;
  totalGB: Scalars['Float']['output'];
  usedGB: Scalars['Float']['output'];
  usedPercent: Scalars['Float']['output'];
};

export type DiskSpaceInfo = {
  __typename?: 'DiskSpaceInfo';
  criticalThreshold?: Maybe<Scalars['Float']['output']>;
  drives: Array<DiskDriveInfo>;
  error?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
  warningThreshold?: Maybe<Scalars['Float']['output']>;
};

export type DiskType = {
  __typename?: 'DiskType';
  createdAt: Scalars['DateTimeISO']['output'];
  id: Scalars['ID']['output'];
  nodeId: Scalars['String']['output'];
  path: Scalars['String']['output'];
  status: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
};

/** Result of dismissing recommendation(s) */
export type DismissRecommendationResult = {
  __typename?: 'DismissRecommendationResult';
  /** Number of recommendations dismissed */
  dismissedCount?: Maybe<Scalars['Float']['output']>;
  /** Error message if operation failed */
  error?: Maybe<Scalars['String']['output']>;
  /** Whether the operation succeeded */
  success: Scalars['Boolean']['output'];
};

export type DnsmasqDiagnosticsType = {
  __typename?: 'DnsmasqDiagnosticsType';
  configExists: Scalars['Boolean']['output'];
  configPath: Scalars['String']['output'];
  isRunning: Scalars['Boolean']['output'];
  leaseFileExists: Scalars['Boolean']['output'];
  leasePath: Scalars['String']['output'];
  listeningPort: Scalars['Boolean']['output'];
  logExists: Scalars['Boolean']['output'];
  logPath: Scalars['String']['output'];
  pid?: Maybe<Scalars['Int']['output']>;
  pidMatches: Scalars['Boolean']['output'];
  recentLogLines?: Maybe<Array<Scalars['String']['output']>>;
};

export type DomainJoinResultType = {
  __typename?: 'DomainJoinResultType';
  domain?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type DyummyType = {
  __typename?: 'DyummyType';
  value: Scalars['String']['output'];
};

export type EffectivePermissionsType = {
  __typename?: 'EffectivePermissionsType';
  allowedResources: Array<Scalars['String']['output']>;
  grants: Array<PermissionGrantType>;
};

export type EffectiveRuleSetType = {
  __typename?: 'EffectiveRuleSetType';
  conflicts: Array<RuleConflictType>;
  departmentRules: Array<FirewallRuleType>;
  effectiveRules: Array<FirewallRuleType>;
  vmId: Scalars['ID']['output'];
  vmRules: Array<FirewallRuleType>;
};

export type ExecuteMaintenanceInput = {
  machineId: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
  taskType: MaintenanceTaskType;
};

export type ExecuteScriptInput = {
  inputValues: Scalars['JSON']['input'];
  machineId: Scalars['ID']['input'];
  runAs?: InputMaybe<Scalars['String']['input']>;
  scriptId: Scalars['ID']['input'];
};

/** Script execution status */
export enum ExecutionStatus {
  Cancelled = 'CANCELLED',
  Failed = 'FAILED',
  Pending = 'PENDING',
  Running = 'RUNNING',
  Success = 'SUCCESS',
  Timeout = 'TIMEOUT'
}

/** Script execution trigger type */
export enum ExecutionType {
  FirstBoot = 'FIRST_BOOT',
  OnDemand = 'ON_DEMAND',
  Scheduled = 'SCHEDULED'
}

export type FeatureFlagType = {
  __typename?: 'FeatureFlagType';
  description: Scalars['String']['output'];
  enabled: Scalars['Boolean']['output'];
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
};

/** Política de firewall del departamento: ALLOW_ALL (Permitir Todo) o BLOCK_ALL (Bloquear Todo) */
export enum FirewallPolicy {
  AllowAll = 'ALLOW_ALL',
  BlockAll = 'BLOCK_ALL'
}

export type FirewallRuleSetType = {
  __typename?: 'FirewallRuleSetType';
  createdAt: Scalars['DateTimeISO']['output'];
  entityId: Scalars['String']['output'];
  entityType: RuleSetType;
  id: Scalars['ID']['output'];
  internalName: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  lastSyncedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  /** @deprecated Este campo es legacy de la arquitectura libvirt y ya no se utiliza con nftables */
  libvirtUuid?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  priority: Scalars['Int']['output'];
  rules: Array<FirewallRuleType>;
  updatedAt: Scalars['DateTimeISO']['output'];
  /** @deprecated Este campo es legacy de la arquitectura libvirt y ya no se utiliza con nftables */
  xmlContent?: Maybe<Scalars['String']['output']>;
};

export type FirewallRuleType = {
  __typename?: 'FirewallRuleType';
  action: RuleAction;
  connectionState?: Maybe<Scalars['JSONObject']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  direction: RuleDirection;
  dstIpAddr?: Maybe<Scalars['String']['output']>;
  dstIpMask?: Maybe<Scalars['String']['output']>;
  dstPortEnd?: Maybe<Scalars['Int']['output']>;
  dstPortStart?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  overridesDept: Scalars['Boolean']['output'];
  priority: Scalars['Int']['output'];
  protocol: Scalars['String']['output'];
  ruleSetId: Scalars['String']['output'];
  srcIpAddr?: Maybe<Scalars['String']['output']>;
  srcIpMask?: Maybe<Scalars['String']['output']>;
  srcPortEnd?: Maybe<Scalars['Int']['output']>;
  srcPortStart?: Maybe<Scalars['Int']['output']>;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type FirstBootScriptInputType = {
  inputValues: Scalars['JSONObject']['input'];
  scriptId?: Scalars['String']['input'];
};

/** Fleet-wide summary of pending VM recommendations and reclaimable resources */
export type FleetRecommendationsSummary = {
  __typename?: 'FleetRecommendationsSummary';
  affectedVmCount: Scalars['Int']['output'];
  criticalCount: Scalars['Int']['output'];
  highCount: Scalars['Int']['output'];
  idleVmsCount: Scalars['Int']['output'];
  lowCount: Scalars['Int']['output'];
  mediumCount: Scalars['Int']['output'];
  reclaimableCores: Scalars['Int']['output'];
  reclaimableDiskGB: Scalars['Float']['output'];
  reclaimableRamGB: Scalars['Float']['output'];
  totalPending: Scalars['Int']['output'];
  unusedAppsCount: Scalars['Int']['output'];
};

export type FlushResultType = {
  __typename?: 'FlushResultType';
  /** Nombre del chain de nftables donde se aplicaron las reglas */
  chainName: Scalars['String']['output'];
  /** @deprecated Use chainName instead. This field is from the legacy libvirt architecture. */
  libvirtFilterName: Scalars['String']['output'];
  rulesApplied: Scalars['Int']['output'];
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type Gpu = {
  __typename?: 'GPU';
  activeVmCount?: Maybe<Scalars['Int']['output']>;
  maxSharedVms?: Maybe<Scalars['Int']['output']>;
  memory: Scalars['Float']['output'];
  model: Scalars['String']['output'];
  passthroughBlockedReason?: Maybe<Scalars['String']['output']>;
  passthroughReady: Scalars['Boolean']['output'];
  pciBus: Scalars['String']['output'];
  renderNode?: Maybe<Scalars['String']['output']>;
  sharedReady?: Maybe<Scalars['Boolean']['output']>;
  utilizationPercent?: Maybe<Scalars['Float']['output']>;
  vendor: Scalars['String']['output'];
  vramAllocatedCurrentMb?: Maybe<Scalars['Float']['output']>;
  vramBurstFreeMb?: Maybe<Scalars['Float']['output']>;
  vramReservedMinMb?: Maybe<Scalars['Float']['output']>;
  vramTotalMb?: Maybe<Scalars['Float']['output']>;
  vramUsableMb?: Maybe<Scalars['Float']['output']>;
  vramUsedMb?: Maybe<Scalars['Float']['output']>;
};

export type GenericHealthCheckResponse = {
  __typename?: 'GenericHealthCheckResponse';
  checkName: Scalars['String']['output'];
  details?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  severity: HealthCheckSeverity;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

/** Recommendation with machine info for global views like notification dropdowns */
export type GlobalRecommendationType = {
  __typename?: 'GlobalRecommendationType';
  /** Suggested action to address the recommendation */
  actionText: Scalars['String']['output'];
  /** Timestamp when this recommendation was generated */
  createdAt: Scalars['DateTimeISO']['output'];
  /** Additional structured data */
  data?: Maybe<Scalars['JSONObject']['output']>;
  /** Unique identifier for the recommendation */
  id: Scalars['ID']['output'];
  /** ID of the VM this recommendation applies to */
  machineId: Scalars['ID']['output'];
  /** Name of the VM for display purposes */
  machineName: Scalars['String']['output'];
  /** Severity level: CRITICAL, HIGH, MEDIUM, LOW */
  severity: Scalars['String']['output'];
  /** Human-readable description of the issue */
  text: Scalars['String']['output'];
  /** Category of recommendation */
  type: RecommendationType;
};

export type GoldenImage = {
  __typename?: 'GoldenImage';
  baseDiskPath: Scalars['String']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  createdById?: Maybe<Scalars['String']['output']>;
  deprecatedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  hardeningApplied?: Maybe<Scalars['JSONObject']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  osType: GoldenImageOsType;
  osVersion?: Maybe<Scalars['String']['output']>;
  parentImageId?: Maybe<Scalars['String']['output']>;
  sealedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  sizeBytes: Scalars['String']['output'];
  sourceMachineId?: Maybe<Scalars['String']['output']>;
  sourceTemplateId?: Maybe<Scalars['String']['output']>;
  sourceType: GoldenImageSourceType;
  status: GoldenImageStatus;
  updatedAt: Scalars['DateTimeISO']['output'];
  version: Scalars['Int']['output'];
};

export enum GoldenImageOsType {
  Fedora = 'FEDORA',
  Ubuntu = 'UBUNTU',
  Windows_10 = 'WINDOWS_10',
  Windows_11 = 'WINDOWS_11'
}

export type GoldenImageResult = {
  __typename?: 'GoldenImageResult';
  error?: Maybe<Scalars['String']['output']>;
  image?: Maybe<GoldenImage>;
  success: Scalars['Boolean']['output'];
};

export enum GoldenImageSourceType {
  Automated = 'AUTOMATED',
  ManualCapture = 'MANUAL_CAPTURE'
}

export enum GoldenImageStatus {
  Building = 'BUILDING',
  Deprecated = 'DEPRECATED',
  Draft = 'DRAFT',
  Failed = 'FAILED',
  Published = 'PUBLISHED'
}

export type GpuPoolTelemetry = {
  __typename?: 'GpuPoolTelemetry';
  driDir: Scalars['String']['output'];
  enabled: Scalars['Boolean']['output'];
  gpus: Array<Gpu>;
  maxVmsPerGpu: Scalars['Int']['output'];
  sharedReadyGpus: Scalars['Int']['output'];
  totalActiveVms: Scalars['Int']['output'];
  totalBurstFreeVramMb: Scalars['Float']['output'];
  totalCapacityVms: Scalars['Int']['output'];
  totalGpus: Scalars['Int']['output'];
  totalReservedMinVramMb: Scalars['Float']['output'];
  totalUsableVramMb: Scalars['Float']['output'];
  totalVramMb: Scalars['Float']['output'];
  usedVramMb: Scalars['Float']['output'];
};

/** Allow or deny effect for a per-user permission override */
export enum GrantEffect {
  Allow = 'ALLOW',
  Deny = 'DENY'
}

export type GrantInput = {
  permission?: Scalars['String']['input'];
  scope?: InputMaybe<PermissionScope>;
};

export type GraphicConfigurationType = {
  __typename?: 'GraphicConfigurationType';
  link: Scalars['String']['output'];
  password: Scalars['String']['output'];
  protocol: Scalars['String']['output'];
};

/** Available health check types that can be executed individually */
export enum HealthCheckName {
  ApplicationHealth = 'APPLICATION_HEALTH',
  BootTime = 'BOOT_TIME',
  CpuUsage = 'CPU_USAGE',
  CriticalServices = 'CRITICAL_SERVICES',
  DiskFragmentation = 'DISK_FRAGMENTATION',
  DiskHealth = 'DISK_HEALTH',
  DiskSpace = 'DISK_SPACE',
  EventLogErrors = 'EVENT_LOG_ERRORS',
  FirewallStatus = 'FIREWALL_STATUS',
  MemoryUsage = 'MEMORY_USAGE',
  NetworkConnectivity = 'NETWORK_CONNECTIVITY',
  PerformanceCounters = 'PERFORMANCE_COUNTERS',
  RegistryHealth = 'REGISTRY_HEALTH',
  ResourceOptimization = 'RESOURCE_OPTIMIZATION',
  SecurityUpdates = 'SECURITY_UPDATES',
  StartupPrograms = 'STARTUP_PROGRAMS',
  SystemFiles = 'SYSTEM_FILES',
  SystemTemperature = 'SYSTEM_TEMPERATURE',
  UpdateServices = 'UPDATE_SERVICES',
  WindowsDefender = 'WINDOWS_DEFENDER',
  WindowsUpdates = 'WINDOWS_UPDATES'
}

export type HealthCheckResult = {
  __typename?: 'HealthCheckResult';
  checkName: Scalars['String']['output'];
  details?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  severity: HealthCheckSeverity;
  timestamp: Scalars['DateTimeISO']['output'];
};

export type HealthCheckRoundResult = {
  __typename?: 'HealthCheckRoundResult';
  error?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
  taskId: Scalars['String']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
};

/** Severity level of health check results */
export enum HealthCheckSeverity {
  Failed = 'FAILED',
  Info = 'INFO',
  Passed = 'PASSED',
  Warning = 'WARNING'
}

export type HealthCheckStatus = {
  __typename?: 'HealthCheckStatus';
  checks: Array<HealthCheckResult>;
  error?: Maybe<Scalars['String']['output']>;
  overallScore: Scalars['Float']['output'];
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type Iso = {
  __typename?: 'ISO';
  checksum?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  downloadUrl?: Maybe<Scalars['String']['output']>;
  filename: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isAvailable: Scalars['Boolean']['output'];
  lastVerified?: Maybe<Scalars['DateTimeISO']['output']>;
  os: Scalars['String']['output'];
  path: Scalars['String']['output'];
  size: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  uploadedAt: Scalars['DateTimeISO']['output'];
  version?: Maybe<Scalars['String']['output']>;
};

export type IsoAvailabilityMap = {
  __typename?: 'ISOAvailabilityMap';
  available: Scalars['Boolean']['output'];
  os: Scalars['String']['output'];
};

export type IsoStatus = {
  __typename?: 'ISOStatus';
  available: Scalars['Boolean']['output'];
  iso?: Maybe<Iso>;
  os: Scalars['String']['output'];
};

export type IdentityGroupRoleMappingType = {
  __typename?: 'IdentityGroupRoleMappingType';
  createdAt: Scalars['DateTimeISO']['output'];
  groupDn: Scalars['String']['output'];
  groupName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  providerId: Scalars['ID']['output'];
  role: UserRole;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type IdentityProviderConnectionResultType = {
  __typename?: 'IdentityProviderConnectionResultType';
  latencyMs?: Maybe<Scalars['Float']['output']>;
  message: Scalars['String']['output'];
  provider?: Maybe<IdentityProviderType>;
  success: Scalars['Boolean']['output'];
};

/** External directory provider type */
export enum IdentityProviderKind {
  ActiveDirectory = 'ACTIVE_DIRECTORY',
  Ldap = 'LDAP'
}

/** External directory connection state */
export enum IdentityProviderState {
  Connected = 'CONNECTED',
  Disconnected = 'DISCONNECTED',
  Error = 'ERROR',
  Syncing = 'SYNCING'
}

export type IdentityProviderSyncResultType = {
  __typename?: 'IdentityProviderSyncResultType';
  groupsSeen: Scalars['Float']['output'];
  message: Scalars['String']['output'];
  provider?: Maybe<IdentityProviderType>;
  success: Scalars['Boolean']['output'];
  syncRunId: Scalars['String']['output'];
  usersCreated: Scalars['Float']['output'];
  usersDisabled: Scalars['Float']['output'];
  usersUpdated: Scalars['Float']['output'];
};

export type IdentityProviderType = {
  __typename?: 'IdentityProviderType';
  attributes?: Maybe<Scalars['JSONObject']['output']>;
  baseDn: Scalars['String']['output'];
  bindDn?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  domain?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  groupFilter?: Maybe<Scalars['String']['output']>;
  hasBindPassword: Scalars['Boolean']['output'];
  host: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastError?: Maybe<Scalars['String']['output']>;
  lastSyncAt?: Maybe<Scalars['DateTimeISO']['output']>;
  lastTestAt?: Maybe<Scalars['DateTimeISO']['output']>;
  name: Scalars['String']['output'];
  port: Scalars['Float']['output'];
  providerType: IdentityProviderKind;
  status: IdentityProviderState;
  tlsCa?: Maybe<Scalars['String']['output']>;
  tlsInsecureSkipVerify: Scalars['Boolean']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  useTls: Scalars['Boolean']['output'];
  userFilter?: Maybe<Scalars['String']['output']>;
};

export type IdentitySyncRunType = {
  __typename?: 'IdentitySyncRunType';
  error?: Maybe<Scalars['String']['output']>;
  finishedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  groupsSeen: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  message?: Maybe<Scalars['String']['output']>;
  providerId: Scalars['ID']['output'];
  startedAt: Scalars['DateTimeISO']['output'];
  status: IdentitySyncStatus;
  usersCreated: Scalars['Int']['output'];
  usersDisabled: Scalars['Int']['output'];
  usersUpdated: Scalars['Int']['output'];
};

/** External directory sync run status */
export enum IdentitySyncStatus {
  Error = 'ERROR',
  Running = 'RUNNING',
  Success = 'SUCCESS'
}

export type InfiniServiceStatus = {
  __typename?: 'InfiniServiceStatus';
  error?: Maybe<Scalars['String']['output']>;
  installed: Scalars['Boolean']['output'];
  running: Scalars['Boolean']['output'];
};

export type InputOptionType = {
  __typename?: 'InputOptionType';
  label: Scalars['String']['output'];
  value: Scalars['String']['output'];
};

export type IpRangeInput = {
  end?: Scalars['String']['input'];
  networkName?: Scalars['String']['input'];
  start?: Scalars['String']['input'];
};

export type IsoDownloadStatus = {
  __typename?: 'IsoDownloadStatus';
  error?: Maybe<Scalars['String']['output']>;
  os: Scalars['String']['output'];
  receivedBytes: Scalars['Float']['output'];
  state: Scalars['String']['output'];
  totalBytes: Scalars['Float']['output'];
};

export type JoinDomainInput = {
  computerName?: InputMaybe<Scalars['String']['input']>;
  identityProviderId?: Scalars['String']['input'];
  machineId?: Scalars['String']['input'];
  ou?: InputMaybe<Scalars['String']['input']>;
  password?: InputMaybe<Scalars['String']['input']>;
  restartAfter?: InputMaybe<Scalars['Boolean']['input']>;
  username?: InputMaybe<Scalars['String']['input']>;
};

/** Keep-alive heartbeat metrics for a VM connection */
export type KeepAliveMetrics = {
  __typename?: 'KeepAliveMetrics';
  /** Average round-trip time in milliseconds */
  averageRtt: Scalars['Float']['output'];
  /** Consecutive failures (resets on success) */
  consecutiveFailures: Scalars['Int']['output'];
  /** Total keep-alive failures (cumulative) */
  failureCount: Scalars['Int']['output'];
  /** Timestamp of last keep-alive failure */
  lastFailure?: Maybe<Scalars['String']['output']>;
  /** Timestamp of last keep-alive response received */
  lastReceived?: Maybe<Scalars['String']['output']>;
  /** Timestamp of last keep-alive request sent */
  lastSent?: Maybe<Scalars['String']['output']>;
  /** Total keep-alive responses received */
  receivedCount: Scalars['Int']['output'];
  /** Total keep-alive requests sent */
  sentCount: Scalars['Int']['output'];
  /** Keep-alive success rate as percentage (e.g., "95.5%" or "N/A") */
  successRate: Scalars['String']['output'];
};

/** Información de un chain de nftables asociado a una VM (anteriormente filtro libvirt) */
export type LibvirtFilterInfoType = {
  __typename?: 'LibvirtFilterInfoType';
  /** Nombre del chain de nftables */
  chainName: Scalars['String']['output'];
  /** @deprecated Use chainName instead. This field is from the legacy libvirt architecture. */
  name: Scalars['String']['output'];
  /** @deprecated Use vmId instead. This field is from the legacy libvirt architecture. */
  uuid?: Maybe<Scalars['String']['output']>;
  /** ID de la VM asociada al chain */
  vmId?: Maybe<Scalars['String']['output']>;
};

/** Login response with user data and token */
export type LoginResponse = {
  __typename?: 'LoginResponse';
  /** Access token lifetime in seconds */
  expiresIn: Scalars['Int']['output'];
  /** Refresh token used to obtain a new access token */
  refreshToken: Scalars['String']['output'];
  token: Scalars['String']['output'];
  user: UserType;
};

export type Machine = {
  __typename?: 'Machine';
  configuration?: Maybe<Scalars['JSONObject']['output']>;
  cpuCores?: Maybe<Scalars['Int']['output']>;
  createdAt?: Maybe<Scalars['DateTimeISO']['output']>;
  department?: Maybe<DepartmentType>;
  departmentId?: Maybe<Scalars['String']['output']>;
  diskSizeGB?: Maybe<Scalars['Int']['output']>;
  /** Non-null while a golden image is being built from this desktop; the desktop is frozen (no console/power/actions) until it clears. */
  goldenImageBuildId?: Maybe<Scalars['ID']['output']>;
  gpuPciAddress?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  internalName: Scalars['String']['output'];
  localIP?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  nodeId?: Maybe<Scalars['String']['output']>;
  os: Scalars['String']['output'];
  /** Pool this desktop belongs to, if any (VDI pool membership). */
  poolId?: Maybe<Scalars['ID']['output']>;
  publicIP?: Maybe<Scalars['String']['output']>;
  ramGB?: Maybe<Scalars['Int']['output']>;
  setupComplete: Scalars['Boolean']['output'];
  status: Scalars['String']['output'];
  template?: Maybe<MachineTemplateType>;
  templateId?: Maybe<Scalars['String']['output']>;
  user?: Maybe<UserType>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type MachineApplicationInputType = {
  applicationId?: Scalars['String']['input'];
  machineId?: Scalars['String']['input'];
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
};

export type MachineMigrationResultType = {
  __typename?: 'MachineMigrationResultType';
  accepted: Scalars['Boolean']['output'];
  error?: Maybe<Scalars['String']['output']>;
  machineId: Scalars['String']['output'];
  sourceNodeId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  targetNodeId: Scalars['String']['output'];
};

export type MachineOrderBy = {
  direction?: InputMaybe<OrderByDirection>;
  fieldName?: InputMaybe<MachineOrderByField>;
};

/** The field to order machines by */
export enum MachineOrderByField {
  Config = 'CONFIG',
  CreatedAt = 'CREATED_AT',
  Id = 'ID',
  Status = 'STATUS',
  TemplateId = 'TEMPLATE_ID',
  UserId = 'USER_ID'
}

/** The os of the machine */
export enum MachineOs {
  Fedora = 'FEDORA',
  Ubuntu = 'UBUNTU',
  Windows10 = 'WINDOWS10',
  Windows11 = 'WINDOWS11'
}

export type MachineTemplateApplicationLink = {
  __typename?: 'MachineTemplateApplicationLink';
  applicationId: Scalars['ID']['output'];
  name?: Maybe<Scalars['String']['output']>;
  parameters?: Maybe<Scalars['JSONObject']['output']>;
};

export type MachineTemplateCategoryInputType = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: Scalars['String']['input'];
};

export type MachineTemplateCategoryType = {
  __typename?: 'MachineTemplateCategoryType';
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  totalMachines?: Maybe<Scalars['Int']['output']>;
  totalTemplates?: Maybe<Scalars['Int']['output']>;
};

export type MachineTemplateInputType = {
  /** Apps preinstalled on every VM from this blueprint. */
  applications?: InputMaybe<Array<TemplateApplicationInput>>;
  /** The ID of the category for the machine template */
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  /** Use Copy-on-Write linked clones when backed by a golden image. */
  copyOnWrite?: InputMaybe<Scalars['Boolean']['input']>;
  /** The number of cores for the machine */
  cores?: Scalars['Int']['input'];
  /** A brief description of the machine template */
  description?: Scalars['String']['input'];
  /** Preferred display stream codec: 'h264' | 'h265' | 'av1'. */
  displayCodec?: InputMaybe<Scalars['String']['input']>;
  /** Target frame rate (30, 60, 120). */
  displayFps?: InputMaybe<Scalars['Int']['input']>;
  /** Maximum virtual display resolution (e.g. '1920x1080', '2560x1440', '3840x2160'). */
  displayMaxRes?: InputMaybe<Scalars['String']['input']>;
  /** Maximum supported virtual monitors (1–4). */
  displayMonitors?: InputMaybe<Scalars['Int']['input']>;
  /** Enable full-disk encryption (BitLocker on Windows, LUKS on Linux — LUKS is not yet wired). */
  encryptDisk?: InputMaybe<Scalars['Boolean']['input']>;
  /** Optional sealed golden image linked to this blueprint. */
  goldenImageId?: InputMaybe<Scalars['ID']['input']>;
  /** Enable hardware GPU acceleration (InfiniGPU shared or VFIO passthrough). */
  gpuEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Hardware video encoder: 'auto' | 'nvenc' | 'vaapi' | 'software'. */
  gpuEncoder?: InputMaybe<Scalars['String']['input']>;
  /** GPU mode: 'none' | 'shared' | 'vfio'. */
  gpuMode?: InputMaybe<Scalars['String']['input']>;
  /** GPU scheduling policy: 'time-sliced' | 'exclusive'. */
  gpuScheduling?: InputMaybe<Scalars['String']['input']>;
  /** Preferred GPU vendor: 'auto' | 'nvidia' | 'amd' | 'intel'. */
  gpuVendor?: InputMaybe<Scalars['String']['input']>;
  /** Maximum elastic VRAM burst in MB (512–65536). */
  gpuVramMaxMb?: InputMaybe<Scalars['Int']['input']>;
  /** Guaranteed minimum VRAM slice in MB (512–65536). */
  gpuVramMinMb?: InputMaybe<Scalars['Int']['input']>;
  /** The name of the machine template */
  name?: Scalars['String']['input'];
  /** Canonical OS key: 'windows10' | 'windows11' | 'ubuntu' | 'fedora'. Required by the UI for new blueprints. */
  osType?: InputMaybe<Scalars['String']['input']>;
  /** Power plan token: 'balanced' | 'high-performance' | 'power-saver'. */
  powerPlan?: InputMaybe<Scalars['String']['input']>;
  /** The amount of RAM (in GB) for the machine */
  ram?: Scalars['Int']['input'];
  /** FIRST_BOOT scripts run on every VM from this blueprint. */
  scripts?: InputMaybe<Array<TemplateScriptInput>>;
  /** Blueprint lifecycle status: 'draft' | 'active' | 'archived'. */
  status?: InputMaybe<Scalars['String']['input']>;
  /** The storage space (in GB) for the machine */
  storage?: Scalars['Int']['input'];
  /** Use thin-provisioned qcow2 storage allocation. */
  thinProvisioned?: InputMaybe<Scalars['Boolean']['input']>;
  /** Desktop wallpaper path/URL applied on first boot. */
  wallpaperUrl?: InputMaybe<Scalars['String']['input']>;
};

export type MachineTemplateOrderBy = {
  direction?: InputMaybe<OrderByDirection>;
  fieldName?: InputMaybe<MachineTemplateOrderByField>;
};

/** The field to order machine templates by */
export enum MachineTemplateOrderByField {
  Cores = 'CORES',
  CreatedAt = 'CREATED_AT',
  Id = 'ID',
  Name = 'NAME',
  Ram = 'RAM',
  Storage = 'STORAGE'
}

export type MachineTemplateScriptLink = {
  __typename?: 'MachineTemplateScriptLink';
  inputValues?: Maybe<Scalars['JSONObject']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  order: Scalars['Int']['output'];
  scriptId: Scalars['ID']['output'];
};

export type MachineTemplateType = {
  __typename?: 'MachineTemplateType';
  applications?: Maybe<Array<MachineTemplateApplicationLink>>;
  categoryId?: Maybe<Scalars['ID']['output']>;
  copyOnWrite?: Maybe<Scalars['Boolean']['output']>;
  cores: Scalars['Int']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  displayCodec?: Maybe<Scalars['String']['output']>;
  displayFps?: Maybe<Scalars['Int']['output']>;
  displayMaxRes?: Maybe<Scalars['String']['output']>;
  displayMonitors?: Maybe<Scalars['Int']['output']>;
  encryptDisk?: Maybe<Scalars['Boolean']['output']>;
  estimatedBootSec?: Maybe<Scalars['Int']['output']>;
  goldenImage?: Maybe<BlueprintGoldenImageSummary>;
  goldenImageId?: Maybe<Scalars['ID']['output']>;
  gpuEnabled?: Maybe<Scalars['Boolean']['output']>;
  gpuEncoder?: Maybe<Scalars['String']['output']>;
  gpuMode?: Maybe<Scalars['String']['output']>;
  gpuScheduling?: Maybe<Scalars['String']['output']>;
  gpuVendor?: Maybe<Scalars['String']['output']>;
  gpuVramMaxMb?: Maybe<Scalars['Int']['output']>;
  gpuVramMinMb?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['String']['output']>;
  osType?: Maybe<Scalars['String']['output']>;
  powerPlan?: Maybe<Scalars['String']['output']>;
  ram: Scalars['Int']['output'];
  scripts?: Maybe<Array<MachineTemplateScriptLink>>;
  status?: Maybe<Scalars['String']['output']>;
  storage: Scalars['Int']['output'];
  thinProvisioned?: Maybe<Scalars['Boolean']['output']>;
  totalMachines?: Maybe<Scalars['Int']['output']>;
  wallpaperUrl?: Maybe<Scalars['String']['output']>;
};

export type MachineType = {
  __typename?: 'MachineType';
  department?: Maybe<DepartmentType>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  os: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type MaintenanceExecutionResponse = {
  __typename?: 'MaintenanceExecutionResponse';
  error?: Maybe<Scalars['String']['output']>;
  execution?: Maybe<MaintenanceHistory>;
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type MaintenanceHistory = {
  __typename?: 'MaintenanceHistory';
  duration?: Maybe<Scalars['Float']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  executedAt: Scalars['DateTimeISO']['output'];
  executedByUserId?: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  parameters?: Maybe<Scalars['JSONObject']['output']>;
  result?: Maybe<Scalars['JSONObject']['output']>;
  status: MaintenanceStatus;
  taskId?: Maybe<Scalars['ID']['output']>;
  taskType: MaintenanceTaskType;
  triggeredBy: MaintenanceTrigger;
};

export type MaintenanceStats = {
  __typename?: 'MaintenanceStats';
  enabledTasks: Scalars['Float']['output'];
  failedExecutions: Scalars['Float']['output'];
  lastExecutionDate?: Maybe<Scalars['DateTimeISO']['output']>;
  machineId: Scalars['ID']['output'];
  pendingTasks: Scalars['Float']['output'];
  recurringTasks: Scalars['Float']['output'];
  successfulExecutions: Scalars['Float']['output'];
  totalExecutions: Scalars['Float']['output'];
  totalTasks: Scalars['Float']['output'];
};

/** Status of maintenance task execution */
export enum MaintenanceStatus {
  Cancelled = 'CANCELLED',
  Failed = 'FAILED',
  Running = 'RUNNING',
  Success = 'SUCCESS',
  Timeout = 'TIMEOUT'
}

export type MaintenanceTask = {
  __typename?: 'MaintenanceTask';
  createdAt: Scalars['DateTimeISO']['output'];
  createdByUserId: Scalars['ID']['output'];
  cronSchedule?: Maybe<Scalars['String']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  executionStatus: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isEnabled: Scalars['Boolean']['output'];
  isRecurring: Scalars['Boolean']['output'];
  lastRunAt?: Maybe<Scalars['DateTimeISO']['output']>;
  machineId: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  nextRunAt?: Maybe<Scalars['DateTimeISO']['output']>;
  parameters?: Maybe<Scalars['JSONObject']['output']>;
  runAt?: Maybe<Scalars['DateTimeISO']['output']>;
  taskType: MaintenanceTaskType;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type MaintenanceTaskResponse = {
  __typename?: 'MaintenanceTaskResponse';
  error?: Maybe<Scalars['String']['output']>;
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  task?: Maybe<MaintenanceTask>;
};

/** Types of maintenance tasks that can be performed */
export enum MaintenanceTaskType {
  CustomScript = 'CUSTOM_SCRIPT',
  DefenderScan = 'DEFENDER_SCAN',
  Defrag = 'DEFRAG',
  DiskCheck = 'DISK_CHECK',
  DiskCleanup = 'DISK_CLEANUP',
  RegistryCleanup = 'REGISTRY_CLEANUP',
  SystemFileCheck = 'SYSTEM_FILE_CHECK',
  WindowsUpdates = 'WINDOWS_UPDATES'
}

/** What triggered the maintenance task execution */
export enum MaintenanceTrigger {
  Manual = 'MANUAL',
  Scheduled = 'SCHEDULED'
}

export type MountDepartmentSharedStorageResultType = {
  __typename?: 'MountDepartmentSharedStorageResultType';
  errors: Array<Scalars['String']['output']>;
  mountedCount: Scalars['Int']['output'];
  skippedCount: Scalars['Int']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  addDepartmentPortForward: DepartmentNetworkConfigType;
  addDepartmentVpnPeer: AddDepartmentVpnPeerResultType;
  approveNode: Scalars['Boolean']['output'];
  assignScriptToDepartment: Scalars['Boolean']['output'];
  assignUserRole: Scalars['Boolean']['output'];
  bulkDepartmentVmAction: DepartmentActionResultType;
  /** Calculate ISO checksum */
  calculateISOChecksum: Scalars['String']['output'];
  /** Cancel an in-progress ISO auto-download. Returns true if one was aborted. */
  cancelOSIsoDownload: Scalars['Boolean']['output'];
  /** Cancel a pending or running resolution. No-op on terminal resolutions. */
  cancelResolution: RecommendationResolutionType;
  cancelScheduledScript: ScheduleScriptResponseType;
  cancelScriptExecution: ScriptExecutionResponseType;
  /** Seal an existing VM into a new golden image (long-running). */
  captureGoldenImageFromMachine: GoldenImageResult;
  cleanupInfinibayFirewall: CleanupResultType;
  clearUserPermissionOverride: Scalars['Boolean']['output'];
  completeSetup: SetupStatusType;
  /** Check out a desktop from the pool for the current user. Returns Machine.id. */
  connectToPool: Scalars['ID']['output'];
  createApplication: ApplicationType;
  /** Create a backup of a VM */
  createBackup: BackupResult;
  /** Create a backup schedule */
  createBackupSchedule: BackupSchedule;
  createDepartment: DepartmentType;
  createDepartmentFirewallRule: FirewallRuleType;
  createDepartmentSharedFolder: DepartmentSharedStorageType;
  /** Build a sealed golden image from a blueprint (long-running). */
  createGoldenImageFromTemplate: GoldenImageResult;
  createIdentityProvider: IdentityProviderType;
  createMachine: Machine;
  createMachineTemplate: MachineTemplateType;
  createMachineTemplateCategory: MachineTemplateCategoryType;
  createMaintenanceTask: MaintenanceTaskResponse;
  createNetwork: Scalars['Boolean']['output'];
  createPool: PoolResult;
  createRole: RoleType;
  createScript: ScriptResponseType;
  /** Create a snapshot of a virtual machine */
  createSnapshot: SnapshotResult;
  createUser: UserType;
  createVMFirewallRule: FirewallRuleType;
  deleteApplication: Scalars['Boolean']['output'];
  /** Delete a backup */
  deleteBackup: SuccessType;
  /** Delete a backup schedule */
  deleteBackupSchedule: SuccessType;
  deleteDepartmentSharedEntry: DepartmentSharedStorageType;
  deleteFirewallRule: Scalars['Boolean']['output'];
  deleteGoldenImage: Scalars['Boolean']['output'];
  deleteIdentityGroupRoleMapping: Scalars['Boolean']['output'];
  deleteIdentityProvider: Scalars['Boolean']['output'];
  deleteMaintenanceTask: MaintenanceTaskResponse;
  deleteNetwork: Scalars['Boolean']['output'];
  deleteNode: Scalars['Boolean']['output'];
  deletePool: Scalars['Boolean']['output'];
  deleteRole: Scalars['Boolean']['output'];
  deleteScript: ScriptResponseType;
  /** Delete a snapshot from a virtual machine */
  deleteSnapshot: SuccessType;
  deprecateGoldenImage: GoldenImageResult;
  destroyDepartment: DepartmentType;
  destroyMachine: SuccessType;
  destroyMachineTemplate: Scalars['Boolean']['output'];
  destroyMachineTemplateCategory: Scalars['Boolean']['output'];
  destroyUser: Scalars['Boolean']['output'];
  /** Disable a plugin package */
  disablePackage?: Maybe<PackageType>;
  /** Dismiss all pending recommendations the user has access to */
  dismissAllRecommendations: DismissRecommendationResult;
  /** Dismiss a single recommendation */
  dismissRecommendation: DismissRecommendationResult;
  drainPool: PoolResult;
  /** Enable a plugin package */
  enablePackage?: Maybe<PackageType>;
  executeCommand: CommandExecutionResponseType;
  executeImmediateMaintenance: MaintenanceExecutionResponse;
  executeMaintenanceTask: MaintenanceExecutionResponse;
  executeScript: ScriptExecutionResponseType;
  flushFirewallRules: FlushResultType;
  forcePowerOff: SuccessType;
  /** Force power off and restore snapshot (emergency recovery) */
  forceRestoreSnapshot: SuccessType;
  /** Install a package on a virtual machine (legacy compatibility) */
  installPackage: CommandResult;
  joinVmToDomain: DomainJoinResultType;
  killProcess: ProcessControlResult;
  killProcesses: Array<ProcessControlResult>;
  login?: Maybe<LoginResponse>;
  logout: Scalars['Boolean']['output'];
  /** Install, remove, or update a package on a virtual machine */
  managePackage: PackageManagementResult;
  migrateMachineToNode: MachineMigrationResultType;
  mountDepartmentSharedStorage: MountDepartmentSharedStorageResultType;
  moveMachine: Machine;
  /** Perform disk cleanup on a VM */
  performDiskCleanup: DiskCleanupResult;
  pinDepartmentDhcpLease: DepartmentNetworkConfigType;
  powerOff: SuccessType;
  powerOn: SuccessType;
  publishGoldenImage: GoldenImageResult;
  queueAllVMHealthChecks: HealthCheckRoundResult;
  refreshToken: RefreshAuthResponse;
  /** Register uploaded ISO */
  registerISO: Iso;
  rejectNode: Scalars['Boolean']['output'];
  removeDepartmentMember: Scalars['Boolean']['output'];
  removeDepartmentPortForward: DepartmentNetworkConfigType;
  removeDepartmentVpnPeer: Scalars['Boolean']['output'];
  /** Remove ISO file */
  removeISO: Scalars['Boolean']['output'];
  /** Remove a package from a virtual machine (legacy compatibility) */
  removePackage: CommandResult;
  removeRolePermission: RoleType;
  resetMachine: SuccessType;
  resetRoleToDefault: RoleType;
  /** Trigger auto-resolution for a recommendation. Idempotent: returns the in-flight resolution if one is already running. */
  resolveRecommendation: RecommendationResolutionType;
  restartMachine: SuccessType;
  /** Restore a VM from a backup */
  restoreBackup: BackupRestoreResult;
  /** Restore a virtual machine to a snapshot */
  restoreSnapshot: SuccessType;
  /** Retry a failed golden image build. Only works for automated (template-based) builds. */
  retryBuildGoldenImage: GoldenImageResult;
  /** Run Windows Defender quick scan on a VM */
  runDefenderQuickScan: DefenderScanResult;
  runSelfHealFix: SelfHealResultType;
  scalePool: PoolResult;
  scheduleScript: ScheduleScriptResponseType;
  setDepartmentMember: DepartmentMemberType;
  setFeatureFlag: FeatureFlagType;
  setNetworkBridgeName: Scalars['Boolean']['output'];
  setNetworkIp: Scalars['Boolean']['output'];
  setNetworkIpRange: Scalars['Boolean']['output'];
  setNodeMaintenanceMode: NodeType;
  setRolePermission: RoleType;
  setUserPermissionOverride: UserPermissionOverrideType;
  setupChangeAdminPassword: SetupStatusType;
  setupNode: DyummyType;
  /** Snooze all pending recommendations for a duration (ISO 8601 duration format: PT1H, P1D, etc.) */
  snoozeAllRecommendations: SnoozeRecommendationResult;
  /** Snooze a single recommendation for a duration (ISO 8601 duration format: PT1H, P1D, etc.) */
  snoozeRecommendation: SnoozeRecommendationResult;
  /** Start auto-downloading the latest official ISO for an OS. Poll isoDownloadStatus (or listen to iso:download:* over Socket.IO) for progress. */
  startOSIsoDownload: Scalars['Boolean']['output'];
  stopIdleDepartmentDesktops: DepartmentActionResultType;
  suspend: SuccessType;
  syncFirewallToLibvirt: SyncResultType;
  /** Sync ISOs with filesystem */
  syncISOs: Scalars['Boolean']['output'];
  syncIdentityProvider: IdentityProviderSyncResultType;
  testIdentityProvider: IdentityProviderConnectionResultType;
  testIdentityProviderConfig: IdentityProviderConnectionResultType;
  toggleDepartmentVpn: DepartmentNetworkConfigType;
  toggleMaintenanceTask: MaintenanceTaskResponse;
  triggerHealthCheckRound: HealthCheckRoundResult;
  unassignScriptFromDepartment: Scalars['Boolean']['output'];
  undrainPool: PoolResult;
  /** Uninstall an external plugin package (cannot uninstall built-in packages) */
  uninstallPackage: Scalars['Boolean']['output'];
  unpinDepartmentDhcpLease: DepartmentNetworkConfigType;
  updateAppSettings: AppSettings;
  updateApplication: ApplicationType;
  /** Update a backup schedule */
  updateBackupSchedule: BackupSchedule;
  updateDepartmentFirewallPolicy: DepartmentType;
  updateDepartmentName: DepartmentType;
  updateDepartmentNetwork: DepartmentType;
  updateDepartmentNetworkPolicies: DepartmentNetworkConfigType;
  updateDepartmentSettings: DepartmentType;
  updateDepartmentSharedStorage: DepartmentSharedStorageType;
  updateFirewallRule: FirewallRuleType;
  updateIdentityProvider: IdentityProviderType;
  updateMachineGpuVram: Machine;
  updateMachineHardware: Machine;
  updateMachineName: Machine;
  updateMachineTemplate: MachineTemplateType;
  updateMachineTemplateCategory: MachineTemplateCategoryType;
  updateMachineUser: Machine;
  updateMaintenanceTask: MaintenanceTaskResponse;
  /** Update a package on a virtual machine (legacy compatibility) */
  updatePackage: CommandResult;
  updatePool: PoolResult;
  updateRole: RoleType;
  updateScheduledScript: ScheduleScriptResponseType;
  updateScript: ScriptResponseType;
  updateUser: UserType;
  uploadDepartmentSharedFile: DepartmentSharedStorageType;
  upsertIdentityGroupRoleMapping: IdentityGroupRoleMappingType;
  /** Validate ISO file integrity */
  validateISO: Scalars['Boolean']['output'];
};


export type MutationAddDepartmentPortForwardArgs = {
  departmentId: Scalars['String']['input'];
  input: AddDepartmentPortForwardInput;
};


export type MutationAddDepartmentVpnPeerArgs = {
  departmentId: Scalars['String']['input'];
  name: Scalars['String']['input'];
};


export type MutationApproveNodeArgs = {
  id: Scalars['ID']['input'];
  pairingCode?: InputMaybe<Scalars['String']['input']>;
};


export type MutationAssignScriptToDepartmentArgs = {
  departmentId: Scalars['ID']['input'];
  scriptId: Scalars['ID']['input'];
};


export type MutationAssignUserRoleArgs = {
  input: AssignUserRoleInput;
};


export type MutationBulkDepartmentVmActionArgs = {
  action: Scalars['String']['input'];
  departmentId: Scalars['String']['input'];
  machineIds: Array<Scalars['String']['input']>;
};


export type MutationCalculateIsoChecksumArgs = {
  isoId: Scalars['String']['input'];
};


export type MutationCancelOsIsoDownloadArgs = {
  os: Scalars['String']['input'];
};


export type MutationCancelResolutionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationCancelScheduledScriptArgs = {
  executionId: Scalars['ID']['input'];
};


export type MutationCancelScriptExecutionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationCaptureGoldenImageFromMachineArgs = {
  input: CaptureGoldenImageFromMachineInput;
};


export type MutationClearUserPermissionOverrideArgs = {
  permission: Scalars['String']['input'];
  userId: Scalars['String']['input'];
};


export type MutationConnectToPoolArgs = {
  poolId: Scalars['ID']['input'];
};


export type MutationCreateApplicationArgs = {
  input: CreateApplicationInputType;
};


export type MutationCreateBackupArgs = {
  input: CreateBackupInput;
};


export type MutationCreateBackupScheduleArgs = {
  input: CreateScheduleInput;
};


export type MutationCreateDepartmentArgs = {
  firewallConfig?: InputMaybe<CreateDepartmentFirewallInput>;
  name: Scalars['String']['input'];
};


export type MutationCreateDepartmentFirewallRuleArgs = {
  departmentId: Scalars['ID']['input'];
  input: CreateFirewallRuleInput;
};


export type MutationCreateDepartmentSharedFolderArgs = {
  departmentId: Scalars['String']['input'];
  name: Scalars['String']['input'];
};


export type MutationCreateGoldenImageFromTemplateArgs = {
  input: CreateGoldenImageFromTemplateInput;
};


export type MutationCreateIdentityProviderArgs = {
  input: CreateIdentityProviderInput;
};


export type MutationCreateMachineArgs = {
  input: CreateMachineInputType;
};


export type MutationCreateMachineTemplateArgs = {
  input: MachineTemplateInputType;
};


export type MutationCreateMachineTemplateCategoryArgs = {
  input: MachineTemplateCategoryInputType;
};


export type MutationCreateMaintenanceTaskArgs = {
  input: CreateMaintenanceTaskInput;
};


export type MutationCreateNetworkArgs = {
  input: CreateNetworkInput;
};


export type MutationCreatePoolArgs = {
  input: CreatePoolInput;
};


export type MutationCreateRoleArgs = {
  input: CreateRoleInput;
};


export type MutationCreateScriptArgs = {
  input: CreateScriptInput;
};


export type MutationCreateSnapshotArgs = {
  input: CreateSnapshotInput;
};


export type MutationCreateUserArgs = {
  input: CreateUserInputType;
};


export type MutationCreateVmFirewallRuleArgs = {
  input: CreateFirewallRuleInput;
  vmId: Scalars['ID']['input'];
};


export type MutationDeleteApplicationArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteBackupArgs = {
  input: DeleteBackupInput;
};


export type MutationDeleteBackupScheduleArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteDepartmentSharedEntryArgs = {
  departmentId: Scalars['String']['input'];
  name: Scalars['String']['input'];
};


export type MutationDeleteFirewallRuleArgs = {
  ruleId: Scalars['ID']['input'];
};


export type MutationDeleteGoldenImageArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteIdentityGroupRoleMappingArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteIdentityProviderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMaintenanceTaskArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNetworkArgs = {
  input: DeleteNetworkInput;
};


export type MutationDeleteNodeArgs = {
  id: Scalars['ID']['input'];
  stopRunningVms?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationDeletePoolArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRoleArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteScriptArgs = {
  force?: InputMaybe<Scalars['Boolean']['input']>;
  id: Scalars['ID']['input'];
};


export type MutationDeleteSnapshotArgs = {
  input: DeleteSnapshotInput;
};


export type MutationDeprecateGoldenImageArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDestroyDepartmentArgs = {
  id: Scalars['String']['input'];
};


export type MutationDestroyMachineArgs = {
  id: Scalars['String']['input'];
};


export type MutationDestroyMachineTemplateArgs = {
  id: Scalars['String']['input'];
};


export type MutationDestroyMachineTemplateCategoryArgs = {
  id: Scalars['String']['input'];
};


export type MutationDestroyUserArgs = {
  id: Scalars['String']['input'];
};


export type MutationDisablePackageArgs = {
  name: Scalars['String']['input'];
};


export type MutationDismissRecommendationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDrainPoolArgs = {
  id: Scalars['ID']['input'];
};


export type MutationEnablePackageArgs = {
  name: Scalars['String']['input'];
};


export type MutationExecuteCommandArgs = {
  command: Scalars['String']['input'];
  id: Scalars['String']['input'];
};


export type MutationExecuteImmediateMaintenanceArgs = {
  input: ExecuteMaintenanceInput;
};


export type MutationExecuteMaintenanceTaskArgs = {
  taskId: Scalars['ID']['input'];
};


export type MutationExecuteScriptArgs = {
  input: ExecuteScriptInput;
};


export type MutationFlushFirewallRulesArgs = {
  vmId: Scalars['ID']['input'];
};


export type MutationForcePowerOffArgs = {
  id: Scalars['String']['input'];
};


export type MutationForceRestoreSnapshotArgs = {
  input: RestoreSnapshotInput;
};


export type MutationInstallPackageArgs = {
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
};


export type MutationJoinVmToDomainArgs = {
  input: JoinDomainInput;
};


export type MutationKillProcessArgs = {
  force?: Scalars['Boolean']['input'];
  machineId: Scalars['String']['input'];
  pid: Scalars['Int']['input'];
};


export type MutationKillProcessesArgs = {
  force?: Scalars['Boolean']['input'];
  machineId: Scalars['String']['input'];
  pids: Array<Scalars['Int']['input']>;
};


export type MutationLoginArgs = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};


export type MutationManagePackageArgs = {
  input: PackageManagementInput;
};


export type MutationMigrateMachineToNodeArgs = {
  id: Scalars['String']['input'];
  targetNodeId: Scalars['String']['input'];
};


export type MutationMountDepartmentSharedStorageArgs = {
  departmentId: Scalars['String']['input'];
};


export type MutationMoveMachineArgs = {
  departmentId: Scalars['String']['input'];
  id: Scalars['String']['input'];
};


export type MutationPerformDiskCleanupArgs = {
  drive: Scalars['String']['input'];
  targets?: InputMaybe<Array<Scalars['String']['input']>>;
  vmId: Scalars['ID']['input'];
};


export type MutationPinDepartmentDhcpLeaseArgs = {
  departmentId: Scalars['String']['input'];
  hostname?: InputMaybe<Scalars['String']['input']>;
  ipAddress: Scalars['String']['input'];
  macAddress: Scalars['String']['input'];
  machineId?: InputMaybe<Scalars['String']['input']>;
};


export type MutationPowerOffArgs = {
  id: Scalars['String']['input'];
};


export type MutationPowerOnArgs = {
  id: Scalars['String']['input'];
};


export type MutationPublishGoldenImageArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRefreshTokenArgs = {
  refreshToken?: InputMaybe<Scalars['String']['input']>;
};


export type MutationRegisterIsoArgs = {
  filename: Scalars['String']['input'];
  os: Scalars['String']['input'];
  path: Scalars['String']['input'];
  size: Scalars['Float']['input'];
};


export type MutationRejectNodeArgs = {
  id: Scalars['ID']['input'];
  stopRunningVms?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationRemoveDepartmentMemberArgs = {
  departmentId: Scalars['String']['input'];
  userId: Scalars['String']['input'];
};


export type MutationRemoveDepartmentPortForwardArgs = {
  id: Scalars['String']['input'];
};


export type MutationRemoveDepartmentVpnPeerArgs = {
  peerId: Scalars['String']['input'];
};


export type MutationRemoveIsoArgs = {
  isoId: Scalars['String']['input'];
};


export type MutationRemovePackageArgs = {
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
};


export type MutationRemoveRolePermissionArgs = {
  input: RemoveRolePermissionInput;
};


export type MutationResetMachineArgs = {
  id: Scalars['String']['input'];
};


export type MutationResetRoleToDefaultArgs = {
  roleId: Scalars['String']['input'];
};


export type MutationResolveRecommendationArgs = {
  actionKey: Scalars['String']['input'];
  id: Scalars['ID']['input'];
  params?: InputMaybe<ResolveRecommendationParamsInput>;
};


export type MutationRestartMachineArgs = {
  id: Scalars['String']['input'];
};


export type MutationRestoreBackupArgs = {
  input: RestoreBackupInput;
};


export type MutationRestoreSnapshotArgs = {
  input: RestoreSnapshotInput;
};


export type MutationRetryBuildGoldenImageArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRunDefenderQuickScanArgs = {
  vmId: Scalars['ID']['input'];
};


export type MutationRunSelfHealFixArgs = {
  fixAction: Scalars['String']['input'];
  targetId?: InputMaybe<Scalars['String']['input']>;
};


export type MutationScalePoolArgs = {
  id: Scalars['ID']['input'];
  targetSize: Scalars['Int']['input'];
};


export type MutationScheduleScriptArgs = {
  input: ScheduleScriptInput;
};


export type MutationSetDepartmentMemberArgs = {
  input: SetDepartmentMemberInput;
};


export type MutationSetFeatureFlagArgs = {
  enabled: Scalars['Boolean']['input'];
  key: Scalars['String']['input'];
};


export type MutationSetNetworkBridgeNameArgs = {
  input: BridgeNameInput;
};


export type MutationSetNetworkIpArgs = {
  input: NetworkIpInput;
};


export type MutationSetNetworkIpRangeArgs = {
  input: IpRangeInput;
};


export type MutationSetNodeMaintenanceModeArgs = {
  enabled: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
};


export type MutationSetRolePermissionArgs = {
  input: SetRolePermissionInput;
};


export type MutationSetUserPermissionOverrideArgs = {
  input: SetUserPermissionOverrideInput;
};


export type MutationSetupChangeAdminPasswordArgs = {
  newPassword: Scalars['String']['input'];
};


export type MutationSnoozeAllRecommendationsArgs = {
  duration: Scalars['String']['input'];
};


export type MutationSnoozeRecommendationArgs = {
  duration: Scalars['String']['input'];
  id: Scalars['ID']['input'];
};


export type MutationStartOsIsoDownloadArgs = {
  os: Scalars['String']['input'];
};


export type MutationStopIdleDepartmentDesktopsArgs = {
  departmentId: Scalars['String']['input'];
};


export type MutationSuspendArgs = {
  id: Scalars['String']['input'];
};


export type MutationSyncIdentityProviderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationTestIdentityProviderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationTestIdentityProviderConfigArgs = {
  input: CreateIdentityProviderInput;
};


export type MutationToggleDepartmentVpnArgs = {
  departmentId: Scalars['String']['input'];
  enabled: Scalars['Boolean']['input'];
};


export type MutationToggleMaintenanceTaskArgs = {
  enabled: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
};


export type MutationUnassignScriptFromDepartmentArgs = {
  departmentId: Scalars['ID']['input'];
  scriptId: Scalars['ID']['input'];
};


export type MutationUndrainPoolArgs = {
  id: Scalars['ID']['input'];
};


export type MutationUninstallPackageArgs = {
  name: Scalars['String']['input'];
};


export type MutationUnpinDepartmentDhcpLeaseArgs = {
  reservationId: Scalars['String']['input'];
};


export type MutationUpdateAppSettingsArgs = {
  input: AppSettingsInput;
};


export type MutationUpdateApplicationArgs = {
  id: Scalars['String']['input'];
  input: CreateApplicationInputType;
};


export type MutationUpdateBackupScheduleArgs = {
  id: Scalars['ID']['input'];
  input: UpdateScheduleInput;
};


export type MutationUpdateDepartmentFirewallPolicyArgs = {
  departmentId: Scalars['String']['input'];
  input: UpdateDepartmentFirewallPolicyInput;
};


export type MutationUpdateDepartmentNameArgs = {
  input: UpdateDepartmentNameInput;
};


export type MutationUpdateDepartmentNetworkArgs = {
  input: UpdateDepartmentNetworkInput;
};


export type MutationUpdateDepartmentNetworkPoliciesArgs = {
  departmentId: Scalars['String']['input'];
  input: UpdateDepartmentNetworkPoliciesInput;
};


export type MutationUpdateDepartmentSettingsArgs = {
  input: UpdateDepartmentSettingsInput;
};


export type MutationUpdateDepartmentSharedStorageArgs = {
  departmentId: Scalars['String']['input'];
  input: UpdateDepartmentSharedStorageInput;
};


export type MutationUpdateFirewallRuleArgs = {
  input: UpdateFirewallRuleInput;
  ruleId: Scalars['ID']['input'];
};


export type MutationUpdateIdentityProviderArgs = {
  id: Scalars['ID']['input'];
  input: UpdateIdentityProviderInput;
};


export type MutationUpdateMachineGpuVramArgs = {
  gpuVramMaxMb: Scalars['Int']['input'];
  gpuVramMinMb: Scalars['Int']['input'];
  machineId: Scalars['String']['input'];
};


export type MutationUpdateMachineHardwareArgs = {
  input: UpdateMachineHardwareInput;
};


export type MutationUpdateMachineNameArgs = {
  input: UpdateMachineNameInput;
};


export type MutationUpdateMachineTemplateArgs = {
  id: Scalars['String']['input'];
  input: MachineTemplateInputType;
};


export type MutationUpdateMachineTemplateCategoryArgs = {
  id: Scalars['String']['input'];
  input: MachineTemplateCategoryInputType;
};


export type MutationUpdateMachineUserArgs = {
  input: UpdateMachineUserInput;
};


export type MutationUpdateMaintenanceTaskArgs = {
  input: UpdateMaintenanceTaskInput;
};


export type MutationUpdatePackageArgs = {
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
};


export type MutationUpdatePoolArgs = {
  id: Scalars['ID']['input'];
  input: UpdatePoolInput;
};


export type MutationUpdateRoleArgs = {
  input: UpdateRoleInput;
};


export type MutationUpdateScheduledScriptArgs = {
  input: UpdateScheduledScriptInput;
};


export type MutationUpdateScriptArgs = {
  input: UpdateScriptInput;
};


export type MutationUpdateUserArgs = {
  id: Scalars['String']['input'];
  input: UpdateUserInputType;
};


export type MutationUploadDepartmentSharedFileArgs = {
  contentBase64: Scalars['String']['input'];
  departmentId: Scalars['String']['input'];
  fileName: Scalars['String']['input'];
};


export type MutationUpsertIdentityGroupRoleMappingArgs = {
  input: UpsertIdentityGroupRoleMappingInput;
};


export type MutationValidateIsoArgs = {
  isoId: Scalars['String']['input'];
};

export type NatDiagnosticsType = {
  __typename?: 'NatDiagnosticsType';
  chainExists: Scalars['Boolean']['output'];
  ipForwardingEnabled: Scalars['Boolean']['output'];
  ruleDetails?: Maybe<Scalars['String']['output']>;
  ruleExists: Scalars['Boolean']['output'];
  tableExists: Scalars['Boolean']['output'];
};

export type Network = {
  __typename?: 'Network';
  bridge: NetworkBridge;
  description?: Maybe<Scalars['String']['output']>;
  ip: NetworkIp;
  name: Scalars['String']['output'];
  uuid: Scalars['String']['output'];
};

export type NetworkBridge = {
  __typename?: 'NetworkBridge';
  delay: Scalars['String']['output'];
  name: Scalars['String']['output'];
  stp: Scalars['String']['output'];
};

export type NetworkDhcp = {
  __typename?: 'NetworkDhcp';
  range: NetworkDhcpRange;
};

export type NetworkDhcpRange = {
  __typename?: 'NetworkDhcpRange';
  end: Scalars['String']['output'];
  start: Scalars['String']['output'];
};

export type NetworkDhcpRangeInput = {
  end?: Scalars['String']['input'];
  start?: Scalars['String']['input'];
};

export type NetworkIp = {
  __typename?: 'NetworkIp';
  address: Scalars['String']['output'];
  dhcp?: Maybe<NetworkDhcp>;
  netmask: Scalars['String']['output'];
};

export type NetworkIpConfigInput = {
  address?: Scalars['String']['input'];
  dhcp?: InputMaybe<NetworkDhcpRangeInput>;
  netmask?: Scalars['String']['input'];
};

export type NetworkIpInput = {
  address?: Scalars['String']['input'];
  netmask?: Scalars['String']['input'];
  networkName?: Scalars['String']['input'];
};

export type NodeDensityEstimate = {
  __typename?: 'NodeDensityEstimate';
  allocatedCores: Scalars['Int']['output'];
  allocatedRamGb: Scalars['Int']['output'];
  allocatedVramMb: Scalars['Int']['output'];
  bottleneck: Scalars['String']['output'];
  cpuUsagePct: Scalars['Int']['output'];
  estimatedBootSec: Scalars['Int']['output'];
  gpuCount: Scalars['Int']['output'];
  gpuSummary: Scalars['String']['output'];
  maxVmsFit: Scalars['Int']['output'];
  nodeId: Scalars['ID']['output'];
  nodeName: Scalars['String']['output'];
  nodeStatus: Scalars['String']['output'];
  ramUsagePct: Scalars['Int']['output'];
  totalCores: Scalars['Int']['output'];
  totalRamGb: Scalars['Int']['output'];
  totalVramMb: Scalars['Int']['output'];
  vramUsagePct: Scalars['Int']['output'];
};

export type NodeInventorySummary = {
  __typename?: 'NodeInventorySummary';
  onlineNodes: Scalars['Int']['output'];
  staleNodes: Scalars['Int']['output'];
  totalCores: Scalars['Int']['output'];
  totalDisks: Scalars['Int']['output'];
  totalNodes: Scalars['Int']['output'];
  totalRam: Scalars['Int']['output'];
};

export type NodeType = {
  __typename?: 'NodeType';
  address?: Maybe<Scalars['String']['output']>;
  availableCores: Scalars['Int']['output'];
  availableRamGB: Scalars['Int']['output'];
  cores: Scalars['Int']['output'];
  cpuFlags: Scalars['JSONObject']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  currentRaid: Scalars['String']['output'];
  diskCount: Scalars['Int']['output'];
  disks: Array<DiskType>;
  fingerprint?: Maybe<Scalars['String']['output']>;
  health: Scalars['String']['output'];
  healthyDiskCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  machineCount: Scalars['Int']['output'];
  maintenanceMode: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  nextRaid?: Maybe<Scalars['String']['output']>;
  ram: Scalars['Int']['output'];
  role: Scalars['String']['output'];
  runningMachineCount: Scalars['Int']['output'];
  status: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
};

/** Operating system */
export enum Os {
  Linux = 'LINUX',
  Windows = 'WINDOWS'
}

export enum OrderByDirection {
  Asc = 'ASC',
  Desc = 'DESC'
}

/** Available package management actions */
export enum PackageAction {
  Install = 'INSTALL',
  Remove = 'REMOVE',
  Update = 'UPDATE'
}

/** Health checker within a plugin package */
export type PackageCheckerType = {
  __typename?: 'PackageCheckerType';
  /** Data needs for this checker (e.g., diskMetrics, historicalMetrics) */
  dataNeeds: Array<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isEnabled: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  /** Type of recommendations this checker generates */
  type: Scalars['String']['output'];
};

/** Information about a software package */
export type PackageInfo = {
  __typename?: 'PackageInfo';
  /** Package description */
  description?: Maybe<Scalars['String']['output']>;
  /** Whether the package is installed */
  installed: Scalars['Boolean']['output'];
  /** Package name */
  name: Scalars['String']['output'];
  /** Package publisher or vendor */
  publisher?: Maybe<Scalars['String']['output']>;
  /** Package source or repository */
  source?: Maybe<Scalars['String']['output']>;
  /** Package version */
  version: Scalars['String']['output'];
};

/** Input for package management operations */
export type PackageManagementInput = {
  /** Action to perform on the package */
  action?: PackageAction;
  /** ID of the target machine */
  machineId?: Scalars['ID']['input'];
  /** Name of the package to manage */
  packageName?: Scalars['String']['input'];
};

/** Result of a package management operation */
export type PackageManagementResult = {
  __typename?: 'PackageManagementResult';
  /** Error message if operation failed */
  error?: Maybe<Scalars['String']['output']>;
  /** Human-readable message about the operation */
  message: Scalars['String']['output'];
  /** List of packages (for list operations) */
  packages?: Maybe<Array<PackageInfo>>;
  /** Standard error from the command */
  stderr?: Maybe<Scalars['String']['output']>;
  /** Standard output from the command */
  stdout?: Maybe<Scalars['String']['output']>;
  /** Whether the operation was successful */
  success: Scalars['Boolean']['output'];
};

/** Runtime status of a loaded plugin package */
export type PackageStatusType = {
  __typename?: 'PackageStatusType';
  /** Number of checkers in this package */
  checkerCount: Scalars['Int']['output'];
  /** Whether this is a built-in package */
  isBuiltin: Scalars['Boolean']['output'];
  /** Whether the package is enabled */
  isEnabled: Scalars['Boolean']['output'];
  /** Whether the package is loaded in memory */
  isLoaded: Scalars['Boolean']['output'];
  /** Last error message if any */
  lastError?: Maybe<Scalars['String']['output']>;
  /** Package name */
  name: Scalars['String']['output'];
  /** Package version */
  version: Scalars['String']['output'];
};

/** Plugin package that provides extended health checking functionality */
export type PackageType = {
  __typename?: 'PackageType';
  /** Package author or organization */
  author: Scalars['String']['output'];
  /** Package capabilities configuration */
  capabilities?: Maybe<Scalars['JSONObject']['output']>;
  /** Checkers provided by this package */
  checkers: Array<PackageCheckerType>;
  /** Package description */
  description?: Maybe<Scalars['String']['output']>;
  /** Human-readable name for display */
  displayName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  /** When the package was installed */
  installedAt: Scalars['DateTimeISO']['output'];
  /** Whether this is a built-in package */
  isBuiltin: Scalars['Boolean']['output'];
  /** Whether the package is currently enabled */
  isEnabled: Scalars['Boolean']['output'];
  /** License type: open-source or commercial */
  license: Scalars['String']['output'];
  /** Unique package identifier (lowercase with dashes) */
  name: Scalars['String']['output'];
  /** Last update timestamp */
  updatedAt: Scalars['DateTimeISO']['output'];
  /** Semantic version (e.g., 1.0.0) */
  version: Scalars['String']['output'];
};

export type PaginationInputType = {
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type PendingNodeType = {
  __typename?: 'PendingNodeType';
  address?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  fingerprint?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  pairingCode: Scalars['String']['output'];
  role: Scalars['String']['output'];
};

export type PermissionGrantType = {
  __typename?: 'PermissionGrantType';
  permission: Scalars['String']['output'];
  scope: PermissionScope;
};

export type PermissionGroupType = {
  __typename?: 'PermissionGroupType';
  key: Scalars['String']['output'];
  members: Array<Scalars['String']['output']>;
};

export type PermissionRegistryType = {
  __typename?: 'PermissionRegistryType';
  groups: Array<PermissionGroupType>;
  resources: Array<PermissionResourceDefType>;
};

export type PermissionResourceDefType = {
  __typename?: 'PermissionResourceDefType';
  group: Scalars['String']['output'];
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
  scoped: Scalars['Boolean']['output'];
  verbs: Array<Scalars['String']['output']>;
};

/** Scope a permission grant applies at (own / department / any) */
export enum PermissionScope {
  Any = 'ANY',
  Department = 'DEPARTMENT',
  Own = 'OWN'
}

export type PolicyAuditEntryType = {
  __typename?: 'PolicyAuditEntryType';
  action: Scalars['String']['output'];
  actorId?: Maybe<Scalars['String']['output']>;
  actorName?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  id: Scalars['ID']['output'];
  metadata?: Maybe<Scalars['JSONObject']['output']>;
  summary: Scalars['String']['output'];
  targetId?: Maybe<Scalars['String']['output']>;
  targetType: Scalars['String']['output'];
};

export type PolicyAuditQueryInput = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type Pool = {
  __typename?: 'Pool';
  createdAt: Scalars['DateTimeISO']['output'];
  /** Number of non-archived machines currently in the pool. */
  currentSize: Scalars['Int']['output'];
  departmentId: Scalars['ID']['output'];
  draining: Scalars['Boolean']['output'];
  goldenImageId?: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  idleTimeoutMinutes?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  resetOnLogoff: Scalars['Boolean']['output'];
  sizeMax: Scalars['Int']['output'];
  sizeMin: Scalars['Int']['output'];
  templateId: Scalars['ID']['output'];
  type: PoolType;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type PoolResult = {
  __typename?: 'PoolResult';
  error?: Maybe<Scalars['String']['output']>;
  pool?: Maybe<Pool>;
  success: Scalars['Boolean']['output'];
};

export enum PoolType {
  NonPersistent = 'NON_PERSISTENT',
  Persistent = 'PERSISTENT'
}

export type ProcessControlResult = {
  __typename?: 'ProcessControlResult';
  error?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  pid?: Maybe<Scalars['Int']['output']>;
  processName?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type Query = {
  __typename?: 'Query';
  activeMigrations: Array<Machine>;
  /** Return active (non-terminal) resolutions for a machine */
  activeResolutionsForMachine: Array<RecommendationResolutionType>;
  /** Get all ISOs (available and unavailable) */
  allISOs: Array<Iso>;
  application?: Maybe<ApplicationType>;
  applications: Array<ApplicationType>;
  /** OS ids that can be auto-downloaded (Linux net/desktop images) */
  autoDownloadableOSes: Array<Scalars['String']['output']>;
  /** Get all available ISOs */
  availableISOs: Array<Iso>;
  backgroundHealthServiceStatus: BackgroundHealthServiceStatus;
  /** Get a single backup by its database ID */
  backup?: Maybe<Backup>;
  /** List backup schedules for a VM (or all if vmId omitted) */
  backupSchedules: ScheduleListResult;
  /** List all backups for a VM */
  backups: BackupListResult;
  captureDepartmentDhcpTraffic: DhcpTrafficCaptureType;
  /** Check for application updates on a VM */
  checkApplicationUpdates: ApplicationUpdates;
  /** Check if ISO is available for specific OS */
  checkISOStatus: IsoStatus;
  /** Check availability for multiple OS types */
  checkMultipleOSAvailability: Array<IsoAvailabilityMap>;
  /** Check resource optimization opportunities for a VM */
  checkResourceOptimization: ResourceOptimizationInfo;
  checkSetupStatus: DyummyType;
  /** Check overall system readiness */
  checkSystemReadiness: SystemReadiness;
  /** Check disk space status for a VM */
  checkVMDiskSpace: DiskSpaceInfo;
  /** Check Windows Defender status for a VM */
  checkWindowsDefender: WindowsDefenderStatus;
  /** Check Windows Updates status for a VM */
  checkWindowsUpdates: WindowsUpdateInfo;
  /** Get the current snapshot of a virtual machine */
  currentSnapshot?: Maybe<Snapshot>;
  currentUser?: Maybe<UserType>;
  department?: Maybe<DepartmentType>;
  departmentMembers: Array<DepartmentMemberType>;
  departmentNetworkConfig: DepartmentNetworkConfigType;
  departmentNetworkDiagnostics: DepartmentNetworkDiagnosticsType;
  departmentOverview: DepartmentOverviewType;
  departmentScripts: Array<ScriptType>;
  departmentSharedStorage: DepartmentSharedStorageType;
  departments: Array<DepartmentType>;
  dueMaintenanceTasks: Array<MaintenanceTask>;
  estimateBlueprintDensity: Array<NodeDensityEstimate>;
  featureFlags: Array<FeatureFlagType>;
  findDepartmentByName?: Maybe<DepartmentType>;
  /** Get fleet-wide summary of pending recommendations and reclaimable resources across accessible VMs */
  fleetRecommendationsSummary: FleetRecommendationsSummary;
  getAppSettings: AppSettings;
  getDepartmentFirewallRules?: Maybe<FirewallRuleSetType>;
  getEffectiveFirewallRules: EffectiveRuleSetType;
  getGraphics: Array<Gpu>;
  getLatestVMHealth?: Maybe<VmHealthSnapshotType>;
  /** Get supported OS types */
  getSupportedOSTypes: Array<Scalars['String']['output']>;
  getSystemResources: SystemResources;
  /** Get installed applications inventory for a VM */
  getVMApplicationInventory: ApplicationInventory;
  getVMFirewallRules?: Maybe<FirewallRuleSetType>;
  /** Get comprehensive health check status for a VM */
  getVMHealthStatus: HealthCheckStatus;
  /** Get automated recommendations for VM optimization, security, and maintenance based on system analysis. Returns up to 20 recommendations by default to prevent over-fetch. Use pagination for more results. */
  getVMRecommendations: Array<VmRecommendationType>;
  /** Get Windows Update history for a VM */
  getWindowsUpdateHistory: WindowsUpdateHistory;
  /** Get all pending recommendations across all VMs the user has access to */
  globalPendingRecommendations: Array<GlobalRecommendationType>;
  goldenImage?: Maybe<GoldenImage>;
  goldenImages: Array<GoldenImage>;
  gpuPoolTelemetry: GpuPoolTelemetry;
  graphicConnection?: Maybe<GraphicConfigurationType>;
  healthCheckQueueStats: QueueStatsType;
  healthQueueStatistics: QueueStatistics;
  identityGroupRoleMappings: Array<IdentityGroupRoleMappingType>;
  identityProvider?: Maybe<IdentityProviderType>;
  identityProviders: Array<IdentityProviderType>;
  identitySyncRuns: Array<IdentitySyncRunType>;
  /** Live status of an auto-download (poll this for progress; socket-independent). */
  isoDownloadStatus: IsoDownloadStatus;
  latestVMHealthSnapshot?: Maybe<VmHealthSnapshotType>;
  listInfinibayFilters: Array<LibvirtFilterInfoType>;
  /** List all installed packages on a virtual machine */
  listInstalledPackages: Array<PackageInfo>;
  machine?: Maybe<Machine>;
  /** List all snapshots for a virtual machine */
  machineSnapshots: SnapshotListResult;
  machineTemplate?: Maybe<MachineTemplateType>;
  machineTemplateCategories: Array<MachineTemplateCategoryType>;
  machineTemplateCategory?: Maybe<MachineTemplateCategoryType>;
  machineTemplates: Array<MachineTemplateType>;
  machines: Array<Machine>;
  maintenanceHistory: Array<MaintenanceHistory>;
  maintenanceStats: MaintenanceStats;
  maintenanceTask?: Maybe<MaintenanceTask>;
  maintenanceTasks: Array<MaintenanceTask>;
  myPermissions: EffectivePermissionsType;
  network: Network;
  networks: Array<Network>;
  node?: Maybe<NodeType>;
  nodeInventorySummary: NodeInventorySummary;
  nodes: Array<NodeType>;
  /** Get a specific plugin package by name */
  package?: Maybe<PackageType>;
  /** Get runtime status of all plugin packages */
  packageStatuses: Array<PackageStatusType>;
  /** List all installed plugin packages */
  packages: Array<PackageType>;
  pendingNodes: Array<PendingNodeType>;
  /** Get the count of pending (non-dismissed, non-snoozed) recommendations across all VMs */
  pendingRecommendationCount: Scalars['Int']['output'];
  permissionRegistry: PermissionRegistryType;
  policyAuditLog: Array<PolicyAuditEntryType>;
  pool?: Maybe<Pool>;
  pools: Array<Pool>;
  recentActivityEvents: Array<ActivityEvent>;
  /** Fetch a single resolution. Poll this query to track progress. */
  recommendationResolution?: Maybe<RecommendationResolutionType>;
  /** Return recent resolutions (any status) for a machine, newest first. Use to show run history — what was triggered, whether it succeeded/failed, and why. */
  resolutionHistoryForMachine: Array<RecommendationResolutionType>;
  role?: Maybe<RoleType>;
  roles: Array<RoleType>;
  /** Run a specific health check on a VM */
  runHealthCheck: GenericHealthCheckResponse;
  scheduledScript?: Maybe<ScheduledScriptType>;
  scheduledScripts: Array<ScheduledScriptType>;
  script?: Maybe<ScriptType>;
  scriptExecution?: Maybe<ScriptExecutionType>;
  scriptExecutions: Array<ScriptExecutionType>;
  scriptExecutionsFiltered: ScriptExecutionsResponseType;
  scripts: Array<ScriptType>;
  /** Search for available packages on a virtual machine */
  searchPackages: Array<PackageInfo>;
  setupStatus: SetupStatusType;
  /** Get current socket connection statistics for all VMs */
  socketConnectionStats?: Maybe<SocketConnectionStats>;
  systemDiagnostics: Array<SystemDiagnosticItemType>;
  user: UserType;
  userPermissionOverrides: Array<UserPermissionOverrideType>;
  users: Array<UserType>;
  validateFirewallRule: ValidationResultType;
  vmHealthCheckQueue: Array<VmHealthCheckQueueType>;
  vmHealthHistory: Array<VmHealthSnapshotType>;
  vmHealthStats: VmHealthStatsType;
  /** Get comprehensive diagnostics for VM socket connection issues */
  vmSocketDiagnostics: VmDiagnostics;
  vmUsers: Array<Scalars['String']['output']>;
};


export type QueryActiveResolutionsForMachineArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryApplicationArgs = {
  id: Scalars['String']['input'];
};


export type QueryBackupArgs = {
  id: Scalars['ID']['input'];
};


export type QueryBackupSchedulesArgs = {
  vmId?: InputMaybe<Scalars['String']['input']>;
};


export type QueryBackupsArgs = {
  vmId: Scalars['String']['input'];
};


export type QueryCaptureDepartmentDhcpTrafficArgs = {
  departmentId: Scalars['String']['input'];
  durationSeconds?: Scalars['Int']['input'];
};


export type QueryCheckApplicationUpdatesArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryCheckIsoStatusArgs = {
  os: Scalars['String']['input'];
};


export type QueryCheckMultipleOsAvailabilityArgs = {
  osList: Array<Scalars['String']['input']>;
};


export type QueryCheckResourceOptimizationArgs = {
  evaluationWindowDays?: InputMaybe<Scalars['Float']['input']>;
  vmId: Scalars['ID']['input'];
};


export type QueryCheckVmDiskSpaceArgs = {
  criticalThreshold?: InputMaybe<Scalars['Float']['input']>;
  vmId: Scalars['ID']['input'];
  warningThreshold?: InputMaybe<Scalars['Float']['input']>;
};


export type QueryCheckWindowsDefenderArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryCheckWindowsUpdatesArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryCurrentSnapshotArgs = {
  machineId: Scalars['String']['input'];
};


export type QueryDepartmentArgs = {
  id: Scalars['String']['input'];
};


export type QueryDepartmentMembersArgs = {
  departmentId: Scalars['String']['input'];
};


export type QueryDepartmentNetworkConfigArgs = {
  departmentId: Scalars['String']['input'];
};


export type QueryDepartmentNetworkDiagnosticsArgs = {
  departmentId: Scalars['String']['input'];
};


export type QueryDepartmentOverviewArgs = {
  departmentId: Scalars['String']['input'];
};


export type QueryDepartmentScriptsArgs = {
  departmentId: Scalars['ID']['input'];
};


export type QueryDepartmentSharedStorageArgs = {
  departmentId: Scalars['String']['input'];
};


export type QueryEstimateBlueprintDensityArgs = {
  input: BlueprintDensityInput;
};


export type QueryFindDepartmentByNameArgs = {
  name: Scalars['String']['input'];
};


export type QueryGetDepartmentFirewallRulesArgs = {
  departmentId: Scalars['ID']['input'];
};


export type QueryGetEffectiveFirewallRulesArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryGetLatestVmHealthArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryGetVmApplicationInventoryArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryGetVmFirewallRulesArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryGetVmHealthStatusArgs = {
  vmId: Scalars['ID']['input'];
};


export type QueryGetVmRecommendationsArgs = {
  filter?: InputMaybe<RecommendationFilterInput>;
  refresh?: InputMaybe<Scalars['Boolean']['input']>;
  vmId: Scalars['ID']['input'];
};


export type QueryGetWindowsUpdateHistoryArgs = {
  days?: InputMaybe<Scalars['Float']['input']>;
  vmId: Scalars['ID']['input'];
};


export type QueryGlobalPendingRecommendationsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryGoldenImageArgs = {
  id: Scalars['ID']['input'];
};


export type QueryGraphicConnectionArgs = {
  id: Scalars['String']['input'];
};


export type QueryIdentityGroupRoleMappingsArgs = {
  providerId: Scalars['ID']['input'];
};


export type QueryIdentityProviderArgs = {
  id: Scalars['ID']['input'];
};


export type QueryIdentitySyncRunsArgs = {
  providerId: Scalars['ID']['input'];
};


export type QueryIsoDownloadStatusArgs = {
  os: Scalars['String']['input'];
};


export type QueryLatestVmHealthSnapshotArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryListInstalledPackagesArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryMachineArgs = {
  id: Scalars['String']['input'];
};


export type QueryMachineSnapshotsArgs = {
  machineId: Scalars['String']['input'];
};


export type QueryMachineTemplateArgs = {
  id: Scalars['String']['input'];
};


export type QueryMachineTemplateCategoryArgs = {
  id: Scalars['String']['input'];
};


export type QueryMachineTemplatesArgs = {
  orderBy?: InputMaybe<MachineTemplateOrderBy>;
  pagination?: InputMaybe<PaginationInputType>;
};


export type QueryMachinesArgs = {
  orderBy?: InputMaybe<MachineOrderBy>;
  pagination?: InputMaybe<PaginationInputType>;
};


export type QueryMaintenanceHistoryArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: Scalars['ID']['input'];
  status?: InputMaybe<MaintenanceStatus>;
  taskType?: InputMaybe<MaintenanceTaskType>;
};


export type QueryMaintenanceStatsArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryMaintenanceTaskArgs = {
  id: Scalars['ID']['input'];
};


export type QueryMaintenanceTasksArgs = {
  machineId: Scalars['ID']['input'];
  status?: InputMaybe<Scalars['String']['input']>;
};


export type QueryNetworkArgs = {
  name: Scalars['String']['input'];
};


export type QueryNodeArgs = {
  id: Scalars['ID']['input'];
};


export type QueryPackageArgs = {
  name: Scalars['String']['input'];
};


export type QueryPolicyAuditLogArgs = {
  input?: InputMaybe<PolicyAuditQueryInput>;
};


export type QueryPoolArgs = {
  id: Scalars['ID']['input'];
};


export type QueryRecentActivityEventsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  resource?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRecommendationResolutionArgs = {
  id: Scalars['ID']['input'];
};


export type QueryResolutionHistoryForMachineArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: Scalars['ID']['input'];
};


export type QueryRoleArgs = {
  id: Scalars['String']['input'];
};


export type QueryRunHealthCheckArgs = {
  checkName: HealthCheckName;
  vmId: Scalars['ID']['input'];
};


export type QueryScheduledScriptArgs = {
  id: Scalars['ID']['input'];
};


export type QueryScheduledScriptsArgs = {
  filters?: InputMaybe<ScheduledScriptsFiltersInput>;
};


export type QueryScriptArgs = {
  id: Scalars['ID']['input'];
};


export type QueryScriptExecutionArgs = {
  id: Scalars['ID']['input'];
};


export type QueryScriptExecutionsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: Scalars['ID']['input'];
  status?: InputMaybe<ExecutionStatus>;
};


export type QueryScriptExecutionsFilteredArgs = {
  filters: ScriptExecutionsFiltersInput;
};


export type QueryScriptsArgs = {
  filters?: InputMaybe<ScriptFiltersInput>;
};


export type QuerySearchPackagesArgs = {
  machineId: Scalars['ID']['input'];
  query: Scalars['String']['input'];
};


export type QueryUserArgs = {
  id: Scalars['String']['input'];
};


export type QueryUserPermissionOverridesArgs = {
  userId: Scalars['String']['input'];
};


export type QueryUsersArgs = {
  orderBy?: InputMaybe<UserOrderByInputType>;
  pagination?: InputMaybe<PaginationInputType>;
};


export type QueryValidateFirewallRuleArgs = {
  input: CreateFirewallRuleInput;
};


export type QueryVmHealthCheckQueueArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId?: InputMaybe<Scalars['ID']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};


export type QueryVmHealthHistoryArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: Scalars['ID']['input'];
  offset?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryVmHealthStatsArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryVmSocketDiagnosticsArgs = {
  vmId: Scalars['String']['input'];
};


export type QueryVmUsersArgs = {
  machineId: Scalars['ID']['input'];
};

export type QueueStatistics = {
  __typename?: 'QueueStatistics';
  activeChecks: Scalars['Int']['output'];
  completedToday: Scalars['Int']['output'];
  failedToday: Scalars['Int']['output'];
  pendingTasks: Scalars['Int']['output'];
  totalQueues: Scalars['Int']['output'];
};

export type QueueStatsType = {
  __typename?: 'QueueStatsType';
  completed: Scalars['Int']['output'];
  failed: Scalars['Int']['output'];
  pending: Scalars['Int']['output'];
  retryScheduled: Scalars['Int']['output'];
  running: Scalars['Int']['output'];
  totalToday: Scalars['Int']['output'];
};

/** Filters for querying VM recommendations with specific criteria */
export type RecommendationFilterInput = {
  /** Only return recommendations created after this date/time */
  createdAfter?: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Only return recommendations created before this date/time */
  createdBefore?: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Maximum number of recommendations to return (for pagination, defaults to 20, max 100) */
  limit?: InputMaybe<Scalars['Float']['input']>;
  /** Filter by specific recommendation types (e.g., only security or storage recommendations) */
  types?: InputMaybe<Array<RecommendationType>>;
};

/** Auto-resolve execution for a VM recommendation */
export type RecommendationResolutionType = {
  __typename?: 'RecommendationResolutionType';
  /** Key identifying which resolver handler ran (e.g. install_updates, reboot) */
  actionKey: Scalars['String']['output'];
  completedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  params?: Maybe<Scalars['JSONObject']['output']>;
  /** 0-100 progress indicator */
  progress: Scalars['Int']['output'];
  progressMessage?: Maybe<Scalars['String']['output']>;
  recommendationId: Scalars['ID']['output'];
  result?: Maybe<Scalars['JSONObject']['output']>;
  startedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  status: ResolutionStatus;
  triggeredByUserId: Scalars['ID']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
};

/** Types of VM recommendations that can be generated by the system based on health checks and system analysis */
export enum RecommendationType {
  /** Generated when application updates, especially security updates, are available */
  AppUpdateAvailable = 'APP_UPDATE_AVAILABLE',
  /** Generated when Windows Defender antivirus or real-time protection is disabled */
  DefenderDisabled = 'DEFENDER_DISABLED',
  /** Generated when Windows Defender has detected active threats or quarantined items */
  DefenderThreat = 'DEFENDER_THREAT',
  /** Generated when disk space usage exceeds warning thresholds (typically 80-90%) */
  DiskSpaceLow = 'DISK_SPACE_LOW',
  /** Generated when specific applications are consuming excessive CPU resources */
  HighCpuApp = 'HIGH_CPU_APP',
  /** Generated when specific applications are consuming excessive memory resources */
  HighRamApp = 'HIGH_RAM_APP',
  /** Generated when critical or security Windows updates are available */
  OsUpdateAvailable = 'OS_UPDATE_AVAILABLE',
  /** Generated for miscellaneous recommendations that do not fit other categories */
  Other = 'OTHER',
  /** Generated when VM resources (CPU/RAM) are consistently underutilized over time */
  OverProvisioned = 'OVER_PROVISIONED',
  /** Generated when firewall rules are blocking ports that applications are trying to use */
  PortBlocked = 'PORT_BLOCKED',
  /** Generated when VM resources are consistently over-utilized and affecting performance */
  UnderProvisioned = 'UNDER_PROVISIONED'
}

/** Response from refreshing an access token */
export type RefreshAuthResponse = {
  __typename?: 'RefreshAuthResponse';
  /** Access token lifetime in seconds */
  expiresIn: Scalars['Int']['output'];
  /** Rotated refresh token to use for the next refresh */
  refreshToken: Scalars['String']['output'];
  token: Scalars['String']['output'];
};

export type RemoveRolePermissionInput = {
  permission?: Scalars['String']['input'];
  roleId?: Scalars['ID']['input'];
};

/** Lifecycle state of an auto-resolve execution for a VM recommendation */
export enum ResolutionStatus {
  Cancelled = 'CANCELLED',
  Failed = 'FAILED',
  Pending = 'PENDING',
  RequiresReboot = 'REQUIRES_REBOOT',
  Running = 'RUNNING',
  Succeeded = 'SUCCEEDED'
}

/** Parameters for resolveRecommendation. Pass confirmed=true for destructive actions. */
export type ResolveRecommendationParamsInput = {
  /** User confirmation for destructive actions (reboot, install updates) */
  confirmed?: InputMaybe<Scalars['Boolean']['input']>;
  /** Specific package names to update (defaults to all) */
  packages?: InputMaybe<Array<Scalars['String']['input']>>;
  /** When to run the action (for schedule_reboot) */
  scheduledAt?: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Filter to security updates only */
  securityOnly?: InputMaybe<Scalars['Boolean']['input']>;
};

export type ResourceOptimizationInfo = {
  __typename?: 'ResourceOptimizationInfo';
  error?: Maybe<Scalars['String']['output']>;
  evaluationWindowDays?: Maybe<Scalars['Float']['output']>;
  overallStatus: HealthCheckSeverity;
  recommendations: Array<ResourceRecommendation>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type ResourceRecommendation = {
  __typename?: 'ResourceRecommendation';
  currentValue: Scalars['Float']['output'];
  potentialSavingsPercent?: Maybe<Scalars['Float']['output']>;
  reason: Scalars['String']['output'];
  recommendedValue: Scalars['Float']['output'];
  resource: Scalars['String']['output'];
  unit: Scalars['String']['output'];
};

export type RestoreBackupInput = {
  allowInPlaceSnapshotRevert?: InputMaybe<Scalars['Boolean']['input']>;
  backupId: Scalars['String']['input'];
  diskPaths: Array<Scalars['String']['input']>;
  overwriteExisting?: InputMaybe<Scalars['Boolean']['input']>;
  vmId: Scalars['String']['input'];
};

export type RestoreSnapshotInput = {
  machineId: Scalars['String']['input'];
  snapshotName: Scalars['String']['input'];
};

export type RoleType = {
  __typename?: 'RoleType';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  isSystem: Scalars['Boolean']['output'];
  key: Scalars['String']['output'];
  name: Scalars['String']['output'];
  permissions: Array<PermissionGrantType>;
  priority: Scalars['Int']['output'];
  userCount: Scalars['Int']['output'];
};

/** Action to take on matched traffic */
export enum RuleAction {
  Accept = 'ACCEPT',
  Drop = 'DROP',
  Reject = 'REJECT'
}

export type RuleConflictType = {
  __typename?: 'RuleConflictType';
  affectedRules: Array<FirewallRuleType>;
  message: Scalars['String']['output'];
  type: ConflictType;
};

/** Direction of network traffic */
export enum RuleDirection {
  In = 'IN',
  Inout = 'INOUT',
  Out = 'OUT'
}

/** Type of firewall rule set (Department or VM) */
export enum RuleSetType {
  Department = 'DEPARTMENT',
  Vm = 'VM'
}

export type ScheduleListResult = {
  __typename?: 'ScheduleListResult';
  message: Scalars['String']['output'];
  schedules: Array<BackupSchedule>;
  success: Scalars['Boolean']['output'];
};

export type ScheduleScriptInput = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  inputValues: Scalars['JSON']['input'];
  machineIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  maxExecutions?: InputMaybe<Scalars['Int']['input']>;
  repeatIntervalMinutes?: InputMaybe<Scalars['Int']['input']>;
  runAs?: InputMaybe<Scalars['String']['input']>;
  scheduleType: ScheduleType;
  scheduledFor?: InputMaybe<Scalars['DateTimeISO']['input']>;
  scriptId: Scalars['ID']['input'];
};

export type ScheduleScriptResponseType = {
  __typename?: 'ScheduleScriptResponseType';
  error?: Maybe<Scalars['String']['output']>;
  executionIds?: Maybe<Array<Scalars['ID']['output']>>;
  executions?: Maybe<Array<ScheduledScriptType>>;
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  warnings?: Maybe<Array<Scalars['String']['output']>>;
};

/** Script schedule type */
export enum ScheduleType {
  Immediate = 'IMMEDIATE',
  OneTime = 'ONE_TIME',
  Periodic = 'PERIODIC'
}

export type ScheduledScriptType = {
  __typename?: 'ScheduledScriptType';
  completedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error?: Maybe<Scalars['String']['output']>;
  executedAs?: Maybe<Scalars['String']['output']>;
  executionCount: Scalars['Int']['output'];
  executionType: ExecutionType;
  exitCode?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  inputValues: Scalars['JSON']['output'];
  isActive: Scalars['Boolean']['output'];
  lastExecutedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  machine: MachineType;
  maxExecutions?: Maybe<Scalars['Int']['output']>;
  nextExecutionAt?: Maybe<Scalars['DateTimeISO']['output']>;
  repeatIntervalMinutes?: Maybe<Scalars['Int']['output']>;
  scheduleType: ScheduleType;
  scheduledFor?: Maybe<Scalars['DateTimeISO']['output']>;
  script: ScriptType;
  startedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  status: ExecutionStatus;
  stderr?: Maybe<Scalars['String']['output']>;
  stdout?: Maybe<Scalars['String']['output']>;
  triggeredBy?: Maybe<UserType>;
};

export type ScheduledScriptsFiltersInput = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId?: InputMaybe<Scalars['ID']['input']>;
  scheduleType?: InputMaybe<ScheduleType>;
  scriptId?: InputMaybe<Scalars['ID']['input']>;
  status?: InputMaybe<Array<ExecutionStatus>>;
};

export type ScriptExecutionResponseType = {
  __typename?: 'ScriptExecutionResponseType';
  error?: Maybe<Scalars['String']['output']>;
  execution?: Maybe<ScriptExecutionType>;
  message?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type ScriptExecutionType = {
  __typename?: 'ScriptExecutionType';
  completedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error?: Maybe<Scalars['String']['output']>;
  executedAs?: Maybe<Scalars['String']['output']>;
  executionCount: Scalars['Int']['output'];
  executionType: ExecutionType;
  exitCode?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  inputValues: Scalars['JSON']['output'];
  lastExecutedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  machine: MachineType;
  maxExecutions?: Maybe<Scalars['Int']['output']>;
  repeatIntervalMinutes?: Maybe<Scalars['Int']['output']>;
  scheduledFor?: Maybe<Scalars['DateTimeISO']['output']>;
  script: ScriptType;
  startedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  status: ExecutionStatus;
  stderr?: Maybe<Scalars['String']['output']>;
  stdout?: Maybe<Scalars['String']['output']>;
  triggeredBy?: Maybe<UserType>;
};

export type ScriptExecutionsFiltersInput = {
  departmentId?: InputMaybe<Scalars['ID']['input']>;
  endDate?: InputMaybe<Scalars['DateTimeISO']['input']>;
  executionType?: InputMaybe<ExecutionType>;
  limit?: Scalars['Int']['input'];
  machineId?: InputMaybe<Scalars['ID']['input']>;
  offset?: Scalars['Int']['input'];
  scriptId?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['DateTimeISO']['input']>;
  status?: InputMaybe<ExecutionStatus>;
};

export type ScriptExecutionsResponseType = {
  __typename?: 'ScriptExecutionsResponseType';
  executions: Array<ScriptExecutionType>;
  hasMore: Scalars['Boolean']['output'];
  limit: Scalars['Int']['output'];
  offset: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type ScriptFiltersInput = {
  category?: InputMaybe<Scalars['String']['input']>;
  os?: InputMaybe<Os>;
  search?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

/** Script file format */
export enum ScriptFormat {
  Json = 'JSON',
  Yaml = 'YAML'
}

export type ScriptInputType = {
  __typename?: 'ScriptInputType';
  default?: Maybe<Scalars['JSON']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  label: Scalars['String']['output'];
  name: Scalars['String']['output'];
  options?: Maybe<Array<InputOptionType>>;
  required: Scalars['Boolean']['output'];
  type: Scalars['String']['output'];
  validation?: Maybe<Scalars['JSON']['output']>;
};

export type ScriptResponseType = {
  __typename?: 'ScriptResponseType';
  error?: Maybe<Scalars['String']['output']>;
  message?: Maybe<Scalars['String']['output']>;
  script?: Maybe<ScriptType>;
  success: Scalars['Boolean']['output'];
};

export type ScriptType = {
  __typename?: 'ScriptType';
  category?: Maybe<Scalars['String']['output']>;
  content?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  createdBy?: Maybe<UserType>;
  departmentCount?: Maybe<Scalars['Int']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  executionCount?: Maybe<Scalars['Int']['output']>;
  fileName: Scalars['String']['output'];
  hasInputs: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  inputCount: Scalars['Int']['output'];
  isSystem: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  os: Array<Os>;
  parsedInputs: Array<ScriptInputType>;
  shell: ShellType;
  tags: Array<Scalars['String']['output']>;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type SelfHealResultType = {
  __typename?: 'SelfHealResultType';
  fixedCount: Scalars['Int']['output'];
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type SetDepartmentMemberInput = {
  departmentId?: Scalars['String']['input'];
  role?: DepartmentRole;
  userId?: Scalars['String']['input'];
};

export type SetRolePermissionInput = {
  permission?: Scalars['String']['input'];
  roleId?: Scalars['ID']['input'];
  scope?: InputMaybe<PermissionScope>;
};

export type SetUserPermissionOverrideInput = {
  effect?: InputMaybe<GrantEffect>;
  permission?: Scalars['String']['input'];
  scope?: InputMaybe<PermissionScope>;
  userId?: Scalars['ID']['input'];
};

export type SetupStatusType = {
  __typename?: 'SetupStatusType';
  completed: Scalars['Boolean']['output'];
  devModeAdmin: Scalars['Boolean']['output'];
  phase: Scalars['String']['output'];
  steps: Array<SetupStepType>;
};

export type SetupStepType = {
  __typename?: 'SetupStepType';
  done: Scalars['Boolean']['output'];
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
};

export type SharedStorageEntryType = {
  __typename?: 'SharedStorageEntryType';
  isDirectory: Scalars['Boolean']['output'];
  modifiedAt: Scalars['Timestamp']['output'];
  name: Scalars['String']['output'];
  sizeBytes: Scalars['Float']['output'];
};

/** Shell type for script execution */
export enum ShellType {
  Bash = 'BASH',
  Cmd = 'CMD',
  Powershell = 'POWERSHELL',
  Sh = 'SH'
}

export type Snapshot = {
  __typename?: 'Snapshot';
  createdAt: Scalars['DateTimeISO']['output'];
  description?: Maybe<Scalars['String']['output']>;
  hasMetadata: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  isCurrent: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  parentId?: Maybe<Scalars['String']['output']>;
  state: Scalars['String']['output'];
  vmId: Scalars['String']['output'];
  vmName: Scalars['String']['output'];
};

export type SnapshotListResult = {
  __typename?: 'SnapshotListResult';
  message: Scalars['String']['output'];
  snapshots: Array<Snapshot>;
  success: Scalars['Boolean']['output'];
};

export type SnapshotResult = {
  __typename?: 'SnapshotResult';
  message: Scalars['String']['output'];
  snapshot?: Maybe<Snapshot>;
  success: Scalars['Boolean']['output'];
};

/** Result of snoozing recommendation(s) */
export type SnoozeRecommendationResult = {
  __typename?: 'SnoozeRecommendationResult';
  /** Error message if operation failed */
  error?: Maybe<Scalars['String']['output']>;
  /** Number of recommendations snoozed */
  snoozedCount?: Maybe<Scalars['Float']['output']>;
  /** When the snooze period ends */
  snoozedUntil?: Maybe<Scalars['DateTimeISO']['output']>;
  /** Whether the operation succeeded */
  success: Scalars['Boolean']['output'];
};

export type SocketConnectionStats = {
  __typename?: 'SocketConnectionStats';
  activeConnections?: Maybe<Scalars['Float']['output']>;
  connections?: Maybe<Array<VmConnectionInfo>>;
  isConnected?: Maybe<Scalars['Boolean']['output']>;
  lastMessageTime?: Maybe<Scalars['String']['output']>;
  reconnectAttempts?: Maybe<Scalars['Float']['output']>;
  totalConnections?: Maybe<Scalars['Float']['output']>;
};

export type Subscription = {
  __typename?: 'Subscription';
  systemMetricsUpdated: SystemMetrics;
};


export type SubscriptionSystemMetricsUpdatedArgs = {
  machineId?: InputMaybe<Scalars['String']['input']>;
};

export type SuccessType = {
  __typename?: 'SuccessType';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type SyncResultType = {
  __typename?: 'SyncResultType';
  errors: Array<Scalars['String']['output']>;
  filtersCreated: Scalars['Int']['output'];
  filtersUpdated: Scalars['Int']['output'];
  success: Scalars['Boolean']['output'];
  vmsUpdated: Scalars['Int']['output'];
};

export type SystemDiagnosticItemType = {
  __typename?: 'SystemDiagnosticItemType';
  autoFixable: Scalars['Boolean']['output'];
  category: Scalars['String']['output'];
  description: Scalars['String']['output'];
  fixAction: Scalars['String']['output'];
  fixLabel: Scalars['String']['output'];
  href?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  severity: Scalars['String']['output'];
  targetId?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
};

export type SystemMetrics = {
  __typename?: 'SystemMetrics';
  availableMemoryKB: Scalars['Float']['output'];
  cpuCoresUsage: Array<Scalars['Float']['output']>;
  cpuTemperature?: Maybe<Scalars['Float']['output']>;
  cpuUsagePercent: Scalars['Float']['output'];
  diskIOStats: Scalars['JSONObject']['output'];
  diskUsageStats: Scalars['JSONObject']['output'];
  id: Scalars['ID']['output'];
  loadAverage?: Maybe<Scalars['JSONObject']['output']>;
  machineId: Scalars['String']['output'];
  networkStats: Scalars['JSONObject']['output'];
  swapTotalKB?: Maybe<Scalars['Float']['output']>;
  swapUsedKB?: Maybe<Scalars['Float']['output']>;
  timestamp: Scalars['DateTimeISO']['output'];
  totalMemoryKB: Scalars['Float']['output'];
  uptime: Scalars['Float']['output'];
  usedMemoryKB: Scalars['Float']['output'];
};

export type SystemReadiness = {
  __typename?: 'SystemReadiness';
  availableOS: Array<Scalars['String']['output']>;
  missingOS: Array<Scalars['String']['output']>;
  ready: Scalars['Boolean']['output'];
};

export type SystemResourceCpu = {
  __typename?: 'SystemResourceCPU';
  available: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
  usagePercent?: Maybe<Scalars['Float']['output']>;
};

export type SystemResourceDisk = {
  __typename?: 'SystemResourceDisk';
  available: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
  used: Scalars['Float']['output'];
};

export type SystemResourceMemory = {
  __typename?: 'SystemResourceMemory';
  available: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
};

export type SystemResources = {
  __typename?: 'SystemResources';
  cpu: SystemResourceCpu;
  disk: SystemResourceDisk;
  memory: SystemResourceMemory;
};

export type TemplateApplicationInput = {
  applicationId?: Scalars['ID']['input'];
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
};

export type TemplateScriptInput = {
  inputValues?: InputMaybe<Scalars['JSONObject']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  scriptId?: Scalars['ID']['input'];
};

export type UpdateDepartmentFirewallPolicyInput = {
  firewallCustomRules?: InputMaybe<Scalars['JSON']['input']>;
  firewallDefaultConfig?: Scalars['String']['input'];
  firewallPolicy?: FirewallPolicy;
};

export type UpdateDepartmentNameInput = {
  id?: Scalars['ID']['input'];
  name?: Scalars['String']['input'];
};

export type UpdateDepartmentNetworkInput = {
  dnsServers?: InputMaybe<Array<Scalars['String']['input']>>;
  id?: Scalars['ID']['input'];
  ntpServers?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateDepartmentNetworkPoliciesInput = {
  airGappedEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  privateDnsDomain?: InputMaybe<Scalars['String']['input']>;
  privateDnsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  vmIsolationEnabled?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateDepartmentSettingsInput = {
  autoSleepEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  autoSleepIdleMinutes?: InputMaybe<Scalars['Int']['input']>;
  departmentId?: Scalars['ID']['input'];
  maxDesktops?: InputMaybe<Scalars['Int']['input']>;
  maxRamGB?: InputMaybe<Scalars['Int']['input']>;
  maxStorageGB?: InputMaybe<Scalars['Int']['input']>;
  maxVcpus?: InputMaybe<Scalars['Int']['input']>;
  maxVramGB?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateDepartmentSharedStorageInput = {
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  quotaGB?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateFirewallRuleInput = {
  action?: InputMaybe<RuleAction>;
  connectionState?: InputMaybe<Scalars['JSONObject']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  direction?: InputMaybe<RuleDirection>;
  dstIpAddr?: InputMaybe<Scalars['String']['input']>;
  dstIpMask?: InputMaybe<Scalars['String']['input']>;
  dstPortEnd?: InputMaybe<Scalars['Int']['input']>;
  dstPortStart?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  overridesDept?: InputMaybe<Scalars['Boolean']['input']>;
  priority?: InputMaybe<Scalars['Int']['input']>;
  protocol?: InputMaybe<Scalars['String']['input']>;
  srcIpAddr?: InputMaybe<Scalars['String']['input']>;
  srcIpMask?: InputMaybe<Scalars['String']['input']>;
  srcPortEnd?: InputMaybe<Scalars['Int']['input']>;
  srcPortStart?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateIdentityProviderInput = {
  attributes?: InputMaybe<Scalars['JSONObject']['input']>;
  baseDn?: InputMaybe<Scalars['String']['input']>;
  bindDn?: InputMaybe<Scalars['String']['input']>;
  bindPassword?: InputMaybe<Scalars['String']['input']>;
  domain?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  groupFilter?: InputMaybe<Scalars['String']['input']>;
  host?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  port?: InputMaybe<Scalars['Float']['input']>;
  providerType?: InputMaybe<IdentityProviderKind>;
  tlsCa?: InputMaybe<Scalars['String']['input']>;
  tlsInsecureSkipVerify?: InputMaybe<Scalars['Boolean']['input']>;
  useTls?: InputMaybe<Scalars['Boolean']['input']>;
  userFilter?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMachineHardwareInput = {
  /** New number of CPU cores */
  cpuCores?: InputMaybe<Scalars['Int']['input']>;
  /** New GPU PCI address (e.g., 0000:01:00.0). Set to null to remove GPU. */
  gpuPciAddress?: InputMaybe<Scalars['String']['input']>;
  id?: Scalars['ID']['input'];
  /** New RAM in GB */
  ramGB?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateMachineNameInput = {
  id?: Scalars['ID']['input'];
  /** New name for the machine */
  name?: Scalars['String']['input'];
};

export type UpdateMachineUserInput = {
  id?: Scalars['ID']['input'];
  /** User ID to assign to the machine. Set to null to unassign. */
  userId?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMaintenanceTaskInput = {
  cronSchedule?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  isEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  isRecurring?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  parameters?: InputMaybe<Scalars['JSONObject']['input']>;
  runAt?: InputMaybe<Scalars['DateTimeISO']['input']>;
};

export type UpdatePoolInput = {
  draining?: InputMaybe<Scalars['Boolean']['input']>;
  idleTimeoutMinutes?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  resetOnLogoff?: InputMaybe<Scalars['Boolean']['input']>;
  sizeMax?: InputMaybe<Scalars['Int']['input']>;
  sizeMin?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateRoleInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  id?: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateScheduleInput = {
  compression?: InputMaybe<BackupCompression>;
  cronExpression?: InputMaybe<Scalars['String']['input']>;
  destinationDir?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  retentionCount?: InputMaybe<Scalars['Float']['input']>;
  type?: InputMaybe<BackupType>;
};

export type UpdateScheduledScriptInput = {
  executionId: Scalars['ID']['input'];
  inputValues?: InputMaybe<Scalars['JSON']['input']>;
  maxExecutions?: InputMaybe<Scalars['Int']['input']>;
  repeatIntervalMinutes?: InputMaybe<Scalars['Int']['input']>;
  runAs?: InputMaybe<Scalars['String']['input']>;
  scheduledFor?: InputMaybe<Scalars['DateTimeISO']['input']>;
};

export type UpdateScriptInput = {
  category?: InputMaybe<Scalars['String']['input']>;
  content?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateUserInputType = {
  /** User avatar image path */
  avatar?: InputMaybe<Scalars['String']['input']>;
  /** Current password required when updating password */
  currentPassword?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  password?: InputMaybe<Scalars['String']['input']>;
  passwordConfirmation?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<UserRole>;
};

export type UpsertIdentityGroupRoleMappingInput = {
  groupDn?: Scalars['String']['input'];
  groupName?: InputMaybe<Scalars['String']['input']>;
  providerId?: Scalars['ID']['input'];
  role?: UserRole;
};

/** The field to order users by */
export enum UserOrderByField {
  CreatedAt = 'CREATED_AT',
  Email = 'EMAIL',
  FirstName = 'FIRST_NAME',
  Id = 'ID',
  LastName = 'LAST_NAME',
  Role = 'ROLE',
  UpdatedAt = 'UPDATED_AT'
}

export type UserOrderByInputType = {
  direction?: InputMaybe<OrderByDirection>;
  fieldName?: InputMaybe<UserOrderByField>;
};

export type UserPermissionOverrideType = {
  __typename?: 'UserPermissionOverrideType';
  effect: GrantEffect;
  id: Scalars['ID']['output'];
  permission: Scalars['String']['output'];
  scope: PermissionScope;
  userId: Scalars['String']['output'];
};

/** The basic roles of users */
export enum UserRole {
  Admin = 'ADMIN',
  SuperAdmin = 'SUPER_ADMIN',
  User = 'USER'
}

/** User model */
export type UserType = {
  __typename?: 'UserType';
  /** User avatar image path */
  avatar?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  email: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
  /** User namespace for real-time events */
  namespace?: Maybe<Scalars['String']['output']>;
  role: Scalars['String']['output'];
  /** Assigned role id (custom or system preset); null falls back to the `role` enum tier */
  roleId?: Maybe<Scalars['ID']['output']>;
};

export type VmHealthCheckQueueType = {
  __typename?: 'VMHealthCheckQueueType';
  attempts: Scalars['Int']['output'];
  checkType: Scalars['String']['output'];
  completedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error?: Maybe<Scalars['String']['output']>;
  executedAt?: Maybe<Scalars['DateTimeISO']['output']>;
  executionTimeMs?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  maxAttempts: Scalars['Int']['output'];
  payload?: Maybe<Scalars['JSONObject']['output']>;
  priority: Scalars['String']['output'];
  result?: Maybe<Scalars['JSONObject']['output']>;
  scheduledFor: Scalars['DateTimeISO']['output'];
  status: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type VmHealthSnapshotType = {
  __typename?: 'VMHealthSnapshotType';
  applicationInventory?: Maybe<Scalars['JSONObject']['output']>;
  checksCompleted: Scalars['Int']['output'];
  checksFailed: Scalars['Int']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  customCheckResults?: Maybe<Scalars['JSONObject']['output']>;
  defenderStatus?: Maybe<Scalars['JSONObject']['output']>;
  diskSpaceInfo?: Maybe<Scalars['JSONObject']['output']>;
  errorSummary?: Maybe<Scalars['String']['output']>;
  executionTimeMs?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  osType?: Maybe<Scalars['String']['output']>;
  overallStatus: Scalars['String']['output'];
  resourceOptInfo?: Maybe<Scalars['JSONObject']['output']>;
  snapshotDate: Scalars['DateTimeISO']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  windowsUpdateInfo?: Maybe<Scalars['JSONObject']['output']>;
};

export type VmHealthStatsType = {
  __typename?: 'VMHealthStatsType';
  errorSnapshots: Scalars['Int']['output'];
  healthySnapshots: Scalars['Int']['output'];
  lastHealthCheck?: Maybe<Scalars['DateTimeISO']['output']>;
  lastHealthStatus?: Maybe<Scalars['String']['output']>;
  totalSnapshots: Scalars['Int']['output'];
  warningSnapshots: Scalars['Int']['output'];
};

/** Represents an automated recommendation for VM optimization, security, or maintenance */
export type VmRecommendationType = {
  __typename?: 'VMRecommendationType';
  /** Suggested action to address the recommendation */
  actionText: Scalars['String']['output'];
  /** Timestamp when this recommendation was generated */
  createdAt: Scalars['DateTimeISO']['output'];
  /** Additional structured data specific to this recommendation type (metrics, thresholds, affected resources) */
  data?: Maybe<Scalars['JSONObject']['output']>;
  /** Unique identifier for the recommendation */
  id: Scalars['ID']['output'];
  /** ID of the VM this recommendation applies to */
  machineId: Scalars['ID']['output'];
  /** ID of the health snapshot that generated this recommendation, if applicable */
  snapshotId?: Maybe<Scalars['ID']['output']>;
  /** Human-readable description of the issue or opportunity identified */
  text: Scalars['String']['output'];
  /** Category of recommendation (storage, performance, security, etc.) */
  type: RecommendationType;
};

export type ValidationResultType = {
  __typename?: 'ValidationResultType';
  conflicts: Array<RuleConflictType>;
  isValid: Scalars['Boolean']['output'];
  warnings: Array<Scalars['String']['output']>;
};

export type VmConnectionInfo = {
  __typename?: 'VmConnectionInfo';
  isConnected: Scalars['Boolean']['output'];
  /** Keep-alive heartbeat metrics */
  keepAlive?: Maybe<KeepAliveMetrics>;
  lastMessageTime: Scalars['String']['output'];
  reconnectAttempts: Scalars['Float']['output'];
  vmId: Scalars['String']['output'];
};

export type VmDiagnostics = {
  __typename?: 'VmDiagnostics';
  connectionStats?: Maybe<VmConnectionInfo>;
  diagnostics: Array<Scalars['String']['output']>;
  infiniService: InfiniServiceStatus;
  manualCommands: Array<Scalars['String']['output']>;
  recommendations: Array<Scalars['String']['output']>;
  timestamp: Scalars['String']['output'];
  vmId: Scalars['String']['output'];
  vmName: Scalars['String']['output'];
  vmStatus: Scalars['String']['output'];
};

export type WindowsDefenderStatus = {
  __typename?: 'WindowsDefenderStatus';
  antispywareEnabled: Scalars['Boolean']['output'];
  antivirusEnabled: Scalars['Boolean']['output'];
  antivirusSignatureLastUpdated: Scalars['DateTimeISO']['output'];
  antivirusSignatureVersion: Scalars['String']['output'];
  error?: Maybe<Scalars['String']['output']>;
  lastFullScanTime?: Maybe<Scalars['DateTimeISO']['output']>;
  lastQuickScanTime?: Maybe<Scalars['DateTimeISO']['output']>;
  overallStatus: HealthCheckSeverity;
  realTimeProtectionEnabled: Scalars['Boolean']['output'];
  success: Scalars['Boolean']['output'];
  threatsDetected: Scalars['Int']['output'];
  threatsQuarantined: Scalars['Int']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type WindowsUpdateHistory = {
  __typename?: 'WindowsUpdateHistory';
  daysIncluded?: Maybe<Scalars['Float']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  totalCount: Scalars['Int']['output'];
  updates: Array<WindowsUpdateHistoryItem>;
  vmId: Scalars['ID']['output'];
};

export type WindowsUpdateHistoryItem = {
  __typename?: 'WindowsUpdateHistoryItem';
  description?: Maybe<Scalars['String']['output']>;
  installDate: Scalars['DateTimeISO']['output'];
  kbArticle?: Maybe<Scalars['String']['output']>;
  resultCode?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
  title: Scalars['String']['output'];
};

export type WindowsUpdateInfo = {
  __typename?: 'WindowsUpdateInfo';
  criticalUpdatesCount: Scalars['Int']['output'];
  error?: Maybe<Scalars['String']['output']>;
  lastCheckTime?: Maybe<Scalars['DateTimeISO']['output']>;
  lastInstallTime?: Maybe<Scalars['DateTimeISO']['output']>;
  pendingUpdates: Array<WindowsUpdateItem>;
  pendingUpdatesCount: Scalars['Int']['output'];
  securityUpdatesCount: Scalars['Int']['output'];
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type WindowsUpdateItem = {
  __typename?: 'WindowsUpdateItem';
  description?: Maybe<Scalars['String']['output']>;
  kbArticle?: Maybe<Scalars['String']['output']>;
  severity: Scalars['String']['output'];
  sizeInMB: Scalars['Float']['output'];
  title: Scalars['String']['output'];
};
