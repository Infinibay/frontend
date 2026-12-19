import { gql } from '@apollo/client';
import * as ApolloReactCommon from '@apollo/client/react';
import * as ApolloReactHooks from '@apollo/client/react';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
const defaultOptions = {} as const;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** A date-time string at UTC, such as 2007-12-03T10:15:30Z, compliant with the `date-time` format outlined in section 5.6 of the RFC 3339 profile of the ISO 8601 standard for representation of dates and times using the Gregorian calendar.This scalar is serialized to a string in ISO 8601 format and parsed from a string in ISO 8601 format. */
  DateTimeISO: { input: string; output: string; }
  /** The `JSON` scalar type represents JSON values as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSON: { input: any; output: any; }
  /** The `JSONObject` scalar type represents JSON objects as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSONObject: { input: { [key: string]: any }; output: { [key: string]: any }; }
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
  hostPort: Scalars['Int']['input'];
  label: InputMaybe<Scalars['String']['input']>;
  machineId: InputMaybe<Scalars['String']['input']>;
  protocol: InputMaybe<Scalars['String']['input']>;
  targetIp: Scalars['String']['input'];
  targetPort: Scalars['Int']['input'];
};

export type AddDepartmentVpnPeerResultType = {
  __typename?: 'AddDepartmentVpnPeerResultType';
  clientConfig: Scalars['String']['output'];
  peer: DepartmentVpnPeerType;
};

export type AppSettings = {
  __typename?: 'AppSettings';
  accent2Color: Maybe<Scalars['String']['output']>;
  accent3Color: Maybe<Scalars['String']['output']>;
  accentColor: Maybe<Scalars['String']['output']>;
  brandName: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  id: Scalars['ID']['output'];
  interfaceSize: Scalars['String']['output'];
  logoUrl: Maybe<Scalars['String']['output']>;
  theme: Scalars['String']['output'];
  themePreset: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['DateTimeISO']['output'];
  wallpaper: Scalars['String']['output'];
};

export type AppSettingsInput = {
  accent2Color: InputMaybe<Scalars['String']['input']>;
  accent3Color: InputMaybe<Scalars['String']['input']>;
  accentColor: InputMaybe<Scalars['String']['input']>;
  brandName: InputMaybe<Scalars['String']['input']>;
  interfaceSize: InputMaybe<Scalars['String']['input']>;
  logoUrl: InputMaybe<Scalars['String']['input']>;
  theme: InputMaybe<Scalars['String']['input']>;
  themePreset: InputMaybe<Scalars['String']['input']>;
  wallpaper: InputMaybe<Scalars['String']['input']>;
};

export type ApplicationInfo = {
  __typename?: 'ApplicationInfo';
  installDate: Maybe<Scalars['DateTimeISO']['output']>;
  installLocation: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  publisher: Maybe<Scalars['String']['output']>;
  sizeInMB: Maybe<Scalars['Float']['output']>;
  version: Maybe<Scalars['String']['output']>;
};

export type ApplicationInventory = {
  __typename?: 'ApplicationInventory';
  applications: Array<ApplicationInfo>;
  error: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  totalCount: Scalars['Int']['output'];
  vmId: Scalars['ID']['output'];
};

export type ApplicationType = {
  __typename?: 'ApplicationType';
  createdAt: Scalars['DateTimeISO']['output'];
  description: Maybe<Scalars['String']['output']>;
  icon: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  installCommand: Scalars['JSONObject']['output'];
  name: Scalars['String']['output'];
  os: Array<Scalars['String']['output']>;
  parameters: Maybe<Scalars['JSONObject']['output']>;
};

export type ApplicationUpdateInfo = {
  __typename?: 'ApplicationUpdateInfo';
  applicationName: Scalars['String']['output'];
  availableVersion: Scalars['String']['output'];
  canUpdate: Scalars['Boolean']['output'];
  currentVersion: Scalars['String']['output'];
  downloadUrl: Maybe<Scalars['String']['output']>;
  installDate: Maybe<Scalars['DateTimeISO']['output']>;
  installLocation: Maybe<Scalars['String']['output']>;
  installType: Maybe<Scalars['String']['output']>;
  isSecurityUpdate: Scalars['Boolean']['output'];
  lastUpdateCheck: Maybe<Scalars['DateTimeISO']['output']>;
  registryKey: Maybe<Scalars['String']['output']>;
  releaseDate: Maybe<Scalars['DateTimeISO']['output']>;
  sizeInMB: Maybe<Scalars['Float']['output']>;
  updateSizeBytes: Maybe<Scalars['Float']['output']>;
  updateSource: Maybe<Scalars['String']['output']>;
  updateType: Maybe<Scalars['String']['output']>;
  vendor: Maybe<Scalars['String']['output']>;
};

export type ApplicationUpdates = {
  __typename?: 'ApplicationUpdates';
  availableUpdates: Array<ApplicationUpdateInfo>;
  error: Maybe<Scalars['String']['output']>;
  executionTimeMs: Maybe<Scalars['Int']['output']>;
  microsoftStoreUpdatesCount: Maybe<Scalars['Int']['output']>;
  success: Scalars['Boolean']['output'];
  summary: Maybe<Scalars['String']['output']>;
  timestamp: Scalars['DateTimeISO']['output'];
  totalUpdatesCount: Scalars['Int']['output'];
  vmId: Scalars['ID']['output'];
  windowsUpdatesCount: Maybe<Scalars['Int']['output']>;
};

export type AssignUserRoleInput = {
  roleId: Scalars['ID']['input'];
  userId: Scalars['ID']['input'];
};

export type BackgroundHealthServiceStatus = {
  __typename?: 'BackgroundHealthServiceStatus';
  activeQueues: Scalars['Int']['output'];
  cronActive: Scalars['Boolean']['output'];
  isRunning: Scalars['Boolean']['output'];
  lastRun: Scalars['DateTimeISO']['output'];
  nextRun: Maybe<Scalars['DateTimeISO']['output']>;
  pendingChecks: Scalars['Int']['output'];
  totalVMsMonitored: Scalars['Int']['output'];
};

export type Backup = {
  __typename?: 'Backup';
  backupId: Scalars['String']['output'];
  completedAt: Maybe<Scalars['DateTimeISO']['output']>;
  compression: BackupCompression;
  createdAt: Scalars['DateTimeISO']['output'];
  description: Maybe<Scalars['String']['output']>;
  disks: Maybe<Array<BackupDiskInfo>>;
  durationMs: Maybe<Scalars['Float']['output']>;
  errorMessage: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  parentBackupId: Maybe<Scalars['String']['output']>;
  progressPercent: Maybe<Scalars['Float']['output']>;
  status: BackupStatus;
  tags: Maybe<Array<Scalars['String']['output']>>;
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
  backingFile: Maybe<Scalars['String']['output']>;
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
  backupId: Maybe<Scalars['String']['output']>;
  durationMs: Maybe<Scalars['Float']['output']>;
  error: Maybe<Scalars['String']['output']>;
  restoredDiskPaths: Maybe<Array<Scalars['String']['output']>>;
  success: Scalars['Boolean']['output'];
  vmId: Maybe<Scalars['String']['output']>;
};

export type BackupResult = {
  __typename?: 'BackupResult';
  backupId: Maybe<Scalars['String']['output']>;
  disks: Maybe<Array<BackupDiskInfo>>;
  durationMs: Maybe<Scalars['Float']['output']>;
  error: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  totalSize: Maybe<Scalars['Float']['output']>;
  type: Maybe<BackupType>;
  vmId: Maybe<Scalars['String']['output']>;
};

export type BackupSchedule = {
  __typename?: 'BackupSchedule';
  compression: BackupCompression;
  createdAt: Scalars['DateTimeISO']['output'];
  cronExpression: Scalars['String']['output'];
  destinationDir: Scalars['String']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  label: Maybe<Scalars['String']['output']>;
  lastBackupId: Maybe<Scalars['String']['output']>;
  lastRunAt: Maybe<Scalars['DateTimeISO']['output']>;
  nextRunAt: Maybe<Scalars['DateTimeISO']['output']>;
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
  cores: Scalars['Int']['input'];
  goldenImageId: InputMaybe<Scalars['ID']['input']>;
  gpuEnabled: InputMaybe<Scalars['Boolean']['input']>;
  gpuMode: InputMaybe<Scalars['String']['input']>;
  gpuVramMinMb: InputMaybe<Scalars['Int']['input']>;
  ram: Scalars['Int']['input'];
  storage: Scalars['Int']['input'];
};

export type BlueprintGoldenImageSummary = {
  __typename?: 'BlueprintGoldenImageSummary';
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  sealedAt: Maybe<Scalars['DateTimeISO']['output']>;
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
  mtu: Maybe<Scalars['Int']['output']>;
  state: Maybe<Scalars['String']['output']>;
};

export type BridgeNameInput = {
  bridgeName: Scalars['String']['input'];
  networkName: Scalars['String']['input'];
};

export type CaptureGoldenImageFromMachineInput = {
  destroySource: InputMaybe<Scalars['Boolean']['input']>;
  hardeningOptions: InputMaybe<Scalars['JSONObject']['input']>;
  machineId: Scalars['String']['input'];
  name: Scalars['String']['input'];
  notes: InputMaybe<Scalars['String']['input']>;
  parentImageId: InputMaybe<Scalars['String']['input']>;
  sanitizeUserData: InputMaybe<Scalars['Boolean']['input']>;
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
  response: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

/** Generic command execution result */
export type CommandResult = {
  __typename?: 'CommandResult';
  /** Error message if command failed */
  error: Maybe<Scalars['String']['output']>;
  /** Command output */
  output: Maybe<Scalars['String']['output']>;
  /** Standard error */
  stderr: Maybe<Scalars['String']['output']>;
  /** Standard output */
  stdout: Maybe<Scalars['String']['output']>;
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
  description: InputMaybe<Scalars['String']['input']>;
  installCommand: Scalars['JSONObject']['input'];
  name: Scalars['String']['input'];
  os: Array<Scalars['String']['input']>;
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
};

export type CreateBackupInput = {
  compression: InputMaybe<BackupCompression>;
  description: InputMaybe<Scalars['String']['input']>;
  destinationDir: InputMaybe<Scalars['String']['input']>;
  diskPaths: Array<Scalars['String']['input']>;
  parentBackupId: InputMaybe<Scalars['String']['input']>;
  tags: InputMaybe<Array<Scalars['String']['input']>>;
  type: BackupType;
  vmId: Scalars['String']['input'];
};

export type CreateDepartmentFirewallInput = {
  firewallCustomRules: InputMaybe<Scalars['JSON']['input']>;
  firewallDefaultConfig: InputMaybe<Scalars['String']['input']>;
  firewallPolicy: FirewallPolicy;
};

export type CreateFirewallRuleInput = {
  action: RuleAction;
  connectionState: InputMaybe<Scalars['JSONObject']['input']>;
  description: InputMaybe<Scalars['String']['input']>;
  direction: RuleDirection;
  dstIpAddr: InputMaybe<Scalars['String']['input']>;
  dstIpMask: InputMaybe<Scalars['String']['input']>;
  dstPortEnd: InputMaybe<Scalars['Int']['input']>;
  dstPortStart: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  overridesDept: InputMaybe<Scalars['Boolean']['input']>;
  priority: Scalars['Int']['input'];
  protocol: InputMaybe<Scalars['String']['input']>;
  srcIpAddr: InputMaybe<Scalars['String']['input']>;
  srcIpMask: InputMaybe<Scalars['String']['input']>;
  srcPortEnd: InputMaybe<Scalars['Int']['input']>;
  srcPortStart: InputMaybe<Scalars['Int']['input']>;
};

export type CreateGoldenImageFromTemplateInput = {
  autoDeprecatePrevious: InputMaybe<Scalars['Boolean']['input']>;
  /** Hardening script toggles — shape is { scriptFileName: boolean }. */
  hardeningOptions: InputMaybe<Scalars['JSONObject']['input']>;
  name: Scalars['String']['input'];
  notes: InputMaybe<Scalars['String']['input']>;
  /** If set, record this build as a new version of the given family. */
  parentImageId: InputMaybe<Scalars['String']['input']>;
  templateId: Scalars['String']['input'];
};

export type CreateIdentityProviderInput = {
  attributes: InputMaybe<Scalars['JSONObject']['input']>;
  baseDn: Scalars['String']['input'];
  bindDn: InputMaybe<Scalars['String']['input']>;
  bindPassword: InputMaybe<Scalars['String']['input']>;
  domain: InputMaybe<Scalars['String']['input']>;
  enabled: InputMaybe<Scalars['Boolean']['input']>;
  groupFilter: InputMaybe<Scalars['String']['input']>;
  host: Scalars['String']['input'];
  name: Scalars['String']['input'];
  port: InputMaybe<Scalars['Float']['input']>;
  providerType: IdentityProviderKind;
  tlsCa: InputMaybe<Scalars['String']['input']>;
  tlsInsecureSkipVerify: InputMaybe<Scalars['Boolean']['input']>;
  useTls: InputMaybe<Scalars['Boolean']['input']>;
  userFilter: InputMaybe<Scalars['String']['input']>;
};

export type CreateMachineInputType = {
  applications: Array<MachineApplicationInputType>;
  customCores: InputMaybe<Scalars['Int']['input']>;
  customRam: InputMaybe<Scalars['Int']['input']>;
  customStorage: InputMaybe<Scalars['Int']['input']>;
  departmentId: InputMaybe<Scalars['ID']['input']>;
  firstBootScripts: Array<FirstBootScriptInputType>;
  /** GPU attachment mode: 'none' | 'vfio' | 'shared' */
  gpuMode: InputMaybe<Scalars['String']['input']>;
  /** Preferred DRM render node for shared GPU mode (e.g. '/dev/dri/renderD128') */
  gpuRenderNode: InputMaybe<Scalars['String']['input']>;
  /** Maximum burst VRAM in MB for shared GPU mode (default: 8192) */
  gpuVramMaxMb: InputMaybe<Scalars['Int']['input']>;
  /** Minimum guaranteed VRAM in MB for shared GPU mode (default: 2048) */
  gpuVramMinMb: InputMaybe<Scalars['Int']['input']>;
  keyboard: InputMaybe<Scalars['String']['input']>;
  locale: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  os: MachineOs;
  password: Scalars['String']['input'];
  pciBus: InputMaybe<Scalars['String']['input']>;
  productKey: InputMaybe<Scalars['String']['input']>;
  templateId: InputMaybe<Scalars['String']['input']>;
  timezone: InputMaybe<Scalars['String']['input']>;
  username: Scalars['String']['input'];
};

export type CreateMaintenanceTaskInput = {
  cronSchedule: InputMaybe<Scalars['String']['input']>;
  description: InputMaybe<Scalars['String']['input']>;
  isEnabled: Scalars['Boolean']['input'];
  isRecurring: Scalars['Boolean']['input'];
  machineId: Scalars['ID']['input'];
  name: Scalars['String']['input'];
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
  runAt: InputMaybe<Scalars['DateTimeISO']['input']>;
  taskType: MaintenanceTaskType;
};

export type CreateNetworkInput = {
  bridgeName: Scalars['String']['input'];
  description: Scalars['String']['input'];
  enableIntraNetworkCommunication: InputMaybe<Scalars['Boolean']['input']>;
  enabledServices: InputMaybe<Array<Scalars['String']['input']>>;
  ipConfig: InputMaybe<NetworkIpConfigInput>;
  name: Scalars['String']['input'];
};

export type CreatePoolInput = {
  departmentId: Scalars['ID']['input'];
  goldenImageId: InputMaybe<Scalars['ID']['input']>;
  idleTimeoutMinutes: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  resetOnLogoff: InputMaybe<Scalars['Boolean']['input']>;
  sizeMax: InputMaybe<Scalars['Int']['input']>;
  sizeMin: InputMaybe<Scalars['Int']['input']>;
  templateId: Scalars['ID']['input'];
  type: InputMaybe<PoolType>;
};

export type CreateRoleInput = {
  description: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  permissions: InputMaybe<Array<GrantInput>>;
};

export type CreateScheduleInput = {
  compression: InputMaybe<BackupCompression>;
  cronExpression: Scalars['String']['input'];
  destinationDir: InputMaybe<Scalars['String']['input']>;
  enabled: InputMaybe<Scalars['Boolean']['input']>;
  label: InputMaybe<Scalars['String']['input']>;
  retentionCount: InputMaybe<Scalars['Float']['input']>;
  type: BackupType;
  vmId: Scalars['String']['input'];
};

export type CreateScriptInput = {
  category: InputMaybe<Scalars['String']['input']>;
  content: Scalars['String']['input'];
  description: InputMaybe<Scalars['String']['input']>;
  format: ScriptFormat;
  name: Scalars['String']['input'];
  tags: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateSnapshotInput = {
  description: InputMaybe<Scalars['String']['input']>;
  machineId: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type CreateUserInputType = {
  /** User avatar image path */
  avatar: InputMaybe<Scalars['String']['input']>;
  email: Scalars['String']['input'];
  firstName: Scalars['String']['input'];
  lastName: Scalars['String']['input'];
  password: Scalars['String']['input'];
  passwordConfirmation: Scalars['String']['input'];
  role: UserRole;
};

export type DefenderScanResult = {
  __typename?: 'DefenderScanResult';
  error: Maybe<Scalars['String']['output']>;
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
  message: Maybe<Scalars['String']['output']>;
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
  expiresAt: Maybe<Scalars['Timestamp']['output']>;
  hostname: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  ipAddress: Scalars['String']['output'];
  isPinned: Scalars['Boolean']['output'];
  macAddress: Scalars['String']['output'];
  machineId: Maybe<Scalars['String']['output']>;
  machineName: Maybe<Scalars['String']['output']>;
  machineStatus: Maybe<Scalars['String']['output']>;
  reservationId: Maybe<Scalars['String']['output']>;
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
  bridgeName: Maybe<Scalars['String']['output']>;
  departmentId: Scalars['ID']['output'];
  dhcpLeases: Array<DepartmentDhcpLeaseType>;
  gatewayIP: Maybe<Scalars['String']['output']>;
  ipSubnet: Maybe<Scalars['String']['output']>;
  portForwards: Array<DepartmentPortForwardType>;
  privateDnsDomain: Scalars['String']['output'];
  privateDnsEnabled: Scalars['Boolean']['output'];
  vmIsolationEnabled: Scalars['Boolean']['output'];
  vpnEnabled: Scalars['Boolean']['output'];
  vpnEndpoint: Maybe<Scalars['String']['output']>;
  vpnInterface: Scalars['String']['output'];
  vpnPeers: Array<DepartmentVpnPeerType>;
  vpnPort: Maybe<Scalars['Int']['output']>;
  vpnPublicKey: Maybe<Scalars['String']['output']>;
  vpnSubnet: Maybe<Scalars['String']['output']>;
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
  maxDesktops: Maybe<Scalars['Int']['output']>;
  maxRamGB: Maybe<Scalars['Int']['output']>;
  maxStorageGB: Maybe<Scalars['Int']['output']>;
  maxVcpus: Maybe<Scalars['Int']['output']>;
  maxVramGB: Maybe<Scalars['Int']['output']>;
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
  label: Maybe<Scalars['String']['output']>;
  machineId: Maybe<Scalars['String']['output']>;
  machineName: Maybe<Scalars['String']['output']>;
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
  bridgeName: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  dnsServers: Maybe<Array<Scalars['String']['output']>>;
  firewallCustomRules: Maybe<Scalars['JSON']['output']>;
  firewallDefaultConfig: Maybe<Scalars['String']['output']>;
  firewallPolicy: FirewallPolicy;
  gatewayIP: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  internetSpeed: Maybe<Scalars['Int']['output']>;
  ipSubnet: Maybe<Scalars['String']['output']>;
  maxDesktops: Maybe<Scalars['Int']['output']>;
  maxRamGB: Maybe<Scalars['Int']['output']>;
  maxStorageGB: Maybe<Scalars['Int']['output']>;
  maxVcpus: Maybe<Scalars['Int']['output']>;
  maxVramGB: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  ntpServers: Maybe<Array<Scalars['String']['output']>>;
  privateDnsDomain: Maybe<Scalars['String']['output']>;
  privateDnsEnabled: Scalars['Boolean']['output'];
  sharedStorageEnabled: Scalars['Boolean']['output'];
  sharedStorageQuotaGB: Scalars['Int']['output'];
  totalMachines: Maybe<Scalars['Float']['output']>;
  vmIsolationEnabled: Scalars['Boolean']['output'];
  vpnEnabled: Scalars['Boolean']['output'];
};

export type DepartmentVpnPeerType = {
  __typename?: 'DepartmentVpnPeerType';
  allowedIp: Scalars['String']['output'];
  createdAt: Scalars['Timestamp']['output'];
  id: Scalars['ID']['output'];
  lastHandshakeAt: Maybe<Scalars['Timestamp']['output']>;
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
  error: Maybe<Scalars['String']['output']>;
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
  criticalThreshold: Maybe<Scalars['Float']['output']>;
  drives: Array<DiskDriveInfo>;
  error: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
  warningThreshold: Maybe<Scalars['Float']['output']>;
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
  dismissedCount: Maybe<Scalars['Float']['output']>;
  /** Error message if operation failed */
  error: Maybe<Scalars['String']['output']>;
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
  pid: Maybe<Scalars['Int']['output']>;
  pidMatches: Scalars['Boolean']['output'];
  recentLogLines: Maybe<Array<Scalars['String']['output']>>;
};

export type DomainJoinResultType = {
  __typename?: 'DomainJoinResultType';
  domain: Maybe<Scalars['String']['output']>;
  error: Maybe<Scalars['String']['output']>;
  message: Maybe<Scalars['String']['output']>;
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
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
  taskType: MaintenanceTaskType;
};

export type ExecuteScriptInput = {
  inputValues: Scalars['JSON']['input'];
  machineId: Scalars['ID']['input'];
  runAs: InputMaybe<Scalars['String']['input']>;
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
  lastSyncedAt: Maybe<Scalars['DateTimeISO']['output']>;
  /** @deprecated Este campo es legacy de la arquitectura libvirt y ya no se utiliza con nftables */
  libvirtUuid: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  priority: Scalars['Int']['output'];
  rules: Array<FirewallRuleType>;
  updatedAt: Scalars['DateTimeISO']['output'];
  /** @deprecated Este campo es legacy de la arquitectura libvirt y ya no se utiliza con nftables */
  xmlContent: Maybe<Scalars['String']['output']>;
};

export type FirewallRuleType = {
  __typename?: 'FirewallRuleType';
  action: RuleAction;
  connectionState: Maybe<Scalars['JSONObject']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  description: Maybe<Scalars['String']['output']>;
  direction: RuleDirection;
  dstIpAddr: Maybe<Scalars['String']['output']>;
  dstIpMask: Maybe<Scalars['String']['output']>;
  dstPortEnd: Maybe<Scalars['Int']['output']>;
  dstPortStart: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  overridesDept: Scalars['Boolean']['output'];
  priority: Scalars['Int']['output'];
  protocol: Scalars['String']['output'];
  ruleSetId: Scalars['String']['output'];
  srcIpAddr: Maybe<Scalars['String']['output']>;
  srcIpMask: Maybe<Scalars['String']['output']>;
  srcPortEnd: Maybe<Scalars['Int']['output']>;
  srcPortStart: Maybe<Scalars['Int']['output']>;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type FirstBootScriptInputType = {
  inputValues: Scalars['JSONObject']['input'];
  scriptId: Scalars['String']['input'];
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
  activeVmCount: Maybe<Scalars['Int']['output']>;
  maxSharedVms: Maybe<Scalars['Int']['output']>;
  memory: Scalars['Float']['output'];
  model: Scalars['String']['output'];
  passthroughBlockedReason: Maybe<Scalars['String']['output']>;
  passthroughReady: Scalars['Boolean']['output'];
  pciBus: Scalars['String']['output'];
  renderNode: Maybe<Scalars['String']['output']>;
  sharedReady: Maybe<Scalars['Boolean']['output']>;
  utilizationPercent: Maybe<Scalars['Float']['output']>;
  vendor: Scalars['String']['output'];
  vramAllocatedCurrentMb: Maybe<Scalars['Float']['output']>;
  vramBurstFreeMb: Maybe<Scalars['Float']['output']>;
  vramReservedMinMb: Maybe<Scalars['Float']['output']>;
  vramTotalMb: Maybe<Scalars['Float']['output']>;
  vramUsableMb: Maybe<Scalars['Float']['output']>;
  vramUsedMb: Maybe<Scalars['Float']['output']>;
};

export type GenericHealthCheckResponse = {
  __typename?: 'GenericHealthCheckResponse';
  checkName: Scalars['String']['output'];
  details: Maybe<Scalars['String']['output']>;
  error: Maybe<Scalars['String']['output']>;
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
  data: Maybe<Scalars['JSONObject']['output']>;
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
  createdById: Maybe<Scalars['String']['output']>;
  deprecatedAt: Maybe<Scalars['DateTimeISO']['output']>;
  hardeningApplied: Maybe<Scalars['JSONObject']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  notes: Maybe<Scalars['String']['output']>;
  osType: GoldenImageOsType;
  osVersion: Maybe<Scalars['String']['output']>;
  parentImageId: Maybe<Scalars['String']['output']>;
  sealedAt: Maybe<Scalars['DateTimeISO']['output']>;
  sizeBytes: Scalars['String']['output'];
  sourceMachineId: Maybe<Scalars['String']['output']>;
  sourceTemplateId: Maybe<Scalars['String']['output']>;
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
  error: Maybe<Scalars['String']['output']>;
  image: Maybe<GoldenImage>;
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
  permission: Scalars['String']['input'];
  scope: InputMaybe<PermissionScope>;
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
  details: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  severity: HealthCheckSeverity;
  timestamp: Scalars['DateTimeISO']['output'];
};

export type HealthCheckRoundResult = {
  __typename?: 'HealthCheckRoundResult';
  error: Maybe<Scalars['String']['output']>;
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
  error: Maybe<Scalars['String']['output']>;
  overallScore: Scalars['Float']['output'];
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type Iso = {
  __typename?: 'ISO';
  checksum: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  downloadUrl: Maybe<Scalars['String']['output']>;
  filename: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isAvailable: Scalars['Boolean']['output'];
  lastVerified: Maybe<Scalars['DateTimeISO']['output']>;
  os: Scalars['String']['output'];
  path: Scalars['String']['output'];
  size: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  uploadedAt: Scalars['DateTimeISO']['output'];
  version: Maybe<Scalars['String']['output']>;
};

export type IsoAvailabilityMap = {
  __typename?: 'ISOAvailabilityMap';
  available: Scalars['Boolean']['output'];
  os: Scalars['String']['output'];
};

export type IsoStatus = {
  __typename?: 'ISOStatus';
  available: Scalars['Boolean']['output'];
  iso: Maybe<Iso>;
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
  latencyMs: Maybe<Scalars['Float']['output']>;
  message: Scalars['String']['output'];
  provider: Maybe<IdentityProviderType>;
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
  provider: Maybe<IdentityProviderType>;
  success: Scalars['Boolean']['output'];
  syncRunId: Scalars['String']['output'];
  usersCreated: Scalars['Float']['output'];
  usersDisabled: Scalars['Float']['output'];
  usersUpdated: Scalars['Float']['output'];
};

export type IdentityProviderType = {
  __typename?: 'IdentityProviderType';
  attributes: Maybe<Scalars['JSONObject']['output']>;
  baseDn: Scalars['String']['output'];
  bindDn: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  domain: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  groupFilter: Maybe<Scalars['String']['output']>;
  hasBindPassword: Scalars['Boolean']['output'];
  host: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastError: Maybe<Scalars['String']['output']>;
  lastSyncAt: Maybe<Scalars['DateTimeISO']['output']>;
  lastTestAt: Maybe<Scalars['DateTimeISO']['output']>;
  name: Scalars['String']['output'];
  port: Scalars['Float']['output'];
  providerType: IdentityProviderKind;
  status: IdentityProviderState;
  tlsCa: Maybe<Scalars['String']['output']>;
  tlsInsecureSkipVerify: Scalars['Boolean']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  useTls: Scalars['Boolean']['output'];
  userFilter: Maybe<Scalars['String']['output']>;
};

export type IdentitySyncRunType = {
  __typename?: 'IdentitySyncRunType';
  error: Maybe<Scalars['String']['output']>;
  finishedAt: Maybe<Scalars['DateTimeISO']['output']>;
  groupsSeen: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  message: Maybe<Scalars['String']['output']>;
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
  error: Maybe<Scalars['String']['output']>;
  installed: Scalars['Boolean']['output'];
  running: Scalars['Boolean']['output'];
};

export type InputOptionType = {
  __typename?: 'InputOptionType';
  label: Scalars['String']['output'];
  value: Scalars['String']['output'];
};

export type IpRangeInput = {
  end: Scalars['String']['input'];
  networkName: Scalars['String']['input'];
  start: Scalars['String']['input'];
};

export type IsoDownloadStatus = {
  __typename?: 'IsoDownloadStatus';
  error: Maybe<Scalars['String']['output']>;
  os: Scalars['String']['output'];
  receivedBytes: Scalars['Float']['output'];
  state: Scalars['String']['output'];
  totalBytes: Scalars['Float']['output'];
};

export type JoinDomainInput = {
  computerName: InputMaybe<Scalars['String']['input']>;
  identityProviderId: Scalars['String']['input'];
  machineId: Scalars['String']['input'];
  ou: InputMaybe<Scalars['String']['input']>;
  password: InputMaybe<Scalars['String']['input']>;
  restartAfter: InputMaybe<Scalars['Boolean']['input']>;
  username: InputMaybe<Scalars['String']['input']>;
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
  lastFailure: Maybe<Scalars['String']['output']>;
  /** Timestamp of last keep-alive response received */
  lastReceived: Maybe<Scalars['String']['output']>;
  /** Timestamp of last keep-alive request sent */
  lastSent: Maybe<Scalars['String']['output']>;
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
  uuid: Maybe<Scalars['String']['output']>;
  /** ID de la VM asociada al chain */
  vmId: Maybe<Scalars['String']['output']>;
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
  configuration: Maybe<Scalars['JSONObject']['output']>;
  cpuCores: Maybe<Scalars['Int']['output']>;
  createdAt: Maybe<Scalars['DateTimeISO']['output']>;
  department: Maybe<DepartmentType>;
  departmentId: Maybe<Scalars['String']['output']>;
  diskSizeGB: Maybe<Scalars['Int']['output']>;
  /** Non-null while a golden image is being built from this desktop; the desktop is frozen (no console/power/actions) until it clears. */
  goldenImageBuildId: Maybe<Scalars['ID']['output']>;
  gpuPciAddress: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  internalName: Scalars['String']['output'];
  localIP: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  nodeId: Maybe<Scalars['String']['output']>;
  os: Scalars['String']['output'];
  /** Pool this desktop belongs to, if any (VDI pool membership). */
  poolId: Maybe<Scalars['ID']['output']>;
  publicIP: Maybe<Scalars['String']['output']>;
  ramGB: Maybe<Scalars['Int']['output']>;
  setupComplete: Scalars['Boolean']['output'];
  status: Scalars['String']['output'];
  template: Maybe<MachineTemplateType>;
  templateId: Maybe<Scalars['String']['output']>;
  user: Maybe<UserType>;
  userId: Maybe<Scalars['String']['output']>;
};

export type MachineApplicationInputType = {
  applicationId: Scalars['String']['input'];
  machineId: Scalars['String']['input'];
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
};

export type MachineMigrationResultType = {
  __typename?: 'MachineMigrationResultType';
  accepted: Scalars['Boolean']['output'];
  error: Maybe<Scalars['String']['output']>;
  machineId: Scalars['String']['output'];
  sourceNodeId: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  targetNodeId: Scalars['String']['output'];
};

export type MachineOrderBy = {
  direction: InputMaybe<OrderByDirection>;
  fieldName: InputMaybe<MachineOrderByField>;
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
  name: Maybe<Scalars['String']['output']>;
  parameters: Maybe<Scalars['JSONObject']['output']>;
};

export type MachineTemplateCategoryInputType = {
  description: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type MachineTemplateCategoryType = {
  __typename?: 'MachineTemplateCategoryType';
  createdAt: Scalars['DateTimeISO']['output'];
  description: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  totalMachines: Maybe<Scalars['Int']['output']>;
  totalTemplates: Maybe<Scalars['Int']['output']>;
};

export type MachineTemplateInputType = {
  /** Apps preinstalled on every VM from this blueprint. */
  applications: InputMaybe<Array<TemplateApplicationInput>>;
  /** The ID of the category for the machine template */
  categoryId: InputMaybe<Scalars['ID']['input']>;
  /** Use Copy-on-Write linked clones when backed by a golden image. */
  copyOnWrite: InputMaybe<Scalars['Boolean']['input']>;
  /** The number of cores for the machine */
  cores: Scalars['Int']['input'];
  /** A brief description of the machine template */
  description: Scalars['String']['input'];
  /** Preferred display stream codec: 'h264' | 'h265' | 'av1'. */
  displayCodec: InputMaybe<Scalars['String']['input']>;
  /** Target frame rate (30, 60, 120). */
  displayFps: InputMaybe<Scalars['Int']['input']>;
  /** Maximum virtual display resolution (e.g. '1920x1080', '2560x1440', '3840x2160'). */
  displayMaxRes: InputMaybe<Scalars['String']['input']>;
  /** Maximum supported virtual monitors (1–4). */
  displayMonitors: InputMaybe<Scalars['Int']['input']>;
  /** Enable full-disk encryption (BitLocker on Windows, LUKS on Linux — LUKS is not yet wired). */
  encryptDisk: InputMaybe<Scalars['Boolean']['input']>;
  /** Optional sealed golden image linked to this blueprint. */
  goldenImageId: InputMaybe<Scalars['ID']['input']>;
  /** Enable hardware GPU acceleration (InfiniGPU shared or VFIO passthrough). */
  gpuEnabled: InputMaybe<Scalars['Boolean']['input']>;
  /** Hardware video encoder: 'auto' | 'nvenc' | 'vaapi' | 'software'. */
  gpuEncoder: InputMaybe<Scalars['String']['input']>;
  /** GPU mode: 'none' | 'shared' | 'vfio'. */
  gpuMode: InputMaybe<Scalars['String']['input']>;
  /** GPU scheduling policy: 'time-sliced' | 'exclusive'. */
  gpuScheduling: InputMaybe<Scalars['String']['input']>;
  /** Preferred GPU vendor: 'auto' | 'nvidia' | 'amd' | 'intel'. */
  gpuVendor: InputMaybe<Scalars['String']['input']>;
  /** Maximum elastic VRAM burst in MB (512–65536). */
  gpuVramMaxMb: InputMaybe<Scalars['Int']['input']>;
  /** Guaranteed minimum VRAM slice in MB (512–65536). */
  gpuVramMinMb: InputMaybe<Scalars['Int']['input']>;
  /** The name of the machine template */
  name: Scalars['String']['input'];
  /** Canonical OS key: 'windows10' | 'windows11' | 'ubuntu' | 'fedora'. Required by the UI for new blueprints. */
  osType: InputMaybe<Scalars['String']['input']>;
  /** Power plan token: 'balanced' | 'high-performance' | 'power-saver'. */
  powerPlan: InputMaybe<Scalars['String']['input']>;
  /** The amount of RAM (in GB) for the machine */
  ram: Scalars['Int']['input'];
  /** FIRST_BOOT scripts run on every VM from this blueprint. */
  scripts: InputMaybe<Array<TemplateScriptInput>>;
  /** Blueprint lifecycle status: 'draft' | 'active' | 'archived'. */
  status: InputMaybe<Scalars['String']['input']>;
  /** The storage space (in GB) for the machine */
  storage: Scalars['Int']['input'];
  /** Use thin-provisioned qcow2 storage allocation. */
  thinProvisioned: InputMaybe<Scalars['Boolean']['input']>;
  /** Desktop wallpaper path/URL applied on first boot. */
  wallpaperUrl: InputMaybe<Scalars['String']['input']>;
};

export type MachineTemplateOrderBy = {
  direction: InputMaybe<OrderByDirection>;
  fieldName: InputMaybe<MachineTemplateOrderByField>;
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
  inputValues: Maybe<Scalars['JSONObject']['output']>;
  name: Maybe<Scalars['String']['output']>;
  order: Scalars['Int']['output'];
  scriptId: Scalars['ID']['output'];
};

export type MachineTemplateType = {
  __typename?: 'MachineTemplateType';
  applications: Maybe<Array<MachineTemplateApplicationLink>>;
  categoryId: Maybe<Scalars['ID']['output']>;
  copyOnWrite: Maybe<Scalars['Boolean']['output']>;
  cores: Scalars['Int']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  description: Maybe<Scalars['String']['output']>;
  displayCodec: Maybe<Scalars['String']['output']>;
  displayFps: Maybe<Scalars['Int']['output']>;
  displayMaxRes: Maybe<Scalars['String']['output']>;
  displayMonitors: Maybe<Scalars['Int']['output']>;
  encryptDisk: Maybe<Scalars['Boolean']['output']>;
  estimatedBootSec: Maybe<Scalars['Int']['output']>;
  goldenImage: Maybe<BlueprintGoldenImageSummary>;
  goldenImageId: Maybe<Scalars['ID']['output']>;
  gpuEnabled: Maybe<Scalars['Boolean']['output']>;
  gpuEncoder: Maybe<Scalars['String']['output']>;
  gpuMode: Maybe<Scalars['String']['output']>;
  gpuScheduling: Maybe<Scalars['String']['output']>;
  gpuVendor: Maybe<Scalars['String']['output']>;
  gpuVramMaxMb: Maybe<Scalars['Int']['output']>;
  gpuVramMinMb: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  name: Maybe<Scalars['String']['output']>;
  osType: Maybe<Scalars['String']['output']>;
  powerPlan: Maybe<Scalars['String']['output']>;
  ram: Scalars['Int']['output'];
  scripts: Maybe<Array<MachineTemplateScriptLink>>;
  status: Maybe<Scalars['String']['output']>;
  storage: Scalars['Int']['output'];
  thinProvisioned: Maybe<Scalars['Boolean']['output']>;
  totalMachines: Maybe<Scalars['Int']['output']>;
  wallpaperUrl: Maybe<Scalars['String']['output']>;
};

export type MachineType = {
  __typename?: 'MachineType';
  department: Maybe<DepartmentType>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  os: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type MaintenanceExecutionResponse = {
  __typename?: 'MaintenanceExecutionResponse';
  error: Maybe<Scalars['String']['output']>;
  execution: Maybe<MaintenanceHistory>;
  message: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type MaintenanceHistory = {
  __typename?: 'MaintenanceHistory';
  duration: Maybe<Scalars['Float']['output']>;
  error: Maybe<Scalars['String']['output']>;
  executedAt: Scalars['DateTimeISO']['output'];
  executedByUserId: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  parameters: Maybe<Scalars['JSONObject']['output']>;
  result: Maybe<Scalars['JSONObject']['output']>;
  status: MaintenanceStatus;
  taskId: Maybe<Scalars['ID']['output']>;
  taskType: MaintenanceTaskType;
  triggeredBy: MaintenanceTrigger;
};

export type MaintenanceStats = {
  __typename?: 'MaintenanceStats';
  enabledTasks: Scalars['Float']['output'];
  failedExecutions: Scalars['Float']['output'];
  lastExecutionDate: Maybe<Scalars['DateTimeISO']['output']>;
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
  cronSchedule: Maybe<Scalars['String']['output']>;
  description: Maybe<Scalars['String']['output']>;
  executionStatus: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isEnabled: Scalars['Boolean']['output'];
  isRecurring: Scalars['Boolean']['output'];
  lastRunAt: Maybe<Scalars['DateTimeISO']['output']>;
  machineId: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  nextRunAt: Maybe<Scalars['DateTimeISO']['output']>;
  parameters: Maybe<Scalars['JSONObject']['output']>;
  runAt: Maybe<Scalars['DateTimeISO']['output']>;
  taskType: MaintenanceTaskType;
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type MaintenanceTaskResponse = {
  __typename?: 'MaintenanceTaskResponse';
  error: Maybe<Scalars['String']['output']>;
  message: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  task: Maybe<MaintenanceTask>;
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
  disablePackage: Maybe<PackageType>;
  /** Dismiss all pending recommendations the user has access to */
  dismissAllRecommendations: DismissRecommendationResult;
  /** Dismiss a single recommendation */
  dismissRecommendation: DismissRecommendationResult;
  drainPool: PoolResult;
  /** Enable a plugin package */
  enablePackage: Maybe<PackageType>;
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
  login: Maybe<LoginResponse>;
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
  pairingCode: InputMaybe<Scalars['String']['input']>;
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
  firewallConfig: InputMaybe<CreateDepartmentFirewallInput>;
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
  stopRunningVms: InputMaybe<Scalars['Boolean']['input']>;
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
  targets: InputMaybe<Array<Scalars['String']['input']>>;
  vmId: Scalars['ID']['input'];
};


export type MutationPinDepartmentDhcpLeaseArgs = {
  departmentId: Scalars['String']['input'];
  hostname: InputMaybe<Scalars['String']['input']>;
  ipAddress: Scalars['String']['input'];
  macAddress: Scalars['String']['input'];
  machineId: InputMaybe<Scalars['String']['input']>;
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
  refreshToken: InputMaybe<Scalars['String']['input']>;
};


export type MutationRegisterIsoArgs = {
  filename: Scalars['String']['input'];
  os: Scalars['String']['input'];
  path: Scalars['String']['input'];
  size: Scalars['Float']['input'];
};


export type MutationRejectNodeArgs = {
  id: Scalars['ID']['input'];
  stopRunningVms: InputMaybe<Scalars['Boolean']['input']>;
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
  params: InputMaybe<ResolveRecommendationParamsInput>;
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
  targetId: InputMaybe<Scalars['String']['input']>;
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
  ruleDetails: Maybe<Scalars['String']['output']>;
  ruleExists: Scalars['Boolean']['output'];
  tableExists: Scalars['Boolean']['output'];
};

export type Network = {
  __typename?: 'Network';
  bridge: NetworkBridge;
  description: Maybe<Scalars['String']['output']>;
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
  end: Scalars['String']['input'];
  start: Scalars['String']['input'];
};

export type NetworkIp = {
  __typename?: 'NetworkIp';
  address: Scalars['String']['output'];
  dhcp: Maybe<NetworkDhcp>;
  netmask: Scalars['String']['output'];
};

export type NetworkIpConfigInput = {
  address: Scalars['String']['input'];
  dhcp: InputMaybe<NetworkDhcpRangeInput>;
  netmask: Scalars['String']['input'];
};

export type NetworkIpInput = {
  address: Scalars['String']['input'];
  netmask: Scalars['String']['input'];
  networkName: Scalars['String']['input'];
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
  address: Maybe<Scalars['String']['output']>;
  availableCores: Scalars['Int']['output'];
  availableRamGB: Scalars['Int']['output'];
  cores: Scalars['Int']['output'];
  cpuFlags: Scalars['JSONObject']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  currentRaid: Scalars['String']['output'];
  diskCount: Scalars['Int']['output'];
  disks: Array<DiskType>;
  fingerprint: Maybe<Scalars['String']['output']>;
  health: Scalars['String']['output'];
  healthyDiskCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  machineCount: Scalars['Int']['output'];
  maintenanceMode: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  nextRaid: Maybe<Scalars['String']['output']>;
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
  description: Maybe<Scalars['String']['output']>;
  /** Whether the package is installed */
  installed: Scalars['Boolean']['output'];
  /** Package name */
  name: Scalars['String']['output'];
  /** Package publisher or vendor */
  publisher: Maybe<Scalars['String']['output']>;
  /** Package source or repository */
  source: Maybe<Scalars['String']['output']>;
  /** Package version */
  version: Scalars['String']['output'];
};

/** Input for package management operations */
export type PackageManagementInput = {
  /** Action to perform on the package */
  action: PackageAction;
  /** ID of the target machine */
  machineId: Scalars['ID']['input'];
  /** Name of the package to manage */
  packageName: Scalars['String']['input'];
};

/** Result of a package management operation */
export type PackageManagementResult = {
  __typename?: 'PackageManagementResult';
  /** Error message if operation failed */
  error: Maybe<Scalars['String']['output']>;
  /** Human-readable message about the operation */
  message: Scalars['String']['output'];
  /** List of packages (for list operations) */
  packages: Maybe<Array<PackageInfo>>;
  /** Standard error from the command */
  stderr: Maybe<Scalars['String']['output']>;
  /** Standard output from the command */
  stdout: Maybe<Scalars['String']['output']>;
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
  lastError: Maybe<Scalars['String']['output']>;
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
  capabilities: Maybe<Scalars['JSONObject']['output']>;
  /** Checkers provided by this package */
  checkers: Array<PackageCheckerType>;
  /** Package description */
  description: Maybe<Scalars['String']['output']>;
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
  skip: InputMaybe<Scalars['Int']['input']>;
  take: InputMaybe<Scalars['Int']['input']>;
};

export type PendingNodeType = {
  __typename?: 'PendingNodeType';
  address: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  fingerprint: Maybe<Scalars['String']['output']>;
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
  actorId: Maybe<Scalars['String']['output']>;
  actorName: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  id: Scalars['ID']['output'];
  metadata: Maybe<Scalars['JSONObject']['output']>;
  summary: Scalars['String']['output'];
  targetId: Maybe<Scalars['String']['output']>;
  targetType: Scalars['String']['output'];
};

export type PolicyAuditQueryInput = {
  limit: InputMaybe<Scalars['Int']['input']>;
};

export type Pool = {
  __typename?: 'Pool';
  createdAt: Scalars['DateTimeISO']['output'];
  /** Number of non-archived machines currently in the pool. */
  currentSize: Scalars['Int']['output'];
  departmentId: Scalars['ID']['output'];
  draining: Scalars['Boolean']['output'];
  goldenImageId: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  idleTimeoutMinutes: Maybe<Scalars['Int']['output']>;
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
  error: Maybe<Scalars['String']['output']>;
  pool: Maybe<Pool>;
  success: Scalars['Boolean']['output'];
};

export enum PoolType {
  NonPersistent = 'NON_PERSISTENT',
  Persistent = 'PERSISTENT'
}

export type ProcessControlResult = {
  __typename?: 'ProcessControlResult';
  error: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  pid: Maybe<Scalars['Int']['output']>;
  processName: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type Query = {
  __typename?: 'Query';
  activeMigrations: Array<Machine>;
  /** Return active (non-terminal) resolutions for a machine */
  activeResolutionsForMachine: Array<RecommendationResolutionType>;
  /** Get all ISOs (available and unavailable) */
  allISOs: Array<Iso>;
  application: Maybe<ApplicationType>;
  applications: Array<ApplicationType>;
  /** OS ids that can be auto-downloaded (Linux net/desktop images) */
  autoDownloadableOSes: Array<Scalars['String']['output']>;
  /** Get all available ISOs */
  availableISOs: Array<Iso>;
  backgroundHealthServiceStatus: BackgroundHealthServiceStatus;
  /** Get a single backup by its database ID */
  backup: Maybe<Backup>;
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
  currentSnapshot: Maybe<Snapshot>;
  currentUser: Maybe<UserType>;
  department: Maybe<DepartmentType>;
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
  findDepartmentByName: Maybe<DepartmentType>;
  /** Get fleet-wide summary of pending recommendations and reclaimable resources across accessible VMs */
  fleetRecommendationsSummary: FleetRecommendationsSummary;
  getAppSettings: AppSettings;
  getDepartmentFirewallRules: Maybe<FirewallRuleSetType>;
  getEffectiveFirewallRules: EffectiveRuleSetType;
  getGraphics: Array<Gpu>;
  getLatestVMHealth: Maybe<VmHealthSnapshotType>;
  /** Get supported OS types */
  getSupportedOSTypes: Array<Scalars['String']['output']>;
  getSystemResources: SystemResources;
  /** Get installed applications inventory for a VM */
  getVMApplicationInventory: ApplicationInventory;
  getVMFirewallRules: Maybe<FirewallRuleSetType>;
  /** Get comprehensive health check status for a VM */
  getVMHealthStatus: HealthCheckStatus;
  /** Get automated recommendations for VM optimization, security, and maintenance based on system analysis. Returns up to 20 recommendations by default to prevent over-fetch. Use pagination for more results. */
  getVMRecommendations: Array<VmRecommendationType>;
  /** Get Windows Update history for a VM */
  getWindowsUpdateHistory: WindowsUpdateHistory;
  /** Get all pending recommendations across all VMs the user has access to */
  globalPendingRecommendations: Array<GlobalRecommendationType>;
  goldenImage: Maybe<GoldenImage>;
  goldenImages: Array<GoldenImage>;
  gpuPoolTelemetry: GpuPoolTelemetry;
  graphicConnection: Maybe<GraphicConfigurationType>;
  healthCheckQueueStats: QueueStatsType;
  healthQueueStatistics: QueueStatistics;
  identityGroupRoleMappings: Array<IdentityGroupRoleMappingType>;
  identityProvider: Maybe<IdentityProviderType>;
  identityProviders: Array<IdentityProviderType>;
  identitySyncRuns: Array<IdentitySyncRunType>;
  /** Live status of an auto-download (poll this for progress; socket-independent). */
  isoDownloadStatus: IsoDownloadStatus;
  latestVMHealthSnapshot: Maybe<VmHealthSnapshotType>;
  listInfinibayFilters: Array<LibvirtFilterInfoType>;
  /** List all installed packages on a virtual machine */
  listInstalledPackages: Array<PackageInfo>;
  machine: Maybe<Machine>;
  /** List all snapshots for a virtual machine */
  machineSnapshots: SnapshotListResult;
  machineTemplate: Maybe<MachineTemplateType>;
  machineTemplateCategories: Array<MachineTemplateCategoryType>;
  machineTemplateCategory: Maybe<MachineTemplateCategoryType>;
  machineTemplates: Array<MachineTemplateType>;
  machines: Array<Machine>;
  maintenanceHistory: Array<MaintenanceHistory>;
  maintenanceStats: MaintenanceStats;
  maintenanceTask: Maybe<MaintenanceTask>;
  maintenanceTasks: Array<MaintenanceTask>;
  myPermissions: EffectivePermissionsType;
  network: Network;
  networks: Array<Network>;
  node: Maybe<NodeType>;
  nodeInventorySummary: NodeInventorySummary;
  nodes: Array<NodeType>;
  /** Get a specific plugin package by name */
  package: Maybe<PackageType>;
  /** Get runtime status of all plugin packages */
  packageStatuses: Array<PackageStatusType>;
  /** List all installed plugin packages */
  packages: Array<PackageType>;
  pendingNodes: Array<PendingNodeType>;
  /** Get the count of pending (non-dismissed, non-snoozed) recommendations across all VMs */
  pendingRecommendationCount: Scalars['Int']['output'];
  permissionRegistry: PermissionRegistryType;
  policyAuditLog: Array<PolicyAuditEntryType>;
  pool: Maybe<Pool>;
  pools: Array<Pool>;
  recentActivityEvents: Array<ActivityEvent>;
  /** Fetch a single resolution. Poll this query to track progress. */
  recommendationResolution: Maybe<RecommendationResolutionType>;
  /** Return recent resolutions (any status) for a machine, newest first. Use to show run history — what was triggered, whether it succeeded/failed, and why. */
  resolutionHistoryForMachine: Array<RecommendationResolutionType>;
  role: Maybe<RoleType>;
  roles: Array<RoleType>;
  /** Run a specific health check on a VM */
  runHealthCheck: GenericHealthCheckResponse;
  scheduledScript: Maybe<ScheduledScriptType>;
  scheduledScripts: Array<ScheduledScriptType>;
  script: Maybe<ScriptType>;
  scriptExecution: Maybe<ScriptExecutionType>;
  scriptExecutions: Array<ScriptExecutionType>;
  scriptExecutionsFiltered: ScriptExecutionsResponseType;
  scripts: Array<ScriptType>;
  /** Search for available packages on a virtual machine */
  searchPackages: Array<PackageInfo>;
  setupStatus: SetupStatusType;
  /** Get current socket connection statistics for all VMs */
  socketConnectionStats: Maybe<SocketConnectionStats>;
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
  vmId: InputMaybe<Scalars['String']['input']>;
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
  evaluationWindowDays: InputMaybe<Scalars['Float']['input']>;
  vmId: Scalars['ID']['input'];
};


export type QueryCheckVmDiskSpaceArgs = {
  criticalThreshold: InputMaybe<Scalars['Float']['input']>;
  vmId: Scalars['ID']['input'];
  warningThreshold: InputMaybe<Scalars['Float']['input']>;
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
  filter: InputMaybe<RecommendationFilterInput>;
  refresh?: InputMaybe<Scalars['Boolean']['input']>;
  vmId: Scalars['ID']['input'];
};


export type QueryGetWindowsUpdateHistoryArgs = {
  days: InputMaybe<Scalars['Float']['input']>;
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
  orderBy: InputMaybe<MachineTemplateOrderBy>;
  pagination: InputMaybe<PaginationInputType>;
};


export type QueryMachinesArgs = {
  orderBy: InputMaybe<MachineOrderBy>;
  pagination: InputMaybe<PaginationInputType>;
};


export type QueryMaintenanceHistoryArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: Scalars['ID']['input'];
  status: InputMaybe<MaintenanceStatus>;
  taskType: InputMaybe<MaintenanceTaskType>;
};


export type QueryMaintenanceStatsArgs = {
  machineId: Scalars['ID']['input'];
};


export type QueryMaintenanceTaskArgs = {
  id: Scalars['ID']['input'];
};


export type QueryMaintenanceTasksArgs = {
  machineId: Scalars['ID']['input'];
  status: InputMaybe<Scalars['String']['input']>;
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
  input: InputMaybe<PolicyAuditQueryInput>;
};


export type QueryPoolArgs = {
  id: Scalars['ID']['input'];
};


export type QueryRecentActivityEventsArgs = {
  limit: InputMaybe<Scalars['Int']['input']>;
  resource: InputMaybe<Scalars['String']['input']>;
};


export type QueryRecommendationResolutionArgs = {
  id: Scalars['ID']['input'];
};


export type QueryResolutionHistoryForMachineArgs = {
  limit: InputMaybe<Scalars['Int']['input']>;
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
  filters: InputMaybe<ScheduledScriptsFiltersInput>;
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
  status: InputMaybe<ExecutionStatus>;
};


export type QueryScriptExecutionsFilteredArgs = {
  filters: ScriptExecutionsFiltersInput;
};


export type QueryScriptsArgs = {
  filters: InputMaybe<ScriptFiltersInput>;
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
  orderBy: InputMaybe<UserOrderByInputType>;
  pagination: InputMaybe<PaginationInputType>;
};


export type QueryValidateFirewallRuleArgs = {
  input: CreateFirewallRuleInput;
};


export type QueryVmHealthCheckQueueArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  machineId: InputMaybe<Scalars['ID']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
  status: InputMaybe<Scalars['String']['input']>;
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
  createdAfter: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Only return recommendations created before this date/time */
  createdBefore: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Maximum number of recommendations to return (for pagination, defaults to 20, max 100) */
  limit: InputMaybe<Scalars['Float']['input']>;
  /** Filter by specific recommendation types (e.g., only security or storage recommendations) */
  types: InputMaybe<Array<RecommendationType>>;
};

/** Auto-resolve execution for a VM recommendation */
export type RecommendationResolutionType = {
  __typename?: 'RecommendationResolutionType';
  /** Key identifying which resolver handler ran (e.g. install_updates, reboot) */
  actionKey: Scalars['String']['output'];
  completedAt: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  params: Maybe<Scalars['JSONObject']['output']>;
  /** 0-100 progress indicator */
  progress: Scalars['Int']['output'];
  progressMessage: Maybe<Scalars['String']['output']>;
  recommendationId: Scalars['ID']['output'];
  result: Maybe<Scalars['JSONObject']['output']>;
  startedAt: Maybe<Scalars['DateTimeISO']['output']>;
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
  permission: Scalars['String']['input'];
  roleId: Scalars['ID']['input'];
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
  confirmed: InputMaybe<Scalars['Boolean']['input']>;
  /** Specific package names to update (defaults to all) */
  packages: InputMaybe<Array<Scalars['String']['input']>>;
  /** When to run the action (for schedule_reboot) */
  scheduledAt: InputMaybe<Scalars['DateTimeISO']['input']>;
  /** Filter to security updates only */
  securityOnly: InputMaybe<Scalars['Boolean']['input']>;
};

export type ResourceOptimizationInfo = {
  __typename?: 'ResourceOptimizationInfo';
  error: Maybe<Scalars['String']['output']>;
  evaluationWindowDays: Maybe<Scalars['Float']['output']>;
  overallStatus: HealthCheckSeverity;
  recommendations: Array<ResourceRecommendation>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type ResourceRecommendation = {
  __typename?: 'ResourceRecommendation';
  currentValue: Scalars['Float']['output'];
  potentialSavingsPercent: Maybe<Scalars['Float']['output']>;
  reason: Scalars['String']['output'];
  recommendedValue: Scalars['Float']['output'];
  resource: Scalars['String']['output'];
  unit: Scalars['String']['output'];
};

export type RestoreBackupInput = {
  allowInPlaceSnapshotRevert: InputMaybe<Scalars['Boolean']['input']>;
  backupId: Scalars['String']['input'];
  diskPaths: Array<Scalars['String']['input']>;
  overwriteExisting: InputMaybe<Scalars['Boolean']['input']>;
  vmId: Scalars['String']['input'];
};

export type RestoreSnapshotInput = {
  machineId: Scalars['String']['input'];
  snapshotName: Scalars['String']['input'];
};

export type RoleType = {
  __typename?: 'RoleType';
  description: Maybe<Scalars['String']['output']>;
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
  departmentId: InputMaybe<Scalars['ID']['input']>;
  inputValues: Scalars['JSON']['input'];
  machineIds: InputMaybe<Array<Scalars['ID']['input']>>;
  maxExecutions: InputMaybe<Scalars['Int']['input']>;
  repeatIntervalMinutes: InputMaybe<Scalars['Int']['input']>;
  runAs: InputMaybe<Scalars['String']['input']>;
  scheduleType: ScheduleType;
  scheduledFor: InputMaybe<Scalars['DateTimeISO']['input']>;
  scriptId: Scalars['ID']['input'];
};

export type ScheduleScriptResponseType = {
  __typename?: 'ScheduleScriptResponseType';
  error: Maybe<Scalars['String']['output']>;
  executionIds: Maybe<Array<Scalars['ID']['output']>>;
  executions: Maybe<Array<ScheduledScriptType>>;
  message: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  warnings: Maybe<Array<Scalars['String']['output']>>;
};

/** Script schedule type */
export enum ScheduleType {
  Immediate = 'IMMEDIATE',
  OneTime = 'ONE_TIME',
  Periodic = 'PERIODIC'
}

export type ScheduledScriptType = {
  __typename?: 'ScheduledScriptType';
  completedAt: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error: Maybe<Scalars['String']['output']>;
  executedAs: Maybe<Scalars['String']['output']>;
  executionCount: Scalars['Int']['output'];
  executionType: ExecutionType;
  exitCode: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  inputValues: Scalars['JSON']['output'];
  isActive: Scalars['Boolean']['output'];
  lastExecutedAt: Maybe<Scalars['DateTimeISO']['output']>;
  machine: MachineType;
  maxExecutions: Maybe<Scalars['Int']['output']>;
  nextExecutionAt: Maybe<Scalars['DateTimeISO']['output']>;
  repeatIntervalMinutes: Maybe<Scalars['Int']['output']>;
  scheduleType: ScheduleType;
  scheduledFor: Maybe<Scalars['DateTimeISO']['output']>;
  script: ScriptType;
  startedAt: Maybe<Scalars['DateTimeISO']['output']>;
  status: ExecutionStatus;
  stderr: Maybe<Scalars['String']['output']>;
  stdout: Maybe<Scalars['String']['output']>;
  triggeredBy: Maybe<UserType>;
};

export type ScheduledScriptsFiltersInput = {
  departmentId: InputMaybe<Scalars['ID']['input']>;
  limit: InputMaybe<Scalars['Int']['input']>;
  machineId: InputMaybe<Scalars['ID']['input']>;
  scheduleType: InputMaybe<ScheduleType>;
  scriptId: InputMaybe<Scalars['ID']['input']>;
  status: InputMaybe<Array<ExecutionStatus>>;
};

export type ScriptExecutionResponseType = {
  __typename?: 'ScriptExecutionResponseType';
  error: Maybe<Scalars['String']['output']>;
  execution: Maybe<ScriptExecutionType>;
  message: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type ScriptExecutionType = {
  __typename?: 'ScriptExecutionType';
  completedAt: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error: Maybe<Scalars['String']['output']>;
  executedAs: Maybe<Scalars['String']['output']>;
  executionCount: Scalars['Int']['output'];
  executionType: ExecutionType;
  exitCode: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  inputValues: Scalars['JSON']['output'];
  lastExecutedAt: Maybe<Scalars['DateTimeISO']['output']>;
  machine: MachineType;
  maxExecutions: Maybe<Scalars['Int']['output']>;
  repeatIntervalMinutes: Maybe<Scalars['Int']['output']>;
  scheduledFor: Maybe<Scalars['DateTimeISO']['output']>;
  script: ScriptType;
  startedAt: Maybe<Scalars['DateTimeISO']['output']>;
  status: ExecutionStatus;
  stderr: Maybe<Scalars['String']['output']>;
  stdout: Maybe<Scalars['String']['output']>;
  triggeredBy: Maybe<UserType>;
};

export type ScriptExecutionsFiltersInput = {
  departmentId: InputMaybe<Scalars['ID']['input']>;
  endDate: InputMaybe<Scalars['DateTimeISO']['input']>;
  executionType: InputMaybe<ExecutionType>;
  limit: Scalars['Int']['input'];
  machineId: InputMaybe<Scalars['ID']['input']>;
  offset: Scalars['Int']['input'];
  scriptId: InputMaybe<Scalars['ID']['input']>;
  startDate: InputMaybe<Scalars['DateTimeISO']['input']>;
  status: InputMaybe<ExecutionStatus>;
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
  category: InputMaybe<Scalars['String']['input']>;
  os: InputMaybe<Os>;
  search: InputMaybe<Scalars['String']['input']>;
  tags: InputMaybe<Array<Scalars['String']['input']>>;
};

/** Script file format */
export enum ScriptFormat {
  Json = 'JSON',
  Yaml = 'YAML'
}

export type ScriptInputType = {
  __typename?: 'ScriptInputType';
  default: Maybe<Scalars['JSON']['output']>;
  description: Maybe<Scalars['String']['output']>;
  label: Scalars['String']['output'];
  name: Scalars['String']['output'];
  options: Maybe<Array<InputOptionType>>;
  required: Scalars['Boolean']['output'];
  type: Scalars['String']['output'];
  validation: Maybe<Scalars['JSON']['output']>;
};

export type ScriptResponseType = {
  __typename?: 'ScriptResponseType';
  error: Maybe<Scalars['String']['output']>;
  message: Maybe<Scalars['String']['output']>;
  script: Maybe<ScriptType>;
  success: Scalars['Boolean']['output'];
};

export type ScriptType = {
  __typename?: 'ScriptType';
  category: Maybe<Scalars['String']['output']>;
  content: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  createdBy: Maybe<UserType>;
  departmentCount: Maybe<Scalars['Int']['output']>;
  description: Maybe<Scalars['String']['output']>;
  executionCount: Maybe<Scalars['Int']['output']>;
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
  departmentId: Scalars['String']['input'];
  role: DepartmentRole;
  userId: Scalars['String']['input'];
};

export type SetRolePermissionInput = {
  permission: Scalars['String']['input'];
  roleId: Scalars['ID']['input'];
  scope: InputMaybe<PermissionScope>;
};

export type SetUserPermissionOverrideInput = {
  effect: InputMaybe<GrantEffect>;
  permission: Scalars['String']['input'];
  scope: InputMaybe<PermissionScope>;
  userId: Scalars['ID']['input'];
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
  description: Maybe<Scalars['String']['output']>;
  hasMetadata: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  isCurrent: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  parentId: Maybe<Scalars['String']['output']>;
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
  snapshot: Maybe<Snapshot>;
  success: Scalars['Boolean']['output'];
};

/** Result of snoozing recommendation(s) */
export type SnoozeRecommendationResult = {
  __typename?: 'SnoozeRecommendationResult';
  /** Error message if operation failed */
  error: Maybe<Scalars['String']['output']>;
  /** Number of recommendations snoozed */
  snoozedCount: Maybe<Scalars['Float']['output']>;
  /** When the snooze period ends */
  snoozedUntil: Maybe<Scalars['DateTimeISO']['output']>;
  /** Whether the operation succeeded */
  success: Scalars['Boolean']['output'];
};

export type SocketConnectionStats = {
  __typename?: 'SocketConnectionStats';
  activeConnections: Maybe<Scalars['Float']['output']>;
  connections: Maybe<Array<VmConnectionInfo>>;
  isConnected: Maybe<Scalars['Boolean']['output']>;
  lastMessageTime: Maybe<Scalars['String']['output']>;
  reconnectAttempts: Maybe<Scalars['Float']['output']>;
  totalConnections: Maybe<Scalars['Float']['output']>;
};

export type Subscription = {
  __typename?: 'Subscription';
  systemMetricsUpdated: SystemMetrics;
};


export type SubscriptionSystemMetricsUpdatedArgs = {
  machineId: InputMaybe<Scalars['String']['input']>;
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
  href: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  severity: Scalars['String']['output'];
  targetId: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
};

export type SystemMetrics = {
  __typename?: 'SystemMetrics';
  availableMemoryKB: Scalars['Float']['output'];
  cpuCoresUsage: Array<Scalars['Float']['output']>;
  cpuTemperature: Maybe<Scalars['Float']['output']>;
  cpuUsagePercent: Scalars['Float']['output'];
  diskIOStats: Scalars['JSONObject']['output'];
  diskUsageStats: Scalars['JSONObject']['output'];
  id: Scalars['ID']['output'];
  loadAverage: Maybe<Scalars['JSONObject']['output']>;
  machineId: Scalars['String']['output'];
  networkStats: Scalars['JSONObject']['output'];
  swapTotalKB: Maybe<Scalars['Float']['output']>;
  swapUsedKB: Maybe<Scalars['Float']['output']>;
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
  usagePercent: Maybe<Scalars['Float']['output']>;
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
  applicationId: Scalars['ID']['input'];
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
};

export type TemplateScriptInput = {
  inputValues: InputMaybe<Scalars['JSONObject']['input']>;
  order: InputMaybe<Scalars['Int']['input']>;
  scriptId: Scalars['ID']['input'];
};

export type UpdateDepartmentFirewallPolicyInput = {
  firewallCustomRules: InputMaybe<Scalars['JSON']['input']>;
  firewallDefaultConfig: Scalars['String']['input'];
  firewallPolicy: FirewallPolicy;
};

export type UpdateDepartmentNameInput = {
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
};

export type UpdateDepartmentNetworkInput = {
  dnsServers: InputMaybe<Array<Scalars['String']['input']>>;
  id: Scalars['ID']['input'];
  ntpServers: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateDepartmentNetworkPoliciesInput = {
  airGappedEnabled: InputMaybe<Scalars['Boolean']['input']>;
  privateDnsDomain: InputMaybe<Scalars['String']['input']>;
  privateDnsEnabled: InputMaybe<Scalars['Boolean']['input']>;
  vmIsolationEnabled: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateDepartmentSettingsInput = {
  autoSleepEnabled: InputMaybe<Scalars['Boolean']['input']>;
  autoSleepIdleMinutes: InputMaybe<Scalars['Int']['input']>;
  departmentId: Scalars['ID']['input'];
  maxDesktops: InputMaybe<Scalars['Int']['input']>;
  maxRamGB: InputMaybe<Scalars['Int']['input']>;
  maxStorageGB: InputMaybe<Scalars['Int']['input']>;
  maxVcpus: InputMaybe<Scalars['Int']['input']>;
  maxVramGB: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateDepartmentSharedStorageInput = {
  enabled: InputMaybe<Scalars['Boolean']['input']>;
  quotaGB: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateFirewallRuleInput = {
  action: InputMaybe<RuleAction>;
  connectionState: InputMaybe<Scalars['JSONObject']['input']>;
  description: InputMaybe<Scalars['String']['input']>;
  direction: InputMaybe<RuleDirection>;
  dstIpAddr: InputMaybe<Scalars['String']['input']>;
  dstIpMask: InputMaybe<Scalars['String']['input']>;
  dstPortEnd: InputMaybe<Scalars['Int']['input']>;
  dstPortStart: InputMaybe<Scalars['Int']['input']>;
  name: InputMaybe<Scalars['String']['input']>;
  overridesDept: InputMaybe<Scalars['Boolean']['input']>;
  priority: InputMaybe<Scalars['Int']['input']>;
  protocol: InputMaybe<Scalars['String']['input']>;
  srcIpAddr: InputMaybe<Scalars['String']['input']>;
  srcIpMask: InputMaybe<Scalars['String']['input']>;
  srcPortEnd: InputMaybe<Scalars['Int']['input']>;
  srcPortStart: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateIdentityProviderInput = {
  attributes: InputMaybe<Scalars['JSONObject']['input']>;
  baseDn: InputMaybe<Scalars['String']['input']>;
  bindDn: InputMaybe<Scalars['String']['input']>;
  bindPassword: InputMaybe<Scalars['String']['input']>;
  domain: InputMaybe<Scalars['String']['input']>;
  enabled: InputMaybe<Scalars['Boolean']['input']>;
  groupFilter: InputMaybe<Scalars['String']['input']>;
  host: InputMaybe<Scalars['String']['input']>;
  name: InputMaybe<Scalars['String']['input']>;
  port: InputMaybe<Scalars['Float']['input']>;
  providerType: InputMaybe<IdentityProviderKind>;
  tlsCa: InputMaybe<Scalars['String']['input']>;
  tlsInsecureSkipVerify: InputMaybe<Scalars['Boolean']['input']>;
  useTls: InputMaybe<Scalars['Boolean']['input']>;
  userFilter: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMachineHardwareInput = {
  /** New number of CPU cores */
  cpuCores: InputMaybe<Scalars['Int']['input']>;
  /** New GPU PCI address (e.g., 0000:01:00.0). Set to null to remove GPU. */
  gpuPciAddress: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  /** New RAM in GB */
  ramGB: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateMachineNameInput = {
  id: Scalars['ID']['input'];
  /** New name for the machine */
  name: Scalars['String']['input'];
};

export type UpdateMachineUserInput = {
  id: Scalars['ID']['input'];
  /** User ID to assign to the machine. Set to null to unassign. */
  userId: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMaintenanceTaskInput = {
  cronSchedule: InputMaybe<Scalars['String']['input']>;
  description: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  isEnabled: InputMaybe<Scalars['Boolean']['input']>;
  isRecurring: InputMaybe<Scalars['Boolean']['input']>;
  name: InputMaybe<Scalars['String']['input']>;
  parameters: InputMaybe<Scalars['JSONObject']['input']>;
  runAt: InputMaybe<Scalars['DateTimeISO']['input']>;
};

export type UpdatePoolInput = {
  draining: InputMaybe<Scalars['Boolean']['input']>;
  idleTimeoutMinutes: InputMaybe<Scalars['Int']['input']>;
  name: InputMaybe<Scalars['String']['input']>;
  resetOnLogoff: InputMaybe<Scalars['Boolean']['input']>;
  sizeMax: InputMaybe<Scalars['Int']['input']>;
  sizeMin: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateRoleInput = {
  description: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  name: InputMaybe<Scalars['String']['input']>;
};

export type UpdateScheduleInput = {
  compression: InputMaybe<BackupCompression>;
  cronExpression: InputMaybe<Scalars['String']['input']>;
  destinationDir: InputMaybe<Scalars['String']['input']>;
  enabled: InputMaybe<Scalars['Boolean']['input']>;
  label: InputMaybe<Scalars['String']['input']>;
  retentionCount: InputMaybe<Scalars['Float']['input']>;
  type: InputMaybe<BackupType>;
};

export type UpdateScheduledScriptInput = {
  executionId: Scalars['ID']['input'];
  inputValues: InputMaybe<Scalars['JSON']['input']>;
  maxExecutions: InputMaybe<Scalars['Int']['input']>;
  repeatIntervalMinutes: InputMaybe<Scalars['Int']['input']>;
  runAs: InputMaybe<Scalars['String']['input']>;
  scheduledFor: InputMaybe<Scalars['DateTimeISO']['input']>;
};

export type UpdateScriptInput = {
  category: InputMaybe<Scalars['String']['input']>;
  content: InputMaybe<Scalars['String']['input']>;
  description: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  name: InputMaybe<Scalars['String']['input']>;
  tags: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateUserInputType = {
  /** User avatar image path */
  avatar: InputMaybe<Scalars['String']['input']>;
  /** Current password required when updating password */
  currentPassword: InputMaybe<Scalars['String']['input']>;
  firstName: InputMaybe<Scalars['String']['input']>;
  lastName: InputMaybe<Scalars['String']['input']>;
  password: InputMaybe<Scalars['String']['input']>;
  passwordConfirmation: InputMaybe<Scalars['String']['input']>;
  role: InputMaybe<UserRole>;
};

export type UpsertIdentityGroupRoleMappingInput = {
  groupDn: Scalars['String']['input'];
  groupName: InputMaybe<Scalars['String']['input']>;
  providerId: Scalars['ID']['input'];
  role: UserRole;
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
  direction: InputMaybe<OrderByDirection>;
  fieldName: InputMaybe<UserOrderByField>;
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
  avatar: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  email: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  lastName: Scalars['String']['output'];
  /** User namespace for real-time events */
  namespace: Maybe<Scalars['String']['output']>;
  role: Scalars['String']['output'];
  /** Assigned role id (custom or system preset); null falls back to the `role` enum tier */
  roleId: Maybe<Scalars['ID']['output']>;
};

export type VmHealthCheckQueueType = {
  __typename?: 'VMHealthCheckQueueType';
  attempts: Scalars['Int']['output'];
  checkType: Scalars['String']['output'];
  completedAt: Maybe<Scalars['DateTimeISO']['output']>;
  createdAt: Scalars['DateTimeISO']['output'];
  error: Maybe<Scalars['String']['output']>;
  executedAt: Maybe<Scalars['DateTimeISO']['output']>;
  executionTimeMs: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  maxAttempts: Scalars['Int']['output'];
  payload: Maybe<Scalars['JSONObject']['output']>;
  priority: Scalars['String']['output'];
  result: Maybe<Scalars['JSONObject']['output']>;
  scheduledFor: Scalars['DateTimeISO']['output'];
  status: Scalars['String']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
};

export type VmHealthSnapshotType = {
  __typename?: 'VMHealthSnapshotType';
  applicationInventory: Maybe<Scalars['JSONObject']['output']>;
  checksCompleted: Scalars['Int']['output'];
  checksFailed: Scalars['Int']['output'];
  createdAt: Scalars['DateTimeISO']['output'];
  customCheckResults: Maybe<Scalars['JSONObject']['output']>;
  defenderStatus: Maybe<Scalars['JSONObject']['output']>;
  diskSpaceInfo: Maybe<Scalars['JSONObject']['output']>;
  errorSummary: Maybe<Scalars['String']['output']>;
  executionTimeMs: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  machineId: Scalars['ID']['output'];
  osType: Maybe<Scalars['String']['output']>;
  overallStatus: Scalars['String']['output'];
  resourceOptInfo: Maybe<Scalars['JSONObject']['output']>;
  snapshotDate: Scalars['DateTimeISO']['output'];
  updatedAt: Scalars['DateTimeISO']['output'];
  windowsUpdateInfo: Maybe<Scalars['JSONObject']['output']>;
};

export type VmHealthStatsType = {
  __typename?: 'VMHealthStatsType';
  errorSnapshots: Scalars['Int']['output'];
  healthySnapshots: Scalars['Int']['output'];
  lastHealthCheck: Maybe<Scalars['DateTimeISO']['output']>;
  lastHealthStatus: Maybe<Scalars['String']['output']>;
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
  data: Maybe<Scalars['JSONObject']['output']>;
  /** Unique identifier for the recommendation */
  id: Scalars['ID']['output'];
  /** ID of the VM this recommendation applies to */
  machineId: Scalars['ID']['output'];
  /** ID of the health snapshot that generated this recommendation, if applicable */
  snapshotId: Maybe<Scalars['ID']['output']>;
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
  keepAlive: Maybe<KeepAliveMetrics>;
  lastMessageTime: Scalars['String']['output'];
  reconnectAttempts: Scalars['Float']['output'];
  vmId: Scalars['String']['output'];
};

export type VmDiagnostics = {
  __typename?: 'VmDiagnostics';
  connectionStats: Maybe<VmConnectionInfo>;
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
  error: Maybe<Scalars['String']['output']>;
  lastFullScanTime: Maybe<Scalars['DateTimeISO']['output']>;
  lastQuickScanTime: Maybe<Scalars['DateTimeISO']['output']>;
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
  daysIncluded: Maybe<Scalars['Float']['output']>;
  error: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  totalCount: Scalars['Int']['output'];
  updates: Array<WindowsUpdateHistoryItem>;
  vmId: Scalars['ID']['output'];
};

export type WindowsUpdateHistoryItem = {
  __typename?: 'WindowsUpdateHistoryItem';
  description: Maybe<Scalars['String']['output']>;
  installDate: Scalars['DateTimeISO']['output'];
  kbArticle: Maybe<Scalars['String']['output']>;
  resultCode: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
  title: Scalars['String']['output'];
};

export type WindowsUpdateInfo = {
  __typename?: 'WindowsUpdateInfo';
  criticalUpdatesCount: Scalars['Int']['output'];
  error: Maybe<Scalars['String']['output']>;
  lastCheckTime: Maybe<Scalars['DateTimeISO']['output']>;
  lastInstallTime: Maybe<Scalars['DateTimeISO']['output']>;
  pendingUpdates: Array<WindowsUpdateItem>;
  pendingUpdatesCount: Scalars['Int']['output'];
  securityUpdatesCount: Scalars['Int']['output'];
  success: Scalars['Boolean']['output'];
  timestamp: Scalars['DateTimeISO']['output'];
  vmId: Scalars['ID']['output'];
};

export type WindowsUpdateItem = {
  __typename?: 'WindowsUpdateItem';
  description: Maybe<Scalars['String']['output']>;
  kbArticle: Maybe<Scalars['String']['output']>;
  severity: Scalars['String']['output'];
  sizeInMB: Scalars['Float']['output'];
  title: Scalars['String']['output'];
};

export type CreateUserMutationVariables = Exact<{
  input: CreateUserInputType;
}>;


export type CreateUserMutation = { __typename?: 'Mutation', createUser: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } };

export type UpdateUserMutationVariables = Exact<{
  input: UpdateUserInputType;
  id: Scalars['String']['input'];
}>;


export type UpdateUserMutation = { __typename?: 'Mutation', updateUser: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } };

export type SetNodeMaintenanceModeMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  enabled: Scalars['Boolean']['input'];
}>;


export type SetNodeMaintenanceModeMutation = { __typename?: 'Mutation', setNodeMaintenanceMode: { __typename?: 'NodeType', id: string, name: string, maintenanceMode: boolean, health: string, updatedAt: string } };

export type MigrateMachineToNodeMutationVariables = Exact<{
  id: Scalars['String']['input'];
  targetNodeId: Scalars['String']['input'];
}>;


export type MigrateMachineToNodeMutation = { __typename?: 'Mutation', migrateMachineToNode: { __typename?: 'MachineMigrationResultType', accepted: boolean, success: boolean, machineId: string, sourceNodeId: string | null, targetNodeId: string, error: string | null } };

export type CreateMachineTemplateMutationVariables = Exact<{
  input: MachineTemplateInputType;
}>;


export type CreateMachineTemplateMutation = { __typename?: 'Mutation', createMachineTemplate: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null, totalMachines: number | null, osType: string | null, goldenImageId: string | null, wallpaperUrl: string | null, powerPlan: string | null, encryptDisk: boolean | null, thinProvisioned: boolean | null, copyOnWrite: boolean | null, gpuEnabled: boolean | null, gpuMode: string | null, gpuVendor: string | null, gpuVramMinMb: number | null, gpuVramMaxMb: number | null, gpuScheduling: string | null, gpuEncoder: string | null, displayMaxRes: string | null, displayFps: number | null, displayMonitors: number | null, displayCodec: string | null, status: string | null, estimatedBootSec: number | null, goldenImage: { __typename?: 'BlueprintGoldenImageSummary', id: string, name: string, status: string, version: number, sizeBytes: number, sealedAt: string | null } | null, applications: Array<{ __typename?: 'MachineTemplateApplicationLink', applicationId: string, name: string | null, parameters: { [key: string]: any } | null }> | null, scripts: Array<{ __typename?: 'MachineTemplateScriptLink', scriptId: string, name: string | null, order: number, inputValues: { [key: string]: any } | null }> | null } };

export type UpdateMachineTemplateMutationVariables = Exact<{
  input: MachineTemplateInputType;
  id: Scalars['String']['input'];
}>;


export type UpdateMachineTemplateMutation = { __typename?: 'Mutation', updateMachineTemplate: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null, totalMachines: number | null, osType: string | null, goldenImageId: string | null, wallpaperUrl: string | null, powerPlan: string | null, encryptDisk: boolean | null, thinProvisioned: boolean | null, copyOnWrite: boolean | null, gpuEnabled: boolean | null, gpuMode: string | null, gpuVendor: string | null, gpuVramMinMb: number | null, gpuVramMaxMb: number | null, gpuScheduling: string | null, gpuEncoder: string | null, displayMaxRes: string | null, displayFps: number | null, displayMonitors: number | null, displayCodec: string | null, status: string | null, estimatedBootSec: number | null, goldenImage: { __typename?: 'BlueprintGoldenImageSummary', id: string, name: string, status: string, version: number, sizeBytes: number, sealedAt: string | null } | null, applications: Array<{ __typename?: 'MachineTemplateApplicationLink', applicationId: string, name: string | null, parameters: { [key: string]: any } | null }> | null, scripts: Array<{ __typename?: 'MachineTemplateScriptLink', scriptId: string, name: string | null, order: number, inputValues: { [key: string]: any } | null }> | null } };

export type DestroyMachineTemplateMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DestroyMachineTemplateMutation = { __typename?: 'Mutation', destroyMachineTemplate: boolean };

export type DestroyMachineTemplateCategoryMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DestroyMachineTemplateCategoryMutation = { __typename?: 'Mutation', destroyMachineTemplateCategory: boolean };

export type CreateMachineMutationVariables = Exact<{
  input: CreateMachineInputType;
}>;


export type CreateMachineMutation = { __typename?: 'Mutation', createMachine: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, userId: string | null, templateId: string | null, createdAt: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } };

export type PowerOnMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type PowerOnMutation = { __typename?: 'Mutation', powerOn: { __typename?: 'SuccessType', success: boolean, message: string } };

export type PowerOffMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type PowerOffMutation = { __typename?: 'Mutation', powerOff: { __typename?: 'SuccessType', success: boolean, message: string } };

export type SuspendMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type SuspendMutation = { __typename?: 'Mutation', suspend: { __typename?: 'SuccessType', success: boolean, message: string } };

export type DestroyMachineMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DestroyMachineMutation = { __typename?: 'Mutation', destroyMachine: { __typename?: 'SuccessType', success: boolean, message: string } };

export type ExecuteCommandMutationVariables = Exact<{
  command: Scalars['String']['input'];
  id: Scalars['String']['input'];
}>;


export type ExecuteCommandMutation = { __typename?: 'Mutation', executeCommand: { __typename?: 'CommandExecutionResponseType', success: boolean, message: string, response: string | null } };

export type UpdateMachineHardwareMutationVariables = Exact<{
  input: UpdateMachineHardwareInput;
}>;


export type UpdateMachineHardwareMutation = { __typename?: 'Mutation', updateMachineHardware: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, userId: string | null, templateId: string | null, createdAt: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } };

export type UpdateMachineNameMutationVariables = Exact<{
  input: UpdateMachineNameInput;
}>;


export type UpdateMachineNameMutation = { __typename?: 'Mutation', updateMachineName: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, userId: string | null, templateId: string | null, createdAt: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } };

export type UpdateMachineUserMutationVariables = Exact<{
  input: UpdateMachineUserInput;
}>;


export type UpdateMachineUserMutation = { __typename?: 'Mutation', updateMachineUser: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, userId: string | null, templateId: string | null, createdAt: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } };

export type MoveMachineMutationVariables = Exact<{
  departmentId: Scalars['String']['input'];
  id: Scalars['String']['input'];
}>;


export type MoveMachineMutation = { __typename?: 'Mutation', moveMachine: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, userId: string | null, templateId: string | null, createdAt: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } };

export type SetupNodeMutationVariables = Exact<{ [key: string]: never; }>;


export type SetupNodeMutation = { __typename?: 'Mutation', setupNode: { __typename?: 'DyummyType', value: string } };

export type CreateDepartmentMutationVariables = Exact<{
  name: Scalars['String']['input'];
  firewallConfig: InputMaybe<CreateDepartmentFirewallInput>;
}>;


export type CreateDepartmentMutation = { __typename?: 'Mutation', createDepartment: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null, firewallPolicy: FirewallPolicy, firewallDefaultConfig: string | null, firewallCustomRules: any | null } };

export type DestroyDepartmentMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DestroyDepartmentMutation = { __typename?: 'Mutation', destroyDepartment: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } };

export type UpdateDepartmentNameMutationVariables = Exact<{
  input: UpdateDepartmentNameInput;
}>;


export type UpdateDepartmentNameMutation = { __typename?: 'Mutation', updateDepartmentName: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } };

export type UpdateDepartmentFirewallPolicyMutationVariables = Exact<{
  departmentId: Scalars['String']['input'];
  input: UpdateDepartmentFirewallPolicyInput;
}>;


export type UpdateDepartmentFirewallPolicyMutation = { __typename?: 'Mutation', updateDepartmentFirewallPolicy: { __typename?: 'DepartmentType', id: string, name: string, firewallPolicy: FirewallPolicy, firewallDefaultConfig: string | null, firewallCustomRules: any | null, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } };

export type CreateMachineTemplateCategoryMutationVariables = Exact<{
  input: MachineTemplateCategoryInputType;
}>;


export type CreateMachineTemplateCategoryMutation = { __typename?: 'Mutation', createMachineTemplateCategory: { __typename?: 'MachineTemplateCategoryType', id: string, name: string, description: string | null, createdAt: string, totalTemplates: number | null, totalMachines: number | null } };

export type UpdateMachineTemplateCategoryMutationVariables = Exact<{
  input: MachineTemplateCategoryInputType;
  id: Scalars['String']['input'];
}>;


export type UpdateMachineTemplateCategoryMutation = { __typename?: 'Mutation', updateMachineTemplateCategory: { __typename?: 'MachineTemplateCategoryType', id: string, name: string, description: string | null, createdAt: string, totalTemplates: number | null, totalMachines: number | null } };

export type CreateApplicationMutationVariables = Exact<{
  input: CreateApplicationInputType;
}>;


export type CreateApplicationMutation = { __typename?: 'Mutation', createApplication: { __typename?: 'ApplicationType', id: string, name: string, description: string | null, os: Array<string>, installCommand: { [key: string]: any }, parameters: { [key: string]: any } | null, createdAt: string } };

export type UpdateApplicationMutationVariables = Exact<{
  input: CreateApplicationInputType;
  id: Scalars['String']['input'];
}>;


export type UpdateApplicationMutation = { __typename?: 'Mutation', updateApplication: { __typename?: 'ApplicationType', id: string, name: string, description: string | null, os: Array<string>, installCommand: { [key: string]: any }, parameters: { [key: string]: any } | null, createdAt: string } };

export type DeleteApplicationMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DeleteApplicationMutation = { __typename?: 'Mutation', deleteApplication: boolean };

export type CreateNetworkMutationVariables = Exact<{
  input: CreateNetworkInput;
}>;


export type CreateNetworkMutation = { __typename?: 'Mutation', createNetwork: boolean };

export type SetNetworkIpRangeMutationVariables = Exact<{
  input: IpRangeInput;
}>;


export type SetNetworkIpRangeMutation = { __typename?: 'Mutation', setNetworkIpRange: boolean };

export type SetNetworkIpMutationVariables = Exact<{
  input: NetworkIpInput;
}>;


export type SetNetworkIpMutation = { __typename?: 'Mutation', setNetworkIp: boolean };

export type SetNetworkBridgeNameMutationVariables = Exact<{
  input: BridgeNameInput;
}>;


export type SetNetworkBridgeNameMutation = { __typename?: 'Mutation', setNetworkBridgeName: boolean };

export type DeleteNetworkMutationVariables = Exact<{
  input: DeleteNetworkInput;
}>;


export type DeleteNetworkMutation = { __typename?: 'Mutation', deleteNetwork: boolean };

export type RunDefenderQuickScanMutationVariables = Exact<{
  vmId: Scalars['ID']['input'];
}>;


export type RunDefenderQuickScanMutation = { __typename?: 'Mutation', runDefenderQuickScan: { __typename?: 'DefenderScanResult', success: boolean, error: string | null, vmId: string, scanType: string, scanDuration: number, threatsFound: number, filesScanned: number, timestamp: string } };

export type PerformDiskCleanupMutationVariables = Exact<{
  vmId: Scalars['ID']['input'];
  drive: Scalars['String']['input'];
  targets: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type PerformDiskCleanupMutation = { __typename?: 'Mutation', performDiskCleanup: { __typename?: 'DiskCleanupResult', success: boolean, error: string | null, vmId: string, drive: string, spaceClearedMB: number, filesDeleted: number, targetsProcessed: Array<string>, timestamp: string } };

export type CreateDepartmentFirewallRuleMutationVariables = Exact<{
  departmentId: Scalars['ID']['input'];
  input: CreateFirewallRuleInput;
}>;


export type CreateDepartmentFirewallRuleMutation = { __typename?: 'Mutation', createDepartmentFirewallRule: { __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string } };

export type CreateVmFirewallRuleMutationVariables = Exact<{
  vmId: Scalars['ID']['input'];
  input: CreateFirewallRuleInput;
}>;


export type CreateVmFirewallRuleMutation = { __typename?: 'Mutation', createVMFirewallRule: { __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string } };

export type UpdateFirewallRuleMutationVariables = Exact<{
  ruleId: Scalars['ID']['input'];
  input: UpdateFirewallRuleInput;
}>;


export type UpdateFirewallRuleMutation = { __typename?: 'Mutation', updateFirewallRule: { __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string } };

export type DeleteFirewallRuleMutationVariables = Exact<{
  ruleId: Scalars['ID']['input'];
}>;


export type DeleteFirewallRuleMutation = { __typename?: 'Mutation', deleteFirewallRule: boolean };

export type FlushFirewallRulesMutationVariables = Exact<{
  vmId: Scalars['ID']['input'];
}>;


export type FlushFirewallRulesMutation = { __typename?: 'Mutation', flushFirewallRules: { __typename?: 'FlushResultType', success: boolean, vmId: string, rulesApplied: number, libvirtFilterName: string, timestamp: string } };

export type SyncFirewallToLibvirtMutationVariables = Exact<{ [key: string]: never; }>;


export type SyncFirewallToLibvirtMutation = { __typename?: 'Mutation', syncFirewallToLibvirt: { __typename?: 'SyncResultType', success: boolean, filtersCreated: number, filtersUpdated: number, vmsUpdated: number, errors: Array<string> } };

export type CleanupInfinibayFirewallMutationVariables = Exact<{ [key: string]: never; }>;


export type CleanupInfinibayFirewallMutation = { __typename?: 'Mutation', cleanupInfinibayFirewall: { __typename?: 'CleanupResultType', success: boolean, filtersRemoved: number, filterNames: Array<string> } };

export type CreateScriptMutationVariables = Exact<{
  input: CreateScriptInput;
}>;


export type CreateScriptMutation = { __typename?: 'Mutation', createScript: { __typename?: 'ScriptResponseType', success: boolean, message: string | null, error: string | null, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null, fileName: string, category: string | null, tags: Array<string>, os: Array<Os>, shell: ShellType, hasInputs: boolean, inputCount: number, createdAt: string, updatedAt: string, createdBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null } | null } };

export type UpdateScriptMutationVariables = Exact<{
  input: UpdateScriptInput;
}>;


export type UpdateScriptMutation = { __typename?: 'Mutation', updateScript: { __typename?: 'ScriptResponseType', success: boolean, message: string | null, error: string | null, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null, fileName: string, category: string | null, tags: Array<string>, os: Array<Os>, shell: ShellType, hasInputs: boolean, inputCount: number, content: string | null, createdAt: string, updatedAt: string, parsedInputs: Array<{ __typename?: 'ScriptInputType', name: string, type: string, label: string, description: string | null, required: boolean, default: any | null, options: Array<{ __typename?: 'InputOptionType', label: string, value: string }> | null }> } | null } };

export type DeleteScriptMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  force: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type DeleteScriptMutation = { __typename?: 'Mutation', deleteScript: { __typename?: 'ScriptResponseType', success: boolean, message: string | null, error: string | null } };

export type AssignScriptToDepartmentMutationVariables = Exact<{
  scriptId: Scalars['ID']['input'];
  departmentId: Scalars['ID']['input'];
}>;


export type AssignScriptToDepartmentMutation = { __typename?: 'Mutation', assignScriptToDepartment: boolean };

export type UnassignScriptFromDepartmentMutationVariables = Exact<{
  scriptId: Scalars['ID']['input'];
  departmentId: Scalars['ID']['input'];
}>;


export type UnassignScriptFromDepartmentMutation = { __typename?: 'Mutation', unassignScriptFromDepartment: boolean };

export type ExecuteScriptMutationVariables = Exact<{
  input: ExecuteScriptInput;
}>;


export type ExecuteScriptMutation = { __typename?: 'Mutation', executeScript: { __typename?: 'ScriptExecutionResponseType', success: boolean, message: string | null, error: string | null, execution: { __typename?: 'ScriptExecutionType', id: string, executionType: ExecutionType, status: ExecutionStatus, inputValues: any, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string }, machine: { __typename?: 'MachineType', id: string, name: string } } | null } };

export type CancelScriptExecutionMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type CancelScriptExecutionMutation = { __typename?: 'Mutation', cancelScriptExecution: { __typename?: 'ScriptExecutionResponseType', success: boolean, message: string | null, error: string | null, execution: { __typename?: 'ScriptExecutionType', id: string, status: ExecutionStatus, completedAt: string | null, error: string | null } | null } };

export type ScheduleScriptMutationVariables = Exact<{
  input: ScheduleScriptInput;
}>;


export type ScheduleScriptMutation = { __typename?: 'Mutation', scheduleScript: { __typename?: 'ScheduleScriptResponseType', success: boolean, message: string | null, error: string | null, executionIds: Array<string> | null, executions: Array<{ __typename?: 'ScheduledScriptType', id: string, status: ExecutionStatus, executionType: ExecutionType, scheduledFor: string | null, repeatIntervalMinutes: number | null, maxExecutions: number | null, executionCount: number, scheduleType: ScheduleType, nextExecutionAt: string | null, isActive: boolean, inputValues: any, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string }, machine: { __typename?: 'MachineType', id: string, name: string, status: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null }> | null } };

export type UpdateScheduledScriptMutationVariables = Exact<{
  input: UpdateScheduledScriptInput;
}>;


export type UpdateScheduledScriptMutation = { __typename?: 'Mutation', updateScheduledScript: { __typename?: 'ScheduleScriptResponseType', success: boolean, message: string | null, error: string | null, executionIds: Array<string> | null, executions: Array<{ __typename?: 'ScheduledScriptType', id: string, status: ExecutionStatus, executionType: ExecutionType, scheduledFor: string | null, repeatIntervalMinutes: number | null, maxExecutions: number | null, executionCount: number, scheduleType: ScheduleType, nextExecutionAt: string | null, isActive: boolean, inputValues: any, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string }, machine: { __typename?: 'MachineType', id: string, name: string, status: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null }> | null } };

export type CancelScheduledScriptMutationVariables = Exact<{
  executionId: Scalars['ID']['input'];
}>;


export type CancelScheduledScriptMutation = { __typename?: 'Mutation', cancelScheduledScript: { __typename?: 'ScheduleScriptResponseType', success: boolean, message: string | null, error: string | null } };

export type CreateIdentityProviderMutationVariables = Exact<{
  input: CreateIdentityProviderInput;
}>;


export type CreateIdentityProviderMutation = { __typename?: 'Mutation', createIdentityProvider: { __typename?: 'IdentityProviderType', id: string, name: string, providerType: IdentityProviderKind, status: IdentityProviderState, enabled: boolean, domain: string | null, host: string, port: number, useTls: boolean, tlsCa: string | null, tlsInsecureSkipVerify: boolean, baseDn: string, bindDn: string | null, hasBindPassword: boolean, userFilter: string | null, groupFilter: string | null, attributes: { [key: string]: any } | null, lastTestAt: string | null, lastSyncAt: string | null, lastError: string | null, createdAt: string, updatedAt: string } };

export type UpdateIdentityProviderMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: UpdateIdentityProviderInput;
}>;


export type UpdateIdentityProviderMutation = { __typename?: 'Mutation', updateIdentityProvider: { __typename?: 'IdentityProviderType', id: string, name: string, providerType: IdentityProviderKind, status: IdentityProviderState, enabled: boolean, domain: string | null, host: string, port: number, useTls: boolean, tlsCa: string | null, tlsInsecureSkipVerify: boolean, baseDn: string, bindDn: string | null, hasBindPassword: boolean, userFilter: string | null, groupFilter: string | null, attributes: { [key: string]: any } | null, lastTestAt: string | null, lastSyncAt: string | null, lastError: string | null, createdAt: string, updatedAt: string } };

export type DeleteIdentityProviderMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type DeleteIdentityProviderMutation = { __typename?: 'Mutation', deleteIdentityProvider: boolean };

export type TestIdentityProviderMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type TestIdentityProviderMutation = { __typename?: 'Mutation', testIdentityProvider: { __typename?: 'IdentityProviderConnectionResultType', success: boolean, message: string, latencyMs: number | null, provider: { __typename?: 'IdentityProviderType', id: string, name: string, providerType: IdentityProviderKind, status: IdentityProviderState, enabled: boolean, lastTestAt: string | null, lastError: string | null } | null } };

export type TestIdentityProviderConfigMutationVariables = Exact<{
  input: CreateIdentityProviderInput;
}>;


export type TestIdentityProviderConfigMutation = { __typename?: 'Mutation', testIdentityProviderConfig: { __typename?: 'IdentityProviderConnectionResultType', success: boolean, message: string, latencyMs: number | null } };

export type SyncIdentityProviderMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type SyncIdentityProviderMutation = { __typename?: 'Mutation', syncIdentityProvider: { __typename?: 'IdentityProviderSyncResultType', success: boolean, message: string, syncRunId: string, usersCreated: number, usersUpdated: number, usersDisabled: number, groupsSeen: number, provider: { __typename?: 'IdentityProviderType', id: string, status: IdentityProviderState, lastSyncAt: string | null, lastError: string | null } | null } };

export type UpsertIdentityGroupRoleMappingMutationVariables = Exact<{
  input: UpsertIdentityGroupRoleMappingInput;
}>;


export type UpsertIdentityGroupRoleMappingMutation = { __typename?: 'Mutation', upsertIdentityGroupRoleMapping: { __typename?: 'IdentityGroupRoleMappingType', id: string, providerId: string, groupDn: string, groupName: string, role: UserRole, createdAt: string, updatedAt: string } };

export type DeleteIdentityGroupRoleMappingMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type DeleteIdentityGroupRoleMappingMutation = { __typename?: 'Mutation', deleteIdentityGroupRoleMapping: boolean };

export type RefreshTokenMutationVariables = Exact<{
  refreshToken: Scalars['String']['input'];
}>;


export type RefreshTokenMutation = { __typename?: 'Mutation', refreshToken: { __typename?: 'RefreshAuthResponse', token: string, refreshToken: string, expiresIn: number } };

export type LogoutMutationVariables = Exact<{ [key: string]: never; }>;


export type LogoutMutation = { __typename?: 'Mutation', logout: boolean };

export type RoleFieldsFragment = { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> };

export type SetRolePermissionMutationVariables = Exact<{
  input: SetRolePermissionInput;
}>;


export type SetRolePermissionMutation = { __typename?: 'Mutation', setRolePermission: { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type RemoveRolePermissionMutationVariables = Exact<{
  input: RemoveRolePermissionInput;
}>;


export type RemoveRolePermissionMutation = { __typename?: 'Mutation', removeRolePermission: { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type CreateRoleMutationVariables = Exact<{
  input: CreateRoleInput;
}>;


export type CreateRoleMutation = { __typename?: 'Mutation', createRole: { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type UpdateRoleMutationVariables = Exact<{
  input: UpdateRoleInput;
}>;


export type UpdateRoleMutation = { __typename?: 'Mutation', updateRole: { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type DeleteRoleMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DeleteRoleMutation = { __typename?: 'Mutation', deleteRole: boolean };

export type ResetRoleToDefaultMutationVariables = Exact<{
  roleId: Scalars['String']['input'];
}>;


export type ResetRoleToDefaultMutation = { __typename?: 'Mutation', resetRoleToDefault: { __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type AssignUserRoleMutationVariables = Exact<{
  input: AssignUserRoleInput;
}>;


export type AssignUserRoleMutation = { __typename?: 'Mutation', assignUserRole: boolean };

export type SetUserPermissionOverrideMutationVariables = Exact<{
  input: SetUserPermissionOverrideInput;
}>;


export type SetUserPermissionOverrideMutation = { __typename?: 'Mutation', setUserPermissionOverride: { __typename?: 'UserPermissionOverrideType', id: string, userId: string, permission: string, scope: PermissionScope, effect: GrantEffect } };

export type ClearUserPermissionOverrideMutationVariables = Exact<{
  userId: Scalars['String']['input'];
  permission: Scalars['String']['input'];
}>;


export type ClearUserPermissionOverrideMutation = { __typename?: 'Mutation', clearUserPermissionOverride: boolean };

export type CreateBackupMutationVariables = Exact<{
  input: CreateBackupInput;
}>;


export type CreateBackupMutation = { __typename?: 'Mutation', createBackup: { __typename?: 'BackupResult', success: boolean, backupId: string | null, vmId: string | null, type: BackupType | null, totalSize: number | null, durationMs: number | null, error: string | null } };

export type RestoreBackupMutationVariables = Exact<{
  input: RestoreBackupInput;
}>;


export type RestoreBackupMutation = { __typename?: 'Mutation', restoreBackup: { __typename?: 'BackupRestoreResult', success: boolean, backupId: string | null, vmId: string | null, restoredDiskPaths: Array<string> | null, durationMs: number | null, error: string | null } };

export type DeleteBackupMutationVariables = Exact<{
  input: DeleteBackupInput;
}>;


export type DeleteBackupMutation = { __typename?: 'Mutation', deleteBackup: { __typename?: 'SuccessType', success: boolean, message: string } };

export type CreateBackupScheduleMutationVariables = Exact<{
  input: CreateScheduleInput;
}>;


export type CreateBackupScheduleMutation = { __typename?: 'Mutation', createBackupSchedule: { __typename?: 'BackupSchedule', id: string, scheduleId: string, vmId: string, type: BackupType, cronExpression: string, retentionCount: number, destinationDir: string, compression: BackupCompression, enabled: boolean, label: string | null, nextRunAt: string | null, createdAt: string, updatedAt: string } };

export type UpdateBackupScheduleMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: UpdateScheduleInput;
}>;


export type UpdateBackupScheduleMutation = { __typename?: 'Mutation', updateBackupSchedule: { __typename?: 'BackupSchedule', id: string, scheduleId: string, vmId: string, type: BackupType, cronExpression: string, retentionCount: number, destinationDir: string, compression: BackupCompression, enabled: boolean, label: string | null, nextRunAt: string | null, updatedAt: string } };

export type DeleteBackupScheduleMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type DeleteBackupScheduleMutation = { __typename?: 'Mutation', deleteBackupSchedule: { __typename?: 'SuccessType', success: boolean, message: string } };

export type ApproveNodeMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  pairingCode: InputMaybe<Scalars['String']['input']>;
}>;


export type ApproveNodeMutation = { __typename?: 'Mutation', approveNode: boolean };

export type RejectNodeMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  stopRunningVms: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type RejectNodeMutation = { __typename?: 'Mutation', rejectNode: boolean };

export type DeleteNodeMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  stopRunningVms: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type DeleteNodeMutation = { __typename?: 'Mutation', deleteNode: boolean };

export type EnablePackageMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type EnablePackageMutation = { __typename?: 'Mutation', enablePackage: { __typename?: 'PackageType', id: string, name: string, version: string, displayName: string, description: string | null, author: string, license: string, isBuiltin: boolean, isEnabled: boolean, capabilities: { [key: string]: any } | null, installedAt: string, updatedAt: string, checkers: Array<{ __typename?: 'PackageCheckerType', id: string, name: string, type: string, dataNeeds: Array<string>, isEnabled: boolean }> } | null };

export type DisablePackageMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type DisablePackageMutation = { __typename?: 'Mutation', disablePackage: { __typename?: 'PackageType', id: string, name: string, version: string, displayName: string, description: string | null, author: string, license: string, isBuiltin: boolean, isEnabled: boolean, capabilities: { [key: string]: any } | null, installedAt: string, updatedAt: string, checkers: Array<{ __typename?: 'PackageCheckerType', id: string, name: string, type: string, dataNeeds: Array<string>, isEnabled: boolean }> } | null };

export type UninstallPackageMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type UninstallPackageMutation = { __typename?: 'Mutation', uninstallPackage: boolean };

export type RecommendationResolutionFieldsFragment = { __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string };

export type ResolveRecommendationMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  actionKey: Scalars['String']['input'];
  params: InputMaybe<ResolveRecommendationParamsInput>;
}>;


export type ResolveRecommendationMutation = { __typename?: 'Mutation', resolveRecommendation: { __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string } };

export type CancelResolutionMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type CancelResolutionMutation = { __typename?: 'Mutation', cancelResolution: { __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string } };

export type RecommendationResolutionQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type RecommendationResolutionQuery = { __typename?: 'Query', recommendationResolution: { __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string } | null };

export type ActiveResolutionsForMachineQueryVariables = Exact<{
  machineId: Scalars['ID']['input'];
}>;


export type ActiveResolutionsForMachineQuery = { __typename?: 'Query', activeResolutionsForMachine: Array<{ __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string }> };

export type ResolutionHistoryForMachineQueryVariables = Exact<{
  machineId: Scalars['ID']['input'];
  limit: InputMaybe<Scalars['Int']['input']>;
}>;


export type ResolutionHistoryForMachineQuery = { __typename?: 'Query', resolutionHistoryForMachine: Array<{ __typename?: 'RecommendationResolutionType', id: string, recommendationId: string, machineId: string, actionKey: string, status: ResolutionStatus, progress: number, progressMessage: string | null, params: { [key: string]: any } | null, result: { [key: string]: any } | null, error: string | null, triggeredByUserId: string, startedAt: string | null, completedAt: string | null, createdAt: string, updatedAt: string }> };

export type CreateMaintenanceTaskMutationVariables = Exact<{
  input: CreateMaintenanceTaskInput;
}>;


export type CreateMaintenanceTaskMutation = { __typename?: 'Mutation', createMaintenanceTask: { __typename?: 'MaintenanceTaskResponse', success: boolean, message: string | null, error: string | null, task: { __typename?: 'MaintenanceTask', id: string, machineId: string, taskType: MaintenanceTaskType, name: string, description: string | null, isEnabled: boolean, isRecurring: boolean, cronSchedule: string | null, nextRunAt: string | null, lastRunAt: string | null, runAt: string | null, executionStatus: string, parameters: { [key: string]: any } | null, createdByUserId: string, createdAt: string, updatedAt: string } | null } };

export type UpdateMaintenanceTaskMutationVariables = Exact<{
  input: UpdateMaintenanceTaskInput;
}>;


export type UpdateMaintenanceTaskMutation = { __typename?: 'Mutation', updateMaintenanceTask: { __typename?: 'MaintenanceTaskResponse', success: boolean, message: string | null, error: string | null, task: { __typename?: 'MaintenanceTask', id: string, machineId: string, taskType: MaintenanceTaskType, name: string, description: string | null, isEnabled: boolean, isRecurring: boolean, cronSchedule: string | null, nextRunAt: string | null, lastRunAt: string | null, runAt: string | null, executionStatus: string, parameters: { [key: string]: any } | null, createdByUserId: string, createdAt: string, updatedAt: string } | null } };

export type DeleteMaintenanceTaskMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type DeleteMaintenanceTaskMutation = { __typename?: 'Mutation', deleteMaintenanceTask: { __typename?: 'MaintenanceTaskResponse', success: boolean, message: string | null, error: string | null } };

export type ExecuteMaintenanceTaskMutationVariables = Exact<{
  taskId: Scalars['ID']['input'];
}>;


export type ExecuteMaintenanceTaskMutation = { __typename?: 'Mutation', executeMaintenanceTask: { __typename?: 'MaintenanceExecutionResponse', success: boolean, message: string | null, error: string | null, execution: { __typename?: 'MaintenanceHistory', id: string, taskId: string | null, machineId: string, taskType: MaintenanceTaskType, status: MaintenanceStatus, triggeredBy: MaintenanceTrigger, executedByUserId: string | null, executedAt: string, duration: number | null, result: { [key: string]: any } | null, error: string | null, parameters: { [key: string]: any } | null } | null } };

export type ExecuteImmediateMaintenanceMutationVariables = Exact<{
  input: ExecuteMaintenanceInput;
}>;


export type ExecuteImmediateMaintenanceMutation = { __typename?: 'Mutation', executeImmediateMaintenance: { __typename?: 'MaintenanceExecutionResponse', success: boolean, message: string | null, error: string | null, execution: { __typename?: 'MaintenanceHistory', id: string, taskId: string | null, machineId: string, taskType: MaintenanceTaskType, status: MaintenanceStatus, triggeredBy: MaintenanceTrigger, executedByUserId: string | null, executedAt: string, duration: number | null, result: { [key: string]: any } | null, error: string | null, parameters: { [key: string]: any } | null } | null } };

export type ToggleMaintenanceTaskMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  enabled: Scalars['Boolean']['input'];
}>;


export type ToggleMaintenanceTaskMutation = { __typename?: 'Mutation', toggleMaintenanceTask: { __typename?: 'MaintenanceTaskResponse', success: boolean, message: string | null, error: string | null, task: { __typename?: 'MaintenanceTask', id: string, machineId: string, taskType: MaintenanceTaskType, name: string, description: string | null, isEnabled: boolean, isRecurring: boolean, cronSchedule: string | null, nextRunAt: string | null, lastRunAt: string | null, runAt: string | null, executionStatus: string, parameters: { [key: string]: any } | null, createdByUserId: string, createdAt: string, updatedAt: string } | null } };

export type RestartMachineMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type RestartMachineMutation = { __typename?: 'Mutation', restartMachine: { __typename?: 'SuccessType', success: boolean, message: string } };

export type ForcePowerOffMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type ForcePowerOffMutation = { __typename?: 'Mutation', forcePowerOff: { __typename?: 'SuccessType', success: boolean, message: string } };

export type ResetMachineMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type ResetMachineMutation = { __typename?: 'Mutation', resetMachine: { __typename?: 'SuccessType', success: boolean, message: string } };

export type PowerOnMachineMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type PowerOnMachineMutation = { __typename?: 'Mutation', powerOn: { __typename?: 'SuccessType', success: boolean, message: string } };

export type PowerOffMachineMutationVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type PowerOffMachineMutation = { __typename?: 'Mutation', powerOff: { __typename?: 'SuccessType', success: boolean, message: string } };

export type ManagePackageMutationVariables = Exact<{
  input: PackageManagementInput;
}>;


export type ManagePackageMutation = { __typename?: 'Mutation', managePackage: { __typename?: 'PackageManagementResult', success: boolean, message: string, stdout: string | null, stderr: string | null, error: string | null, packages: Array<{ __typename?: 'PackageInfo', name: string, version: string, description: string | null, installed: boolean, publisher: string | null, source: string | null }> | null } };

export type InstallPackageMutationVariables = Exact<{
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
}>;


export type InstallPackageMutation = { __typename?: 'Mutation', installPackage: { __typename?: 'CommandResult', success: boolean, output: string | null, stdout: string | null, stderr: string | null, error: string | null } };

export type RemovePackageMutationVariables = Exact<{
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
}>;


export type RemovePackageMutation = { __typename?: 'Mutation', removePackage: { __typename?: 'CommandResult', success: boolean, output: string | null, stdout: string | null, stderr: string | null, error: string | null } };

export type UpdatePackageMutationVariables = Exact<{
  machineId: Scalars['ID']['input'];
  packageName: Scalars['String']['input'];
}>;


export type UpdatePackageMutation = { __typename?: 'Mutation', updatePackage: { __typename?: 'CommandResult', success: boolean, output: string | null, stdout: string | null, stderr: string | null, error: string | null } };

export type KillProcessMutationVariables = Exact<{
  machineId: Scalars['String']['input'];
  pid: Scalars['Int']['input'];
  force?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type KillProcessMutation = { __typename?: 'Mutation', killProcess: { __typename?: 'ProcessControlResult', success: boolean, message: string, pid: number | null, processName: string | null, error: string | null } };

export type KillProcessesMutationVariables = Exact<{
  machineId: Scalars['String']['input'];
  pids: Array<Scalars['Int']['input']> | Scalars['Int']['input'];
  force?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type KillProcessesMutation = { __typename?: 'Mutation', killProcesses: Array<{ __typename?: 'ProcessControlResult', success: boolean, message: string, pid: number | null, processName: string | null, error: string | null }> };

export type ExecuteImmediateMaintenanceFromRecommendationsMutationVariables = Exact<{
  input: ExecuteMaintenanceInput;
}>;


export type ExecuteImmediateMaintenanceFromRecommendationsMutation = { __typename?: 'Mutation', executeImmediateMaintenance: { __typename?: 'MaintenanceExecutionResponse', success: boolean, error: string | null, message: string | null, execution: { __typename?: 'MaintenanceHistory', id: string, machineId: string, taskType: MaintenanceTaskType, status: MaintenanceStatus, executedAt: string, duration: number | null, result: { [key: string]: any } | null } | null } };

export type CreateMaintenanceTaskFromRecommendationsMutationVariables = Exact<{
  input: CreateMaintenanceTaskInput;
}>;


export type CreateMaintenanceTaskFromRecommendationsMutation = { __typename?: 'Mutation', createMaintenanceTask: { __typename?: 'MaintenanceTaskResponse', success: boolean, error: string | null, message: string | null, task: { __typename?: 'MaintenanceTask', id: string, name: string, description: string | null, taskType: MaintenanceTaskType, machineId: string, isEnabled: boolean, isRecurring: boolean, runAt: string | null, cronSchedule: string | null, createdAt: string } | null } };

export type DismissRecommendationMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type DismissRecommendationMutation = { __typename?: 'Mutation', dismissRecommendation: { __typename?: 'DismissRecommendationResult', success: boolean, dismissedCount: number | null, error: string | null } };

export type DismissAllRecommendationsMutationVariables = Exact<{ [key: string]: never; }>;


export type DismissAllRecommendationsMutation = { __typename?: 'Mutation', dismissAllRecommendations: { __typename?: 'DismissRecommendationResult', success: boolean, dismissedCount: number | null, error: string | null } };

export type SnoozeRecommendationMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  duration: Scalars['String']['input'];
}>;


export type SnoozeRecommendationMutation = { __typename?: 'Mutation', snoozeRecommendation: { __typename?: 'SnoozeRecommendationResult', success: boolean, snoozedCount: number | null, snoozedUntil: string | null, error: string | null } };

export type SnoozeAllRecommendationsMutationVariables = Exact<{
  duration: Scalars['String']['input'];
}>;


export type SnoozeAllRecommendationsMutation = { __typename?: 'Mutation', snoozeAllRecommendations: { __typename?: 'SnoozeRecommendationResult', success: boolean, snoozedCount: number | null, snoozedUntil: string | null, error: string | null } };

export type CreateSnapshotMutationVariables = Exact<{
  input: CreateSnapshotInput;
}>;


export type CreateSnapshotMutation = { __typename?: 'Mutation', createSnapshot: { __typename?: 'SnapshotResult', success: boolean, message: string, snapshot: { __typename?: 'Snapshot', id: string, name: string, description: string | null, vmId: string, vmName: string, createdAt: string, isCurrent: boolean, parentId: string | null, hasMetadata: boolean, state: string } | null } };

export type RestoreSnapshotMutationVariables = Exact<{
  input: RestoreSnapshotInput;
}>;


export type RestoreSnapshotMutation = { __typename?: 'Mutation', restoreSnapshot: { __typename?: 'SuccessType', success: boolean, message: string } };

export type DeleteSnapshotMutationVariables = Exact<{
  input: DeleteSnapshotInput;
}>;


export type DeleteSnapshotMutation = { __typename?: 'Mutation', deleteSnapshot: { __typename?: 'SuccessType', success: boolean, message: string } };

export type CurrentUserQueryVariables = Exact<{ [key: string]: never; }>;


export type CurrentUserQuery = { __typename?: 'Query', currentUser: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string, namespace: string | null } | null };

export type UserQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type UserQuery = { __typename?: 'Query', user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } };

export type UsersQueryVariables = Exact<{
  pagination: InputMaybe<PaginationInputType>;
  orderBy: InputMaybe<UserOrderByInputType>;
}>;


export type UsersQuery = { __typename?: 'Query', users: Array<{ __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, roleId: string | null, email: string, avatar: string | null, createdAt: string }> };

export type MachineTemplateQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type MachineTemplateQuery = { __typename?: 'Query', machineTemplate: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null, totalMachines: number | null, osType: string | null, goldenImageId: string | null, wallpaperUrl: string | null, powerPlan: string | null, encryptDisk: boolean | null, thinProvisioned: boolean | null, copyOnWrite: boolean | null, gpuEnabled: boolean | null, gpuMode: string | null, gpuVendor: string | null, gpuVramMinMb: number | null, gpuVramMaxMb: number | null, gpuScheduling: string | null, gpuEncoder: string | null, displayMaxRes: string | null, displayFps: number | null, displayMonitors: number | null, displayCodec: string | null, status: string | null, estimatedBootSec: number | null, goldenImage: { __typename?: 'BlueprintGoldenImageSummary', id: string, name: string, status: string, version: number, sizeBytes: number, sealedAt: string | null } | null, applications: Array<{ __typename?: 'MachineTemplateApplicationLink', applicationId: string, name: string | null, parameters: { [key: string]: any } | null }> | null, scripts: Array<{ __typename?: 'MachineTemplateScriptLink', scriptId: string, name: string | null, order: number, inputValues: { [key: string]: any } | null }> | null } | null };

export type MachineTemplatesQueryVariables = Exact<{
  orderBy: InputMaybe<MachineTemplateOrderBy>;
  pagination: InputMaybe<PaginationInputType>;
}>;


export type MachineTemplatesQuery = { __typename?: 'Query', machineTemplates: Array<{ __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null, totalMachines: number | null, osType: string | null, goldenImageId: string | null, wallpaperUrl: string | null, powerPlan: string | null, encryptDisk: boolean | null, thinProvisioned: boolean | null, copyOnWrite: boolean | null, gpuEnabled: boolean | null, gpuMode: string | null, gpuVendor: string | null, gpuVramMinMb: number | null, gpuVramMaxMb: number | null, gpuScheduling: string | null, gpuEncoder: string | null, displayMaxRes: string | null, displayFps: number | null, displayMonitors: number | null, displayCodec: string | null, status: string | null, estimatedBootSec: number | null, goldenImage: { __typename?: 'BlueprintGoldenImageSummary', id: string, name: string, status: string, version: number, sizeBytes: number, sealedAt: string | null } | null, applications: Array<{ __typename?: 'MachineTemplateApplicationLink', applicationId: string, name: string | null, parameters: { [key: string]: any } | null }> | null, scripts: Array<{ __typename?: 'MachineTemplateScriptLink', scriptId: string, name: string | null, order: number, inputValues: { [key: string]: any } | null }> | null }> };

export type EstimateBlueprintDensityQueryVariables = Exact<{
  input: BlueprintDensityInput;
}>;


export type EstimateBlueprintDensityQuery = { __typename?: 'Query', estimateBlueprintDensity: Array<{ __typename?: 'NodeDensityEstimate', nodeId: string, nodeName: string, nodeStatus: string, totalCores: number, totalRamGb: number, allocatedCores: number, allocatedRamGb: number, totalVramMb: number, allocatedVramMb: number, gpuCount: number, gpuSummary: string, maxVmsFit: number, cpuUsagePct: number, ramUsagePct: number, vramUsagePct: number, bottleneck: string, estimatedBootSec: number }> };

export type MachineQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type MachineQuery = { __typename?: 'Query', machine: { __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, status: string, setupComplete: boolean, nodeId: string | null, userId: string | null, templateId: string | null, poolId: string | null, goldenImageBuildId: string | null, createdAt: string | null, localIP: string | null, publicIP: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null } | null };

export type MachinesQueryVariables = Exact<{
  orderBy: InputMaybe<MachineOrderBy>;
  pagination: InputMaybe<PaginationInputType>;
}>;


export type MachinesQuery = { __typename?: 'Query', machines: Array<{ __typename?: 'Machine', id: string, name: string, configuration: { [key: string]: any } | null, cpuCores: number | null, ramGB: number | null, os: string, status: string, setupComplete: boolean, nodeId: string | null, userId: string | null, templateId: string | null, poolId: string | null, goldenImageBuildId: string | null, createdAt: string | null, localIP: string | null, publicIP: string | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number, createdAt: string, categoryId: string | null } | null, department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, totalMachines: number | null } | null, user: { __typename?: 'UserType', id: string, firstName: string, lastName: string, role: string, email: string, avatar: string | null, createdAt: string } | null }> };

export type GraphicConnectionQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type GraphicConnectionQuery = { __typename?: 'Query', graphicConnection: { __typename?: 'GraphicConfigurationType', link: string, password: string, protocol: string } | null };

export type CheckSetupStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type CheckSetupStatusQuery = { __typename?: 'Query', checkSetupStatus: { __typename?: 'DyummyType', value: string } };

export type DepartmentsQueryVariables = Exact<{ [key: string]: never; }>;


export type DepartmentsQuery = { __typename?: 'Query', departments: Array<{ __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, firewallPolicy: FirewallPolicy, firewallDefaultConfig: string | null, totalMachines: number | null }> };

export type DepartmentQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type DepartmentQuery = { __typename?: 'Query', department: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, firewallPolicy: FirewallPolicy, firewallDefaultConfig: string | null, totalMachines: number | null } | null };

export type FindDepartmentByNameQueryVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type FindDepartmentByNameQuery = { __typename?: 'Query', findDepartmentByName: { __typename?: 'DepartmentType', id: string, name: string, createdAt: string, internetSpeed: number | null, ipSubnet: string | null, firewallPolicy: FirewallPolicy, firewallDefaultConfig: string | null, totalMachines: number | null } | null };

export type MachineTemplateCategoriesQueryVariables = Exact<{ [key: string]: never; }>;


export type MachineTemplateCategoriesQuery = { __typename?: 'Query', machineTemplateCategories: Array<{ __typename?: 'MachineTemplateCategoryType', id: string, name: string, description: string | null, createdAt: string, totalTemplates: number | null, totalMachines: number | null }> };

export type MachineTemplateCategoryQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type MachineTemplateCategoryQuery = { __typename?: 'Query', machineTemplateCategory: { __typename?: 'MachineTemplateCategoryType', id: string, name: string, description: string | null, createdAt: string, totalTemplates: number | null, totalMachines: number | null } | null };

export type ApplicationsQueryVariables = Exact<{ [key: string]: never; }>;


export type ApplicationsQuery = { __typename?: 'Query', applications: Array<{ __typename?: 'ApplicationType', id: string, name: string, description: string | null, os: Array<string>, installCommand: { [key: string]: any }, parameters: { [key: string]: any } | null, icon: string | null, createdAt: string }> };

export type ApplicationQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type ApplicationQuery = { __typename?: 'Query', application: { __typename?: 'ApplicationType', id: string, name: string, description: string | null, os: Array<string>, installCommand: { [key: string]: any }, parameters: { [key: string]: any } | null, icon: string | null, createdAt: string } | null };

export type GetGraphicsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetGraphicsQuery = { __typename?: 'Query', getGraphics: Array<{ __typename?: 'GPU', pciBus: string, vendor: string, model: string, memory: number, passthroughReady: boolean, passthroughBlockedReason: string | null, renderNode: string | null, sharedReady: boolean | null, vramTotalMb: number | null, vramUsedMb: number | null, vramUsableMb: number | null, vramReservedMinMb: number | null, vramAllocatedCurrentMb: number | null, vramBurstFreeMb: number | null, utilizationPercent: number | null, activeVmCount: number | null, maxSharedVms: number | null }> };

export type GpuPoolTelemetryQueryVariables = Exact<{ [key: string]: never; }>;


export type GpuPoolTelemetryQuery = { __typename?: 'Query', gpuPoolTelemetry: { __typename?: 'GpuPoolTelemetry', enabled: boolean, driDir: string, maxVmsPerGpu: number, totalGpus: number, sharedReadyGpus: number, totalVramMb: number, usedVramMb: number, totalUsableVramMb: number, totalReservedMinVramMb: number, totalBurstFreeVramMb: number, totalActiveVms: number, totalCapacityVms: number, gpus: Array<{ __typename?: 'GPU', renderNode: string | null, pciBus: string, model: string, vendor: string, sharedReady: boolean | null, vramTotalMb: number | null, vramUsedMb: number | null, vramUsableMb: number | null, vramReservedMinMb: number | null, vramAllocatedCurrentMb: number | null, vramBurstFreeMb: number | null, utilizationPercent: number | null, activeVmCount: number | null, maxSharedVms: number | null }> } };

export type GetSystemResourcesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSystemResourcesQuery = { __typename?: 'Query', getSystemResources: { __typename?: 'SystemResources', cpu: { __typename?: 'SystemResourceCPU', total: number, available: number, usagePercent: number | null }, memory: { __typename?: 'SystemResourceMemory', total: number, available: number }, disk: { __typename?: 'SystemResourceDisk', total: number, available: number, used: number } } };

export type NetworksQueryVariables = Exact<{ [key: string]: never; }>;


export type NetworksQuery = { __typename?: 'Query', networks: Array<{ __typename?: 'Network', name: string, uuid: string, description: string | null, bridge: { __typename?: 'NetworkBridge', name: string, stp: string, delay: string }, ip: { __typename?: 'NetworkIp', address: string, netmask: string, dhcp: { __typename?: 'NetworkDhcp', range: { __typename?: 'NetworkDhcpRange', start: string, end: string } } | null } }> };

export type NetworkQueryVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type NetworkQuery = { __typename?: 'Query', network: { __typename?: 'Network', name: string, uuid: string, description: string | null, bridge: { __typename?: 'NetworkBridge', name: string, stp: string, delay: string }, ip: { __typename?: 'NetworkIp', address: string, netmask: string, dhcp: { __typename?: 'NetworkDhcp', range: { __typename?: 'NetworkDhcpRange', start: string, end: string } } | null } } };

export type GetDepartmentFirewallRulesQueryVariables = Exact<{
  departmentId: Scalars['ID']['input'];
}>;


export type GetDepartmentFirewallRulesQuery = { __typename?: 'Query', getDepartmentFirewallRules: { __typename?: 'FirewallRuleSetType', id: string, name: string, internalName: string, entityType: RuleSetType, entityId: string, priority: number, isActive: boolean, libvirtUuid: string | null, lastSyncedAt: string | null, createdAt: string, updatedAt: string, rules: Array<{ __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string }> } | null };

export type GetVmFirewallRulesQueryVariables = Exact<{
  vmId: Scalars['ID']['input'];
}>;


export type GetVmFirewallRulesQuery = { __typename?: 'Query', getVMFirewallRules: { __typename?: 'FirewallRuleSetType', id: string, name: string, internalName: string, entityType: RuleSetType, entityId: string, priority: number, isActive: boolean, libvirtUuid: string | null, lastSyncedAt: string | null, createdAt: string, updatedAt: string, rules: Array<{ __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string }> } | null };

export type GetEffectiveFirewallRulesQueryVariables = Exact<{
  vmId: Scalars['ID']['input'];
}>;


export type GetEffectiveFirewallRulesQuery = { __typename?: 'Query', getEffectiveFirewallRules: { __typename?: 'EffectiveRuleSetType', vmId: string, departmentRules: Array<{ __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string }>, vmRules: Array<{ __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string }>, effectiveRules: Array<{ __typename?: 'FirewallRuleType', id: string, ruleSetId: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, srcPortStart: number | null, srcPortEnd: number | null, dstPortStart: number | null, dstPortEnd: number | null, srcIpAddr: string | null, srcIpMask: string | null, dstIpAddr: string | null, dstIpMask: string | null, connectionState: { [key: string]: any } | null, overridesDept: boolean, createdAt: string, updatedAt: string }>, conflicts: Array<{ __typename?: 'RuleConflictType', type: ConflictType, message: string, affectedRules: Array<{ __typename?: 'FirewallRuleType', id: string, name: string, description: string | null, action: RuleAction, direction: RuleDirection, priority: number, protocol: string, dstPortStart: number | null, dstPortEnd: number | null }> }> } };

export type ListInfinibayFiltersQueryVariables = Exact<{ [key: string]: never; }>;


export type ListInfinibayFiltersQuery = { __typename?: 'Query', listInfinibayFilters: Array<{ __typename?: 'LibvirtFilterInfoType', name: string, uuid: string | null }> };

export type ScriptsQueryVariables = Exact<{
  filters: InputMaybe<ScriptFiltersInput>;
}>;


export type ScriptsQuery = { __typename?: 'Query', scripts: Array<{ __typename?: 'ScriptType', id: string, name: string, description: string | null, fileName: string, category: string | null, tags: Array<string>, os: Array<Os>, shell: ShellType, hasInputs: boolean, inputCount: number, isSystem: boolean, createdAt: string, updatedAt: string, createdBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string, email: string } | null }> };

export type ScriptQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type ScriptQuery = { __typename?: 'Query', script: { __typename?: 'ScriptType', id: string, name: string, description: string | null, fileName: string, category: string | null, tags: Array<string>, os: Array<Os>, shell: ShellType, hasInputs: boolean, inputCount: number, isSystem: boolean, content: string | null, createdAt: string, updatedAt: string, parsedInputs: Array<{ __typename?: 'ScriptInputType', name: string, type: string, label: string, description: string | null, default: any | null, required: boolean, validation: any | null, options: Array<{ __typename?: 'InputOptionType', label: string, value: string }> | null }>, createdBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string, email: string } | null } | null };

export type DepartmentScriptsQueryVariables = Exact<{
  departmentId: Scalars['ID']['input'];
}>;


export type DepartmentScriptsQuery = { __typename?: 'Query', departmentScripts: Array<{ __typename?: 'ScriptType', id: string, name: string, description: string | null, fileName: string, category: string | null, tags: Array<string>, os: Array<Os>, shell: ShellType, hasInputs: boolean, inputCount: number, createdAt: string, updatedAt: string, parsedInputs: Array<{ __typename?: 'ScriptInputType', name: string, label: string, type: string, required: boolean, description: string | null, default: any | null, validation: any | null, options: Array<{ __typename?: 'InputOptionType', label: string, value: string }> | null }>, createdBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string, email: string } | null }> };

export type ScriptExecutionsQueryVariables = Exact<{
  machineId: Scalars['ID']['input'];
  status: InputMaybe<ExecutionStatus>;
  limit: InputMaybe<Scalars['Int']['input']>;
}>;


export type ScriptExecutionsQuery = { __typename?: 'Query', scriptExecutions: Array<{ __typename?: 'ScriptExecutionType', id: string, executionType: ExecutionType, inputValues: any, status: ExecutionStatus, startedAt: string | null, completedAt: string | null, exitCode: number | null, stdout: string | null, stderr: string | null, error: string | null, executedAs: string | null, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null }, machine: { __typename?: 'MachineType', id: string, name: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null }> };

export type ScriptExecutionQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type ScriptExecutionQuery = { __typename?: 'Query', scriptExecution: { __typename?: 'ScriptExecutionType', id: string, executionType: ExecutionType, inputValues: any, status: ExecutionStatus, startedAt: string | null, completedAt: string | null, exitCode: number | null, stdout: string | null, stderr: string | null, error: string | null, executedAs: string | null, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null }, machine: { __typename?: 'MachineType', id: string, name: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null } | null };

export type ScriptExecutionsFilteredQueryVariables = Exact<{
  filters: ScriptExecutionsFiltersInput;
}>;


export type ScriptExecutionsFilteredQuery = { __typename?: 'Query', scriptExecutionsFiltered: { __typename?: 'ScriptExecutionsResponseType', total: number, hasMore: boolean, offset: number, limit: number, executions: Array<{ __typename?: 'ScriptExecutionType', id: string, executionType: ExecutionType, inputValues: any, status: ExecutionStatus, startedAt: string | null, completedAt: string | null, exitCode: number | null, stdout: string | null, stderr: string | null, error: string | null, executedAs: string | null, createdAt: string, scheduledFor: string | null, repeatIntervalMinutes: number | null, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null }, machine: { __typename?: 'MachineType', id: string, name: string, status: string, department: { __typename?: 'DepartmentType', id: string, name: string } | null }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null }> } };

export type VmUsersQueryVariables = Exact<{
  machineId: Scalars['ID']['input'];
}>;


export type VmUsersQuery = { __typename?: 'Query', vmUsers: Array<string> };

export type ScheduledScriptsQueryVariables = Exact<{
  filters: InputMaybe<ScheduledScriptsFiltersInput>;
}>;


export type ScheduledScriptsQuery = { __typename?: 'Query', scheduledScripts: Array<{ __typename?: 'ScheduledScriptType', id: string, status: ExecutionStatus, executionType: ExecutionType, scheduledFor: string | null, repeatIntervalMinutes: number | null, maxExecutions: number | null, executionCount: number, lastExecutedAt: string | null, scheduleType: ScheduleType, nextExecutionAt: string | null, isActive: boolean, inputValues: any, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null }, machine: { __typename?: 'MachineType', id: string, name: string, status: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null }> };

export type ScheduledScriptQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type ScheduledScriptQuery = { __typename?: 'Query', scheduledScript: { __typename?: 'ScheduledScriptType', id: string, status: ExecutionStatus, executionType: ExecutionType, scheduledFor: string | null, repeatIntervalMinutes: number | null, maxExecutions: number | null, executionCount: number, lastExecutedAt: string | null, scheduleType: ScheduleType, nextExecutionAt: string | null, isActive: boolean, inputValues: any, createdAt: string, script: { __typename?: 'ScriptType', id: string, name: string, description: string | null }, machine: { __typename?: 'MachineType', id: string, name: string, status: string }, triggeredBy: { __typename?: 'UserType', id: string, firstName: string, lastName: string } | null } | null };

export type DepartmentNetworkDiagnosticsQueryVariables = Exact<{
  departmentId: Scalars['String']['input'];
}>;


export type DepartmentNetworkDiagnosticsQuery = { __typename?: 'Query', departmentNetworkDiagnostics: { __typename?: 'DepartmentNetworkDiagnosticsType', departmentId: string, departmentName: string, timestamp: any, recommendations: Array<string>, manualCommands: Array<string>, bridge: { __typename?: 'BridgeDiagnosticsType', exists: boolean, isUp: boolean, ipAddresses: Array<string>, attachedInterfaces: Array<string>, mtu: number | null, state: string | null }, dnsmasq: { __typename?: 'DnsmasqDiagnosticsType', isRunning: boolean, pid: number | null, pidMatches: boolean, configPath: string, configExists: boolean, leasePath: string, leaseFileExists: boolean, logPath: string, logExists: boolean, listeningPort: boolean, recentLogLines: Array<string> | null }, brNetfilter: { __typename?: 'BrNetfilterDiagnosticsType', moduleLoaded: boolean, callIptables: number, callIp6tables: number, callArptables: number, persistenceFileExists: boolean }, nat: { __typename?: 'NatDiagnosticsType', ruleExists: boolean, tableExists: boolean, chainExists: boolean, ipForwardingEnabled: boolean, ruleDetails: string | null } } };

export type CaptureDepartmentDhcpTrafficQueryVariables = Exact<{
  departmentId: Scalars['String']['input'];
  durationSeconds: Scalars['Int']['input'];
}>;


export type CaptureDepartmentDhcpTrafficQuery = { __typename?: 'Query', captureDepartmentDhcpTraffic: { __typename?: 'DhcpTrafficCaptureType', bridgeName: string, duration: number, packets: Array<string>, summary: { __typename?: 'DhcpPacketSummaryType', totalPackets: number, discoverPackets: number, offerPackets: number, requestPackets: number, ackPackets: number } } };

export type IdentityProvidersQueryVariables = Exact<{ [key: string]: never; }>;


export type IdentityProvidersQuery = { __typename?: 'Query', identityProviders: Array<{ __typename?: 'IdentityProviderType', id: string, name: string, providerType: IdentityProviderKind, status: IdentityProviderState, enabled: boolean, domain: string | null, host: string, port: number, useTls: boolean, tlsCa: string | null, tlsInsecureSkipVerify: boolean, baseDn: string, bindDn: string | null, hasBindPassword: boolean, userFilter: string | null, groupFilter: string | null, attributes: { [key: string]: any } | null, lastTestAt: string | null, lastSyncAt: string | null, lastError: string | null, createdAt: string, updatedAt: string }> };

export type IdentityProviderQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type IdentityProviderQuery = { __typename?: 'Query', identityProvider: { __typename?: 'IdentityProviderType', id: string, name: string, providerType: IdentityProviderKind, status: IdentityProviderState, enabled: boolean, domain: string | null, host: string, port: number, useTls: boolean, tlsCa: string | null, tlsInsecureSkipVerify: boolean, baseDn: string, bindDn: string | null, hasBindPassword: boolean, userFilter: string | null, groupFilter: string | null, attributes: { [key: string]: any } | null, lastTestAt: string | null, lastSyncAt: string | null, lastError: string | null, createdAt: string, updatedAt: string } | null };

export type IdentitySyncRunsQueryVariables = Exact<{
  providerId: Scalars['ID']['input'];
}>;


export type IdentitySyncRunsQuery = { __typename?: 'Query', identitySyncRuns: Array<{ __typename?: 'IdentitySyncRunType', id: string, providerId: string, status: IdentitySyncStatus, startedAt: string, finishedAt: string | null, usersCreated: number, usersUpdated: number, usersDisabled: number, groupsSeen: number, message: string | null, error: string | null }> };

export type IdentityGroupRoleMappingsQueryVariables = Exact<{
  providerId: Scalars['ID']['input'];
}>;


export type IdentityGroupRoleMappingsQuery = { __typename?: 'Query', identityGroupRoleMappings: Array<{ __typename?: 'IdentityGroupRoleMappingType', id: string, providerId: string, groupDn: string, groupName: string, role: UserRole, createdAt: string, updatedAt: string }> };

export type PermissionRegistryQueryVariables = Exact<{ [key: string]: never; }>;


export type PermissionRegistryQuery = { __typename?: 'Query', permissionRegistry: { __typename?: 'PermissionRegistryType', resources: Array<{ __typename?: 'PermissionResourceDefType', key: string, label: string, group: string, scoped: boolean, verbs: Array<string> }>, groups: Array<{ __typename?: 'PermissionGroupType', key: string, members: Array<string> }> } };

export type RolesQueryVariables = Exact<{ [key: string]: never; }>;


export type RolesQuery = { __typename?: 'Query', roles: Array<{ __typename?: 'RoleType', id: string, key: string, name: string, description: string | null, isSystem: boolean, priority: number, userCount: number, permissions: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> }> };

export type UserPermissionOverridesQueryVariables = Exact<{
  userId: Scalars['String']['input'];
}>;


export type UserPermissionOverridesQuery = { __typename?: 'Query', userPermissionOverrides: Array<{ __typename?: 'UserPermissionOverrideType', id: string, userId: string, permission: string, scope: PermissionScope, effect: GrantEffect }> };

export type MyPermissionsQueryVariables = Exact<{ [key: string]: never; }>;


export type MyPermissionsQuery = { __typename?: 'Query', myPermissions: { __typename?: 'EffectivePermissionsType', allowedResources: Array<string>, grants: Array<{ __typename?: 'PermissionGrantType', permission: string, scope: PermissionScope }> } };

export type ActiveMigrationsQueryVariables = Exact<{ [key: string]: never; }>;


export type ActiveMigrationsQuery = { __typename?: 'Query', activeMigrations: Array<{ __typename?: 'Machine', id: string, name: string, status: string }> };

export type BackupsQueryVariables = Exact<{
  vmId: Scalars['String']['input'];
}>;


export type BackupsQuery = { __typename?: 'Query', backups: { __typename?: 'BackupListResult', success: boolean, message: string, backups: Array<{ __typename?: 'Backup', id: string, backupId: string, vmId: string, type: BackupType, status: BackupStatus, totalSize: number, totalOriginalSize: number, compression: BackupCompression, description: string | null, tags: Array<string> | null, parentBackupId: string | null, errorMessage: string | null, progressPercent: number | null, durationMs: number | null, createdAt: string, completedAt: string | null, disks: Array<{ __typename?: 'BackupDiskInfo', sourcePath: string, backupPath: string, originalSize: number, backupSize: number, format: string }> | null }> } };

export type BackupSchedulesQueryVariables = Exact<{
  vmId: InputMaybe<Scalars['String']['input']>;
}>;


export type BackupSchedulesQuery = { __typename?: 'Query', backupSchedules: { __typename?: 'ScheduleListResult', success: boolean, message: string, schedules: Array<{ __typename?: 'BackupSchedule', id: string, scheduleId: string, vmId: string, type: BackupType, cronExpression: string, retentionCount: number, destinationDir: string, compression: BackupCompression, enabled: boolean, label: string | null, lastRunAt: string | null, nextRunAt: string | null, lastBackupId: string | null, createdAt: string, updatedAt: string }> } };

export type PendingNodesQueryVariables = Exact<{ [key: string]: never; }>;


export type PendingNodesQuery = { __typename?: 'Query', pendingNodes: Array<{ __typename?: 'PendingNodeType', id: string, name: string, role: string, address: string | null, fingerprint: string | null, pairingCode: string, createdAt: string }> };

export type PackagesQueryVariables = Exact<{ [key: string]: never; }>;


export type PackagesQuery = { __typename?: 'Query', packages: Array<{ __typename?: 'PackageType', id: string, name: string, version: string, displayName: string, description: string | null, author: string, license: string, isBuiltin: boolean, isEnabled: boolean, capabilities: { [key: string]: any } | null, installedAt: string, updatedAt: string, checkers: Array<{ __typename?: 'PackageCheckerType', id: string, name: string, type: string, dataNeeds: Array<string>, isEnabled: boolean }> }> };

export type PackageQueryVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type PackageQuery = { __typename?: 'Query', package: { __typename?: 'PackageType', id: string, name: string, version: string, displayName: string, description: string | null, author: string, license: string, isBuiltin: boolean, isEnabled: boolean, capabilities: { [key: string]: any } | null, installedAt: string, updatedAt: string, checkers: Array<{ __typename?: 'PackageCheckerType', id: string, name: string, type: string, dataNeeds: Array<string>, isEnabled: boolean }> } | null };

export type PackageStatusesQueryVariables = Exact<{ [key: string]: never; }>;


export type PackageStatusesQuery = { __typename?: 'Query', packageStatuses: Array<{ __typename?: 'PackageStatusType', name: string, version: string, isLoaded: boolean, isEnabled: boolean, isBuiltin: boolean, checkerCount: number, lastError: string | null }> };

export type GetNodeInventoryQueryVariables = Exact<{ [key: string]: never; }>;


export type GetNodeInventoryQuery = { __typename?: 'Query', nodeInventorySummary: { __typename?: 'NodeInventorySummary', totalNodes: number, onlineNodes: number, staleNodes: number, totalCores: number, totalRam: number, totalDisks: number }, nodes: Array<{ __typename?: 'NodeType', id: string, name: string, role: string, status: string, currentRaid: string, nextRaid: string | null, maintenanceMode: boolean, health: string, cores: number, ram: number, availableCores: number, availableRamGB: number, machineCount: number, runningMachineCount: number, diskCount: number, healthyDiskCount: number, updatedAt: string, disks: Array<{ __typename?: 'DiskType', id: string, path: string, status: string, updatedAt: string }> }> };

export type VmDetailedInfoQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type VmDetailedInfoQuery = { __typename?: 'Query', machine: { __typename?: 'Machine', id: string, name: string, status: string, setupComplete: boolean, nodeId: string | null, userId: string | null, templateId: string | null, createdAt: string | null, configuration: { [key: string]: any } | null, localIP: string | null, publicIP: string | null, department: { __typename?: 'DepartmentType', id: string, name: string } | null, template: { __typename?: 'MachineTemplateType', id: string, name: string | null, description: string | null, cores: number, ram: number, storage: number } | null, user: { __typename?: 'UserType', id: string, email: string, firstName: string, lastName: string, role: string } | null } | null };

export type GetVmHealthStatusQueryVariables = Exact<{
  vmId: Scalars['ID']['input'];
}>;


export type GetVmHealthStatusQuery = { __typename?: 'Query', getVMHealthStatus: { __typename?: 'HealthCheckStatus', vmId: string, overallScore: number, success: boolean, timestamp: string, error: string | null, checks: Array<{ __typename?: 'HealthCheckResult', checkName: string, message: string, details: string | null, severity: HealthCheckSeverity, timestamp: string }> } };

export type GetVmRecommendationsQueryVariables = Exact<{
  vmId: Scalars['ID']['input'];
  filter: InputMaybe<RecommendationFilterInput>;
  refresh: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type GetVmRecommendationsQuery = { __typename?: 'Query', getVMRecommendations: Array<{ __typename?: 'VMRecommendationType', id: string, machineId: string, snapshotId: string | null, type: RecommendationType, text: string, actionText: string, data: { [key: string]: any } | null, createdAt: string }> };

export type GetPendingRecommendationCountQueryVariables = Exact<{ [key: string]: never; }>;


export type GetPendingRecommendationCountQuery = { __typename?: 'Query', pendingRecommendationCount: number };

export type GlobalPendingRecommendationsQueryVariables = Exact<{
  limit: InputMaybe<Scalars['Int']['input']>;
}>;


export type GlobalPendingRecommendationsQuery = { __typename?: 'Query', globalPendingRecommendations: Array<{ __typename?: 'GlobalRecommendationType', id: string, machineId: string, machineName: string, type: RecommendationType, text: string, actionText: string, severity: string, data: { [key: string]: any } | null, createdAt: string }> };

export type FleetRecommendationsSummaryQueryVariables = Exact<{ [key: string]: never; }>;


export type FleetRecommendationsSummaryQuery = { __typename?: 'Query', fleetRecommendationsSummary: { __typename?: 'FleetRecommendationsSummary', totalPending: number, criticalCount: number, highCount: number, mediumCount: number, lowCount: number, reclaimableRamGB: number, reclaimableCores: number, reclaimableDiskGB: number, unusedAppsCount: number, idleVmsCount: number, affectedVmCount: number } };

export const RoleFieldsFragmentDoc = gql`
    fragment RoleFields on RoleType {
  id
  key
  name
  description
  isSystem
  priority
  userCount
  permissions {
    permission
    scope
  }
}
    `;
export const RecommendationResolutionFieldsFragmentDoc = gql`
    fragment RecommendationResolutionFields on RecommendationResolutionType {
  id
  recommendationId
  machineId
  actionKey
  status
  progress
  progressMessage
  params
  result
  error
  triggeredByUserId
  startedAt
  completedAt
  createdAt
  updatedAt
}
    `;
export const CreateUserDocument = gql`
    mutation createUser($input: CreateUserInputType!) {
  createUser(input: $input) {
    id
    firstName
    lastName
    role
    email
    avatar
    createdAt
  }
}
    `;

/**
 * __useCreateUserMutation__
 *
 * To run a mutation, you first call `useCreateUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createUserMutation, { data, loading, error }] = useCreateUserMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateUserMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateUserMutation, CreateUserMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateUserMutation, CreateUserMutationVariables>(CreateUserDocument, options);
      }
export type CreateUserMutationHookResult = ReturnType<typeof useCreateUserMutation>;
export type CreateUserMutationResult = ApolloReactCommon.MutationResult<CreateUserMutation>;
export const UpdateUserDocument = gql`
    mutation updateUser($input: UpdateUserInputType!, $id: String!) {
  updateUser(input: $input, id: $id) {
    id
    firstName
    lastName
    role
    email
    avatar
    createdAt
  }
}
    `;

/**
 * __useUpdateUserMutation__
 *
 * To run a mutation, you first call `useUpdateUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateUserMutation, { data, loading, error }] = useUpdateUserMutation({
 *   variables: {
 *      input: // value for 'input'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUpdateUserMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateUserMutation, UpdateUserMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateUserMutation, UpdateUserMutationVariables>(UpdateUserDocument, options);
      }
export type UpdateUserMutationHookResult = ReturnType<typeof useUpdateUserMutation>;
export type UpdateUserMutationResult = ApolloReactCommon.MutationResult<UpdateUserMutation>;
export const SetNodeMaintenanceModeDocument = gql`
    mutation SetNodeMaintenanceMode($id: ID!, $enabled: Boolean!) {
  setNodeMaintenanceMode(id: $id, enabled: $enabled) {
    id
    name
    maintenanceMode
    health
    updatedAt
  }
}
    `;

/**
 * __useSetNodeMaintenanceModeMutation__
 *
 * To run a mutation, you first call `useSetNodeMaintenanceModeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetNodeMaintenanceModeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setNodeMaintenanceModeMutation, { data, loading, error }] = useSetNodeMaintenanceModeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      enabled: // value for 'enabled'
 *   },
 * });
 */
export function useSetNodeMaintenanceModeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetNodeMaintenanceModeMutation, SetNodeMaintenanceModeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetNodeMaintenanceModeMutation, SetNodeMaintenanceModeMutationVariables>(SetNodeMaintenanceModeDocument, options);
      }
export type SetNodeMaintenanceModeMutationHookResult = ReturnType<typeof useSetNodeMaintenanceModeMutation>;
export type SetNodeMaintenanceModeMutationResult = ApolloReactCommon.MutationResult<SetNodeMaintenanceModeMutation>;
export const MigrateMachineToNodeDocument = gql`
    mutation MigrateMachineToNode($id: String!, $targetNodeId: String!) {
  migrateMachineToNode(id: $id, targetNodeId: $targetNodeId) {
    accepted
    success
    machineId
    sourceNodeId
    targetNodeId
    error
  }
}
    `;

/**
 * __useMigrateMachineToNodeMutation__
 *
 * To run a mutation, you first call `useMigrateMachineToNodeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMigrateMachineToNodeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [migrateMachineToNodeMutation, { data, loading, error }] = useMigrateMachineToNodeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      targetNodeId: // value for 'targetNodeId'
 *   },
 * });
 */
export function useMigrateMachineToNodeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<MigrateMachineToNodeMutation, MigrateMachineToNodeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<MigrateMachineToNodeMutation, MigrateMachineToNodeMutationVariables>(MigrateMachineToNodeDocument, options);
      }
export type MigrateMachineToNodeMutationHookResult = ReturnType<typeof useMigrateMachineToNodeMutation>;
export type MigrateMachineToNodeMutationResult = ApolloReactCommon.MutationResult<MigrateMachineToNodeMutation>;
export const CreateMachineTemplateDocument = gql`
    mutation createMachineTemplate($input: MachineTemplateInputType!) {
  createMachineTemplate(input: $input) {
    id
    name
    description
    cores
    ram
    storage
    createdAt
    categoryId
    totalMachines
    osType
    goldenImageId
    goldenImage {
      id
      name
      status
      version
      sizeBytes
      sealedAt
    }
    wallpaperUrl
    powerPlan
    encryptDisk
    thinProvisioned
    copyOnWrite
    gpuEnabled
    gpuMode
    gpuVendor
    gpuVramMinMb
    gpuVramMaxMb
    gpuScheduling
    gpuEncoder
    displayMaxRes
    displayFps
    displayMonitors
    displayCodec
    status
    estimatedBootSec
    applications {
      applicationId
      name
      parameters
    }
    scripts {
      scriptId
      name
      order
      inputValues
    }
  }
}
    `;

/**
 * __useCreateMachineTemplateMutation__
 *
 * To run a mutation, you first call `useCreateMachineTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateMachineTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createMachineTemplateMutation, { data, loading, error }] = useCreateMachineTemplateMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateMachineTemplateMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateMachineTemplateMutation, CreateMachineTemplateMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateMachineTemplateMutation, CreateMachineTemplateMutationVariables>(CreateMachineTemplateDocument, options);
      }
export type CreateMachineTemplateMutationHookResult = ReturnType<typeof useCreateMachineTemplateMutation>;
export type CreateMachineTemplateMutationResult = ApolloReactCommon.MutationResult<CreateMachineTemplateMutation>;
export const UpdateMachineTemplateDocument = gql`
    mutation updateMachineTemplate($input: MachineTemplateInputType!, $id: String!) {
  updateMachineTemplate(input: $input, id: $id) {
    id
    name
    description
    cores
    ram
    storage
    createdAt
    categoryId
    totalMachines
    osType
    goldenImageId
    goldenImage {
      id
      name
      status
      version
      sizeBytes
      sealedAt
    }
    wallpaperUrl
    powerPlan
    encryptDisk
    thinProvisioned
    copyOnWrite
    gpuEnabled
    gpuMode
    gpuVendor
    gpuVramMinMb
    gpuVramMaxMb
    gpuScheduling
    gpuEncoder
    displayMaxRes
    displayFps
    displayMonitors
    displayCodec
    status
    estimatedBootSec
    applications {
      applicationId
      name
      parameters
    }
    scripts {
      scriptId
      name
      order
      inputValues
    }
  }
}
    `;

/**
 * __useUpdateMachineTemplateMutation__
 *
 * To run a mutation, you first call `useUpdateMachineTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMachineTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMachineTemplateMutation, { data, loading, error }] = useUpdateMachineTemplateMutation({
 *   variables: {
 *      input: // value for 'input'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUpdateMachineTemplateMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMachineTemplateMutation, UpdateMachineTemplateMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMachineTemplateMutation, UpdateMachineTemplateMutationVariables>(UpdateMachineTemplateDocument, options);
      }
export type UpdateMachineTemplateMutationHookResult = ReturnType<typeof useUpdateMachineTemplateMutation>;
export type UpdateMachineTemplateMutationResult = ApolloReactCommon.MutationResult<UpdateMachineTemplateMutation>;
export const DestroyMachineTemplateDocument = gql`
    mutation destroyMachineTemplate($id: String!) {
  destroyMachineTemplate(id: $id)
}
    `;

/**
 * __useDestroyMachineTemplateMutation__
 *
 * To run a mutation, you first call `useDestroyMachineTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDestroyMachineTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [destroyMachineTemplateMutation, { data, loading, error }] = useDestroyMachineTemplateMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDestroyMachineTemplateMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DestroyMachineTemplateMutation, DestroyMachineTemplateMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DestroyMachineTemplateMutation, DestroyMachineTemplateMutationVariables>(DestroyMachineTemplateDocument, options);
      }
export type DestroyMachineTemplateMutationHookResult = ReturnType<typeof useDestroyMachineTemplateMutation>;
export type DestroyMachineTemplateMutationResult = ApolloReactCommon.MutationResult<DestroyMachineTemplateMutation>;
export const DestroyMachineTemplateCategoryDocument = gql`
    mutation destroyMachineTemplateCategory($id: String!) {
  destroyMachineTemplateCategory(id: $id)
}
    `;

/**
 * __useDestroyMachineTemplateCategoryMutation__
 *
 * To run a mutation, you first call `useDestroyMachineTemplateCategoryMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDestroyMachineTemplateCategoryMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [destroyMachineTemplateCategoryMutation, { data, loading, error }] = useDestroyMachineTemplateCategoryMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDestroyMachineTemplateCategoryMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DestroyMachineTemplateCategoryMutation, DestroyMachineTemplateCategoryMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DestroyMachineTemplateCategoryMutation, DestroyMachineTemplateCategoryMutationVariables>(DestroyMachineTemplateCategoryDocument, options);
      }
export type DestroyMachineTemplateCategoryMutationHookResult = ReturnType<typeof useDestroyMachineTemplateCategoryMutation>;
export type DestroyMachineTemplateCategoryMutationResult = ApolloReactCommon.MutationResult<DestroyMachineTemplateCategoryMutation>;
export const CreateMachineDocument = gql`
    mutation createMachine($input: CreateMachineInputType!) {
  createMachine(input: $input) {
    id
    name
    configuration
    status
    setupComplete
    userId
    templateId
    createdAt
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useCreateMachineMutation__
 *
 * To run a mutation, you first call `useCreateMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createMachineMutation, { data, loading, error }] = useCreateMachineMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateMachineMutation, CreateMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateMachineMutation, CreateMachineMutationVariables>(CreateMachineDocument, options);
      }
export type CreateMachineMutationHookResult = ReturnType<typeof useCreateMachineMutation>;
export type CreateMachineMutationResult = ApolloReactCommon.MutationResult<CreateMachineMutation>;
export const PowerOnDocument = gql`
    mutation powerOn($id: String!) {
  powerOn(id: $id) {
    success
    message
  }
}
    `;

/**
 * __usePowerOnMutation__
 *
 * To run a mutation, you first call `usePowerOnMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePowerOnMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [powerOnMutation, { data, loading, error }] = usePowerOnMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePowerOnMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<PowerOnMutation, PowerOnMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<PowerOnMutation, PowerOnMutationVariables>(PowerOnDocument, options);
      }
export type PowerOnMutationHookResult = ReturnType<typeof usePowerOnMutation>;
export type PowerOnMutationResult = ApolloReactCommon.MutationResult<PowerOnMutation>;
export const PowerOffDocument = gql`
    mutation powerOff($id: String!) {
  powerOff(id: $id) {
    success
    message
  }
}
    `;

/**
 * __usePowerOffMutation__
 *
 * To run a mutation, you first call `usePowerOffMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePowerOffMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [powerOffMutation, { data, loading, error }] = usePowerOffMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePowerOffMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<PowerOffMutation, PowerOffMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<PowerOffMutation, PowerOffMutationVariables>(PowerOffDocument, options);
      }
export type PowerOffMutationHookResult = ReturnType<typeof usePowerOffMutation>;
export type PowerOffMutationResult = ApolloReactCommon.MutationResult<PowerOffMutation>;
export const SuspendDocument = gql`
    mutation suspend($id: String!) {
  suspend(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useSuspendMutation__
 *
 * To run a mutation, you first call `useSuspendMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSuspendMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [suspendMutation, { data, loading, error }] = useSuspendMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSuspendMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SuspendMutation, SuspendMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SuspendMutation, SuspendMutationVariables>(SuspendDocument, options);
      }
export type SuspendMutationHookResult = ReturnType<typeof useSuspendMutation>;
export type SuspendMutationResult = ApolloReactCommon.MutationResult<SuspendMutation>;
export const DestroyMachineDocument = gql`
    mutation destroyMachine($id: String!) {
  destroyMachine(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useDestroyMachineMutation__
 *
 * To run a mutation, you first call `useDestroyMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDestroyMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [destroyMachineMutation, { data, loading, error }] = useDestroyMachineMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDestroyMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DestroyMachineMutation, DestroyMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DestroyMachineMutation, DestroyMachineMutationVariables>(DestroyMachineDocument, options);
      }
export type DestroyMachineMutationHookResult = ReturnType<typeof useDestroyMachineMutation>;
export type DestroyMachineMutationResult = ApolloReactCommon.MutationResult<DestroyMachineMutation>;
export const ExecuteCommandDocument = gql`
    mutation executeCommand($command: String!, $id: String!) {
  executeCommand(command: $command, id: $id) {
    success
    message
    response
  }
}
    `;

/**
 * __useExecuteCommandMutation__
 *
 * To run a mutation, you first call `useExecuteCommandMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExecuteCommandMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [executeCommandMutation, { data, loading, error }] = useExecuteCommandMutation({
 *   variables: {
 *      command: // value for 'command'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useExecuteCommandMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ExecuteCommandMutation, ExecuteCommandMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ExecuteCommandMutation, ExecuteCommandMutationVariables>(ExecuteCommandDocument, options);
      }
export type ExecuteCommandMutationHookResult = ReturnType<typeof useExecuteCommandMutation>;
export type ExecuteCommandMutationResult = ApolloReactCommon.MutationResult<ExecuteCommandMutation>;
export const UpdateMachineHardwareDocument = gql`
    mutation updateMachineHardware($input: UpdateMachineHardwareInput!) {
  updateMachineHardware(input: $input) {
    id
    name
    configuration
    status
    setupComplete
    userId
    templateId
    createdAt
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useUpdateMachineHardwareMutation__
 *
 * To run a mutation, you first call `useUpdateMachineHardwareMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMachineHardwareMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMachineHardwareMutation, { data, loading, error }] = useUpdateMachineHardwareMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMachineHardwareMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMachineHardwareMutation, UpdateMachineHardwareMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMachineHardwareMutation, UpdateMachineHardwareMutationVariables>(UpdateMachineHardwareDocument, options);
      }
export type UpdateMachineHardwareMutationHookResult = ReturnType<typeof useUpdateMachineHardwareMutation>;
export type UpdateMachineHardwareMutationResult = ApolloReactCommon.MutationResult<UpdateMachineHardwareMutation>;
export const UpdateMachineNameDocument = gql`
    mutation updateMachineName($input: UpdateMachineNameInput!) {
  updateMachineName(input: $input) {
    id
    name
    configuration
    status
    setupComplete
    userId
    templateId
    createdAt
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useUpdateMachineNameMutation__
 *
 * To run a mutation, you first call `useUpdateMachineNameMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMachineNameMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMachineNameMutation, { data, loading, error }] = useUpdateMachineNameMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMachineNameMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMachineNameMutation, UpdateMachineNameMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMachineNameMutation, UpdateMachineNameMutationVariables>(UpdateMachineNameDocument, options);
      }
export type UpdateMachineNameMutationHookResult = ReturnType<typeof useUpdateMachineNameMutation>;
export type UpdateMachineNameMutationResult = ApolloReactCommon.MutationResult<UpdateMachineNameMutation>;
export const UpdateMachineUserDocument = gql`
    mutation updateMachineUser($input: UpdateMachineUserInput!) {
  updateMachineUser(input: $input) {
    id
    name
    configuration
    status
    setupComplete
    userId
    templateId
    createdAt
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useUpdateMachineUserMutation__
 *
 * To run a mutation, you first call `useUpdateMachineUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMachineUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMachineUserMutation, { data, loading, error }] = useUpdateMachineUserMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMachineUserMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMachineUserMutation, UpdateMachineUserMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMachineUserMutation, UpdateMachineUserMutationVariables>(UpdateMachineUserDocument, options);
      }
export type UpdateMachineUserMutationHookResult = ReturnType<typeof useUpdateMachineUserMutation>;
export type UpdateMachineUserMutationResult = ApolloReactCommon.MutationResult<UpdateMachineUserMutation>;
export const MoveMachineDocument = gql`
    mutation moveMachine($departmentId: String!, $id: String!) {
  moveMachine(departmentId: $departmentId, id: $id) {
    id
    name
    configuration
    status
    setupComplete
    userId
    templateId
    createdAt
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useMoveMachineMutation__
 *
 * To run a mutation, you first call `useMoveMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMoveMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [moveMachineMutation, { data, loading, error }] = useMoveMachineMutation({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMoveMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<MoveMachineMutation, MoveMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<MoveMachineMutation, MoveMachineMutationVariables>(MoveMachineDocument, options);
      }
export type MoveMachineMutationHookResult = ReturnType<typeof useMoveMachineMutation>;
export type MoveMachineMutationResult = ApolloReactCommon.MutationResult<MoveMachineMutation>;
export const SetupNodeDocument = gql`
    mutation setupNode {
  setupNode {
    value
  }
}
    `;

/**
 * __useSetupNodeMutation__
 *
 * To run a mutation, you first call `useSetupNodeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetupNodeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setupNodeMutation, { data, loading, error }] = useSetupNodeMutation({
 *   variables: {
 *   },
 * });
 */
export function useSetupNodeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetupNodeMutation, SetupNodeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetupNodeMutation, SetupNodeMutationVariables>(SetupNodeDocument, options);
      }
export type SetupNodeMutationHookResult = ReturnType<typeof useSetupNodeMutation>;
export type SetupNodeMutationResult = ApolloReactCommon.MutationResult<SetupNodeMutation>;
export const CreateDepartmentDocument = gql`
    mutation createDepartment($name: String!, $firewallConfig: CreateDepartmentFirewallInput) {
  createDepartment(name: $name, firewallConfig: $firewallConfig) {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    totalMachines
    firewallPolicy
    firewallDefaultConfig
    firewallCustomRules
  }
}
    `;

/**
 * __useCreateDepartmentMutation__
 *
 * To run a mutation, you first call `useCreateDepartmentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateDepartmentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createDepartmentMutation, { data, loading, error }] = useCreateDepartmentMutation({
 *   variables: {
 *      name: // value for 'name'
 *      firewallConfig: // value for 'firewallConfig'
 *   },
 * });
 */
export function useCreateDepartmentMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateDepartmentMutation, CreateDepartmentMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateDepartmentMutation, CreateDepartmentMutationVariables>(CreateDepartmentDocument, options);
      }
export type CreateDepartmentMutationHookResult = ReturnType<typeof useCreateDepartmentMutation>;
export type CreateDepartmentMutationResult = ApolloReactCommon.MutationResult<CreateDepartmentMutation>;
export const DestroyDepartmentDocument = gql`
    mutation destroyDepartment($id: String!) {
  destroyDepartment(id: $id) {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    totalMachines
  }
}
    `;

/**
 * __useDestroyDepartmentMutation__
 *
 * To run a mutation, you first call `useDestroyDepartmentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDestroyDepartmentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [destroyDepartmentMutation, { data, loading, error }] = useDestroyDepartmentMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDestroyDepartmentMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DestroyDepartmentMutation, DestroyDepartmentMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DestroyDepartmentMutation, DestroyDepartmentMutationVariables>(DestroyDepartmentDocument, options);
      }
export type DestroyDepartmentMutationHookResult = ReturnType<typeof useDestroyDepartmentMutation>;
export type DestroyDepartmentMutationResult = ApolloReactCommon.MutationResult<DestroyDepartmentMutation>;
export const UpdateDepartmentNameDocument = gql`
    mutation updateDepartmentName($input: UpdateDepartmentNameInput!) {
  updateDepartmentName(input: $input) {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    totalMachines
  }
}
    `;

/**
 * __useUpdateDepartmentNameMutation__
 *
 * To run a mutation, you first call `useUpdateDepartmentNameMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateDepartmentNameMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateDepartmentNameMutation, { data, loading, error }] = useUpdateDepartmentNameMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateDepartmentNameMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateDepartmentNameMutation, UpdateDepartmentNameMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateDepartmentNameMutation, UpdateDepartmentNameMutationVariables>(UpdateDepartmentNameDocument, options);
      }
export type UpdateDepartmentNameMutationHookResult = ReturnType<typeof useUpdateDepartmentNameMutation>;
export type UpdateDepartmentNameMutationResult = ApolloReactCommon.MutationResult<UpdateDepartmentNameMutation>;
export const UpdateDepartmentFirewallPolicyDocument = gql`
    mutation UpdateDepartmentFirewallPolicy($departmentId: String!, $input: UpdateDepartmentFirewallPolicyInput!) {
  updateDepartmentFirewallPolicy(departmentId: $departmentId, input: $input) {
    id
    name
    firewallPolicy
    firewallDefaultConfig
    firewallCustomRules
    createdAt
    internetSpeed
    ipSubnet
    totalMachines
  }
}
    `;

/**
 * __useUpdateDepartmentFirewallPolicyMutation__
 *
 * To run a mutation, you first call `useUpdateDepartmentFirewallPolicyMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateDepartmentFirewallPolicyMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateDepartmentFirewallPolicyMutation, { data, loading, error }] = useUpdateDepartmentFirewallPolicyMutation({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateDepartmentFirewallPolicyMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateDepartmentFirewallPolicyMutation, UpdateDepartmentFirewallPolicyMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateDepartmentFirewallPolicyMutation, UpdateDepartmentFirewallPolicyMutationVariables>(UpdateDepartmentFirewallPolicyDocument, options);
      }
export type UpdateDepartmentFirewallPolicyMutationHookResult = ReturnType<typeof useUpdateDepartmentFirewallPolicyMutation>;
export type UpdateDepartmentFirewallPolicyMutationResult = ApolloReactCommon.MutationResult<UpdateDepartmentFirewallPolicyMutation>;
export const CreateMachineTemplateCategoryDocument = gql`
    mutation createMachineTemplateCategory($input: MachineTemplateCategoryInputType!) {
  createMachineTemplateCategory(input: $input) {
    id
    name
    description
    createdAt
    totalTemplates
    totalMachines
  }
}
    `;

/**
 * __useCreateMachineTemplateCategoryMutation__
 *
 * To run a mutation, you first call `useCreateMachineTemplateCategoryMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateMachineTemplateCategoryMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createMachineTemplateCategoryMutation, { data, loading, error }] = useCreateMachineTemplateCategoryMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateMachineTemplateCategoryMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateMachineTemplateCategoryMutation, CreateMachineTemplateCategoryMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateMachineTemplateCategoryMutation, CreateMachineTemplateCategoryMutationVariables>(CreateMachineTemplateCategoryDocument, options);
      }
export type CreateMachineTemplateCategoryMutationHookResult = ReturnType<typeof useCreateMachineTemplateCategoryMutation>;
export type CreateMachineTemplateCategoryMutationResult = ApolloReactCommon.MutationResult<CreateMachineTemplateCategoryMutation>;
export const UpdateMachineTemplateCategoryDocument = gql`
    mutation updateMachineTemplateCategory($input: MachineTemplateCategoryInputType!, $id: String!) {
  updateMachineTemplateCategory(input: $input, id: $id) {
    id
    name
    description
    createdAt
    totalTemplates
    totalMachines
  }
}
    `;

/**
 * __useUpdateMachineTemplateCategoryMutation__
 *
 * To run a mutation, you first call `useUpdateMachineTemplateCategoryMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMachineTemplateCategoryMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMachineTemplateCategoryMutation, { data, loading, error }] = useUpdateMachineTemplateCategoryMutation({
 *   variables: {
 *      input: // value for 'input'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUpdateMachineTemplateCategoryMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMachineTemplateCategoryMutation, UpdateMachineTemplateCategoryMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMachineTemplateCategoryMutation, UpdateMachineTemplateCategoryMutationVariables>(UpdateMachineTemplateCategoryDocument, options);
      }
export type UpdateMachineTemplateCategoryMutationHookResult = ReturnType<typeof useUpdateMachineTemplateCategoryMutation>;
export type UpdateMachineTemplateCategoryMutationResult = ApolloReactCommon.MutationResult<UpdateMachineTemplateCategoryMutation>;
export const CreateApplicationDocument = gql`
    mutation createApplication($input: CreateApplicationInputType!) {
  createApplication(input: $input) {
    id
    name
    description
    os
    installCommand
    parameters
    createdAt
  }
}
    `;

/**
 * __useCreateApplicationMutation__
 *
 * To run a mutation, you first call `useCreateApplicationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateApplicationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createApplicationMutation, { data, loading, error }] = useCreateApplicationMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateApplicationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateApplicationMutation, CreateApplicationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateApplicationMutation, CreateApplicationMutationVariables>(CreateApplicationDocument, options);
      }
export type CreateApplicationMutationHookResult = ReturnType<typeof useCreateApplicationMutation>;
export type CreateApplicationMutationResult = ApolloReactCommon.MutationResult<CreateApplicationMutation>;
export const UpdateApplicationDocument = gql`
    mutation updateApplication($input: CreateApplicationInputType!, $id: String!) {
  updateApplication(input: $input, id: $id) {
    id
    name
    description
    os
    installCommand
    parameters
    createdAt
  }
}
    `;

/**
 * __useUpdateApplicationMutation__
 *
 * To run a mutation, you first call `useUpdateApplicationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateApplicationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateApplicationMutation, { data, loading, error }] = useUpdateApplicationMutation({
 *   variables: {
 *      input: // value for 'input'
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUpdateApplicationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateApplicationMutation, UpdateApplicationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateApplicationMutation, UpdateApplicationMutationVariables>(UpdateApplicationDocument, options);
      }
export type UpdateApplicationMutationHookResult = ReturnType<typeof useUpdateApplicationMutation>;
export type UpdateApplicationMutationResult = ApolloReactCommon.MutationResult<UpdateApplicationMutation>;
export const DeleteApplicationDocument = gql`
    mutation deleteApplication($id: String!) {
  deleteApplication(id: $id)
}
    `;

/**
 * __useDeleteApplicationMutation__
 *
 * To run a mutation, you first call `useDeleteApplicationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteApplicationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteApplicationMutation, { data, loading, error }] = useDeleteApplicationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteApplicationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteApplicationMutation, DeleteApplicationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteApplicationMutation, DeleteApplicationMutationVariables>(DeleteApplicationDocument, options);
      }
export type DeleteApplicationMutationHookResult = ReturnType<typeof useDeleteApplicationMutation>;
export type DeleteApplicationMutationResult = ApolloReactCommon.MutationResult<DeleteApplicationMutation>;
export const CreateNetworkDocument = gql`
    mutation createNetwork($input: CreateNetworkInput!) {
  createNetwork(input: $input)
}
    `;

/**
 * __useCreateNetworkMutation__
 *
 * To run a mutation, you first call `useCreateNetworkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateNetworkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createNetworkMutation, { data, loading, error }] = useCreateNetworkMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateNetworkMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateNetworkMutation, CreateNetworkMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateNetworkMutation, CreateNetworkMutationVariables>(CreateNetworkDocument, options);
      }
export type CreateNetworkMutationHookResult = ReturnType<typeof useCreateNetworkMutation>;
export type CreateNetworkMutationResult = ApolloReactCommon.MutationResult<CreateNetworkMutation>;
export const SetNetworkIpRangeDocument = gql`
    mutation setNetworkIpRange($input: IpRangeInput!) {
  setNetworkIpRange(input: $input)
}
    `;

/**
 * __useSetNetworkIpRangeMutation__
 *
 * To run a mutation, you first call `useSetNetworkIpRangeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetNetworkIpRangeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setNetworkIpRangeMutation, { data, loading, error }] = useSetNetworkIpRangeMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSetNetworkIpRangeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetNetworkIpRangeMutation, SetNetworkIpRangeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetNetworkIpRangeMutation, SetNetworkIpRangeMutationVariables>(SetNetworkIpRangeDocument, options);
      }
export type SetNetworkIpRangeMutationHookResult = ReturnType<typeof useSetNetworkIpRangeMutation>;
export type SetNetworkIpRangeMutationResult = ApolloReactCommon.MutationResult<SetNetworkIpRangeMutation>;
export const SetNetworkIpDocument = gql`
    mutation setNetworkIp($input: NetworkIpInput!) {
  setNetworkIp(input: $input)
}
    `;

/**
 * __useSetNetworkIpMutation__
 *
 * To run a mutation, you first call `useSetNetworkIpMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetNetworkIpMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setNetworkIpMutation, { data, loading, error }] = useSetNetworkIpMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSetNetworkIpMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetNetworkIpMutation, SetNetworkIpMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetNetworkIpMutation, SetNetworkIpMutationVariables>(SetNetworkIpDocument, options);
      }
export type SetNetworkIpMutationHookResult = ReturnType<typeof useSetNetworkIpMutation>;
export type SetNetworkIpMutationResult = ApolloReactCommon.MutationResult<SetNetworkIpMutation>;
export const SetNetworkBridgeNameDocument = gql`
    mutation setNetworkBridgeName($input: BridgeNameInput!) {
  setNetworkBridgeName(input: $input)
}
    `;

/**
 * __useSetNetworkBridgeNameMutation__
 *
 * To run a mutation, you first call `useSetNetworkBridgeNameMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetNetworkBridgeNameMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setNetworkBridgeNameMutation, { data, loading, error }] = useSetNetworkBridgeNameMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSetNetworkBridgeNameMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetNetworkBridgeNameMutation, SetNetworkBridgeNameMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetNetworkBridgeNameMutation, SetNetworkBridgeNameMutationVariables>(SetNetworkBridgeNameDocument, options);
      }
export type SetNetworkBridgeNameMutationHookResult = ReturnType<typeof useSetNetworkBridgeNameMutation>;
export type SetNetworkBridgeNameMutationResult = ApolloReactCommon.MutationResult<SetNetworkBridgeNameMutation>;
export const DeleteNetworkDocument = gql`
    mutation deleteNetwork($input: DeleteNetworkInput!) {
  deleteNetwork(input: $input)
}
    `;

/**
 * __useDeleteNetworkMutation__
 *
 * To run a mutation, you first call `useDeleteNetworkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteNetworkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteNetworkMutation, { data, loading, error }] = useDeleteNetworkMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useDeleteNetworkMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteNetworkMutation, DeleteNetworkMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteNetworkMutation, DeleteNetworkMutationVariables>(DeleteNetworkDocument, options);
      }
export type DeleteNetworkMutationHookResult = ReturnType<typeof useDeleteNetworkMutation>;
export type DeleteNetworkMutationResult = ApolloReactCommon.MutationResult<DeleteNetworkMutation>;
export const RunDefenderQuickScanDocument = gql`
    mutation runDefenderQuickScan($vmId: ID!) {
  runDefenderQuickScan(vmId: $vmId) {
    success
    error
    vmId
    scanType
    scanDuration
    threatsFound
    filesScanned
    timestamp
  }
}
    `;

/**
 * __useRunDefenderQuickScanMutation__
 *
 * To run a mutation, you first call `useRunDefenderQuickScanMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRunDefenderQuickScanMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [runDefenderQuickScanMutation, { data, loading, error }] = useRunDefenderQuickScanMutation({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useRunDefenderQuickScanMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RunDefenderQuickScanMutation, RunDefenderQuickScanMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RunDefenderQuickScanMutation, RunDefenderQuickScanMutationVariables>(RunDefenderQuickScanDocument, options);
      }
export type RunDefenderQuickScanMutationHookResult = ReturnType<typeof useRunDefenderQuickScanMutation>;
export type RunDefenderQuickScanMutationResult = ApolloReactCommon.MutationResult<RunDefenderQuickScanMutation>;
export const PerformDiskCleanupDocument = gql`
    mutation performDiskCleanup($vmId: ID!, $drive: String!, $targets: [String!]) {
  performDiskCleanup(vmId: $vmId, drive: $drive, targets: $targets) {
    success
    error
    vmId
    drive
    spaceClearedMB
    filesDeleted
    targetsProcessed
    timestamp
  }
}
    `;

/**
 * __usePerformDiskCleanupMutation__
 *
 * To run a mutation, you first call `usePerformDiskCleanupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePerformDiskCleanupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [performDiskCleanupMutation, { data, loading, error }] = usePerformDiskCleanupMutation({
 *   variables: {
 *      vmId: // value for 'vmId'
 *      drive: // value for 'drive'
 *      targets: // value for 'targets'
 *   },
 * });
 */
export function usePerformDiskCleanupMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<PerformDiskCleanupMutation, PerformDiskCleanupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<PerformDiskCleanupMutation, PerformDiskCleanupMutationVariables>(PerformDiskCleanupDocument, options);
      }
export type PerformDiskCleanupMutationHookResult = ReturnType<typeof usePerformDiskCleanupMutation>;
export type PerformDiskCleanupMutationResult = ApolloReactCommon.MutationResult<PerformDiskCleanupMutation>;
export const CreateDepartmentFirewallRuleDocument = gql`
    mutation CreateDepartmentFirewallRule($departmentId: ID!, $input: CreateFirewallRuleInput!) {
  createDepartmentFirewallRule(departmentId: $departmentId, input: $input) {
    id
    ruleSetId
    name
    description
    action
    direction
    priority
    protocol
    srcPortStart
    srcPortEnd
    dstPortStart
    dstPortEnd
    srcIpAddr
    srcIpMask
    dstIpAddr
    dstIpMask
    connectionState
    overridesDept
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useCreateDepartmentFirewallRuleMutation__
 *
 * To run a mutation, you first call `useCreateDepartmentFirewallRuleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateDepartmentFirewallRuleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createDepartmentFirewallRuleMutation, { data, loading, error }] = useCreateDepartmentFirewallRuleMutation({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateDepartmentFirewallRuleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateDepartmentFirewallRuleMutation, CreateDepartmentFirewallRuleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateDepartmentFirewallRuleMutation, CreateDepartmentFirewallRuleMutationVariables>(CreateDepartmentFirewallRuleDocument, options);
      }
export type CreateDepartmentFirewallRuleMutationHookResult = ReturnType<typeof useCreateDepartmentFirewallRuleMutation>;
export type CreateDepartmentFirewallRuleMutationResult = ApolloReactCommon.MutationResult<CreateDepartmentFirewallRuleMutation>;
export const CreateVmFirewallRuleDocument = gql`
    mutation CreateVMFirewallRule($vmId: ID!, $input: CreateFirewallRuleInput!) {
  createVMFirewallRule(vmId: $vmId, input: $input) {
    id
    ruleSetId
    name
    description
    action
    direction
    priority
    protocol
    srcPortStart
    srcPortEnd
    dstPortStart
    dstPortEnd
    srcIpAddr
    srcIpMask
    dstIpAddr
    dstIpMask
    connectionState
    overridesDept
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useCreateVmFirewallRuleMutation__
 *
 * To run a mutation, you first call `useCreateVmFirewallRuleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateVmFirewallRuleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createVmFirewallRuleMutation, { data, loading, error }] = useCreateVmFirewallRuleMutation({
 *   variables: {
 *      vmId: // value for 'vmId'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateVmFirewallRuleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateVmFirewallRuleMutation, CreateVmFirewallRuleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateVmFirewallRuleMutation, CreateVmFirewallRuleMutationVariables>(CreateVmFirewallRuleDocument, options);
      }
export type CreateVmFirewallRuleMutationHookResult = ReturnType<typeof useCreateVmFirewallRuleMutation>;
export type CreateVmFirewallRuleMutationResult = ApolloReactCommon.MutationResult<CreateVmFirewallRuleMutation>;
export const UpdateFirewallRuleDocument = gql`
    mutation UpdateFirewallRule($ruleId: ID!, $input: UpdateFirewallRuleInput!) {
  updateFirewallRule(ruleId: $ruleId, input: $input) {
    id
    ruleSetId
    name
    description
    action
    direction
    priority
    protocol
    srcPortStart
    srcPortEnd
    dstPortStart
    dstPortEnd
    srcIpAddr
    srcIpMask
    dstIpAddr
    dstIpMask
    connectionState
    overridesDept
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useUpdateFirewallRuleMutation__
 *
 * To run a mutation, you first call `useUpdateFirewallRuleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateFirewallRuleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateFirewallRuleMutation, { data, loading, error }] = useUpdateFirewallRuleMutation({
 *   variables: {
 *      ruleId: // value for 'ruleId'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateFirewallRuleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateFirewallRuleMutation, UpdateFirewallRuleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateFirewallRuleMutation, UpdateFirewallRuleMutationVariables>(UpdateFirewallRuleDocument, options);
      }
export type UpdateFirewallRuleMutationHookResult = ReturnType<typeof useUpdateFirewallRuleMutation>;
export type UpdateFirewallRuleMutationResult = ApolloReactCommon.MutationResult<UpdateFirewallRuleMutation>;
export const DeleteFirewallRuleDocument = gql`
    mutation DeleteFirewallRule($ruleId: ID!) {
  deleteFirewallRule(ruleId: $ruleId)
}
    `;

/**
 * __useDeleteFirewallRuleMutation__
 *
 * To run a mutation, you first call `useDeleteFirewallRuleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteFirewallRuleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteFirewallRuleMutation, { data, loading, error }] = useDeleteFirewallRuleMutation({
 *   variables: {
 *      ruleId: // value for 'ruleId'
 *   },
 * });
 */
export function useDeleteFirewallRuleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteFirewallRuleMutation, DeleteFirewallRuleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteFirewallRuleMutation, DeleteFirewallRuleMutationVariables>(DeleteFirewallRuleDocument, options);
      }
export type DeleteFirewallRuleMutationHookResult = ReturnType<typeof useDeleteFirewallRuleMutation>;
export type DeleteFirewallRuleMutationResult = ApolloReactCommon.MutationResult<DeleteFirewallRuleMutation>;
export const FlushFirewallRulesDocument = gql`
    mutation FlushFirewallRules($vmId: ID!) {
  flushFirewallRules(vmId: $vmId) {
    success
    vmId
    rulesApplied
    libvirtFilterName
    timestamp
  }
}
    `;

/**
 * __useFlushFirewallRulesMutation__
 *
 * To run a mutation, you first call `useFlushFirewallRulesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useFlushFirewallRulesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [flushFirewallRulesMutation, { data, loading, error }] = useFlushFirewallRulesMutation({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useFlushFirewallRulesMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<FlushFirewallRulesMutation, FlushFirewallRulesMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<FlushFirewallRulesMutation, FlushFirewallRulesMutationVariables>(FlushFirewallRulesDocument, options);
      }
export type FlushFirewallRulesMutationHookResult = ReturnType<typeof useFlushFirewallRulesMutation>;
export type FlushFirewallRulesMutationResult = ApolloReactCommon.MutationResult<FlushFirewallRulesMutation>;
export const SyncFirewallToLibvirtDocument = gql`
    mutation SyncFirewallToLibvirt {
  syncFirewallToLibvirt {
    success
    filtersCreated
    filtersUpdated
    vmsUpdated
    errors
  }
}
    `;

/**
 * __useSyncFirewallToLibvirtMutation__
 *
 * To run a mutation, you first call `useSyncFirewallToLibvirtMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSyncFirewallToLibvirtMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [syncFirewallToLibvirtMutation, { data, loading, error }] = useSyncFirewallToLibvirtMutation({
 *   variables: {
 *   },
 * });
 */
export function useSyncFirewallToLibvirtMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SyncFirewallToLibvirtMutation, SyncFirewallToLibvirtMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SyncFirewallToLibvirtMutation, SyncFirewallToLibvirtMutationVariables>(SyncFirewallToLibvirtDocument, options);
      }
export type SyncFirewallToLibvirtMutationHookResult = ReturnType<typeof useSyncFirewallToLibvirtMutation>;
export type SyncFirewallToLibvirtMutationResult = ApolloReactCommon.MutationResult<SyncFirewallToLibvirtMutation>;
export const CleanupInfinibayFirewallDocument = gql`
    mutation CleanupInfinibayFirewall {
  cleanupInfinibayFirewall {
    success
    filtersRemoved
    filterNames
  }
}
    `;

/**
 * __useCleanupInfinibayFirewallMutation__
 *
 * To run a mutation, you first call `useCleanupInfinibayFirewallMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCleanupInfinibayFirewallMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cleanupInfinibayFirewallMutation, { data, loading, error }] = useCleanupInfinibayFirewallMutation({
 *   variables: {
 *   },
 * });
 */
export function useCleanupInfinibayFirewallMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CleanupInfinibayFirewallMutation, CleanupInfinibayFirewallMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CleanupInfinibayFirewallMutation, CleanupInfinibayFirewallMutationVariables>(CleanupInfinibayFirewallDocument, options);
      }
export type CleanupInfinibayFirewallMutationHookResult = ReturnType<typeof useCleanupInfinibayFirewallMutation>;
export type CleanupInfinibayFirewallMutationResult = ApolloReactCommon.MutationResult<CleanupInfinibayFirewallMutation>;
export const CreateScriptDocument = gql`
    mutation CreateScript($input: CreateScriptInput!) {
  createScript(input: $input) {
    success
    message
    error
    script {
      id
      name
      description
      fileName
      category
      tags
      os
      shell
      hasInputs
      inputCount
      createdAt
      updatedAt
      createdBy {
        id
        firstName
        lastName
      }
    }
  }
}
    `;

/**
 * __useCreateScriptMutation__
 *
 * To run a mutation, you first call `useCreateScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createScriptMutation, { data, loading, error }] = useCreateScriptMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateScriptMutation, CreateScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateScriptMutation, CreateScriptMutationVariables>(CreateScriptDocument, options);
      }
export type CreateScriptMutationHookResult = ReturnType<typeof useCreateScriptMutation>;
export type CreateScriptMutationResult = ApolloReactCommon.MutationResult<CreateScriptMutation>;
export const UpdateScriptDocument = gql`
    mutation UpdateScript($input: UpdateScriptInput!) {
  updateScript(input: $input) {
    success
    message
    error
    script {
      id
      name
      description
      fileName
      category
      tags
      os
      shell
      hasInputs
      inputCount
      content
      parsedInputs {
        name
        type
        label
        description
        required
        default
        options {
          label
          value
        }
      }
      createdAt
      updatedAt
    }
  }
}
    `;

/**
 * __useUpdateScriptMutation__
 *
 * To run a mutation, you first call `useUpdateScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateScriptMutation, { data, loading, error }] = useUpdateScriptMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateScriptMutation, UpdateScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateScriptMutation, UpdateScriptMutationVariables>(UpdateScriptDocument, options);
      }
export type UpdateScriptMutationHookResult = ReturnType<typeof useUpdateScriptMutation>;
export type UpdateScriptMutationResult = ApolloReactCommon.MutationResult<UpdateScriptMutation>;
export const DeleteScriptDocument = gql`
    mutation DeleteScript($id: ID!, $force: Boolean) {
  deleteScript(id: $id, force: $force) {
    success
    message
    error
  }
}
    `;

/**
 * __useDeleteScriptMutation__
 *
 * To run a mutation, you first call `useDeleteScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteScriptMutation, { data, loading, error }] = useDeleteScriptMutation({
 *   variables: {
 *      id: // value for 'id'
 *      force: // value for 'force'
 *   },
 * });
 */
export function useDeleteScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteScriptMutation, DeleteScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteScriptMutation, DeleteScriptMutationVariables>(DeleteScriptDocument, options);
      }
export type DeleteScriptMutationHookResult = ReturnType<typeof useDeleteScriptMutation>;
export type DeleteScriptMutationResult = ApolloReactCommon.MutationResult<DeleteScriptMutation>;
export const AssignScriptToDepartmentDocument = gql`
    mutation AssignScriptToDepartment($scriptId: ID!, $departmentId: ID!) {
  assignScriptToDepartment(scriptId: $scriptId, departmentId: $departmentId)
}
    `;

/**
 * __useAssignScriptToDepartmentMutation__
 *
 * To run a mutation, you first call `useAssignScriptToDepartmentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignScriptToDepartmentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignScriptToDepartmentMutation, { data, loading, error }] = useAssignScriptToDepartmentMutation({
 *   variables: {
 *      scriptId: // value for 'scriptId'
 *      departmentId: // value for 'departmentId'
 *   },
 * });
 */
export function useAssignScriptToDepartmentMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<AssignScriptToDepartmentMutation, AssignScriptToDepartmentMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<AssignScriptToDepartmentMutation, AssignScriptToDepartmentMutationVariables>(AssignScriptToDepartmentDocument, options);
      }
export type AssignScriptToDepartmentMutationHookResult = ReturnType<typeof useAssignScriptToDepartmentMutation>;
export type AssignScriptToDepartmentMutationResult = ApolloReactCommon.MutationResult<AssignScriptToDepartmentMutation>;
export const UnassignScriptFromDepartmentDocument = gql`
    mutation UnassignScriptFromDepartment($scriptId: ID!, $departmentId: ID!) {
  unassignScriptFromDepartment(scriptId: $scriptId, departmentId: $departmentId)
}
    `;

/**
 * __useUnassignScriptFromDepartmentMutation__
 *
 * To run a mutation, you first call `useUnassignScriptFromDepartmentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUnassignScriptFromDepartmentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [unassignScriptFromDepartmentMutation, { data, loading, error }] = useUnassignScriptFromDepartmentMutation({
 *   variables: {
 *      scriptId: // value for 'scriptId'
 *      departmentId: // value for 'departmentId'
 *   },
 * });
 */
export function useUnassignScriptFromDepartmentMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UnassignScriptFromDepartmentMutation, UnassignScriptFromDepartmentMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UnassignScriptFromDepartmentMutation, UnassignScriptFromDepartmentMutationVariables>(UnassignScriptFromDepartmentDocument, options);
      }
export type UnassignScriptFromDepartmentMutationHookResult = ReturnType<typeof useUnassignScriptFromDepartmentMutation>;
export type UnassignScriptFromDepartmentMutationResult = ApolloReactCommon.MutationResult<UnassignScriptFromDepartmentMutation>;
export const ExecuteScriptDocument = gql`
    mutation ExecuteScript($input: ExecuteScriptInput!) {
  executeScript(input: $input) {
    success
    message
    error
    execution {
      id
      script {
        id
        name
      }
      machine {
        id
        name
      }
      executionType
      status
      inputValues
      createdAt
    }
  }
}
    `;

/**
 * __useExecuteScriptMutation__
 *
 * To run a mutation, you first call `useExecuteScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExecuteScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [executeScriptMutation, { data, loading, error }] = useExecuteScriptMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useExecuteScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ExecuteScriptMutation, ExecuteScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ExecuteScriptMutation, ExecuteScriptMutationVariables>(ExecuteScriptDocument, options);
      }
export type ExecuteScriptMutationHookResult = ReturnType<typeof useExecuteScriptMutation>;
export type ExecuteScriptMutationResult = ApolloReactCommon.MutationResult<ExecuteScriptMutation>;
export const CancelScriptExecutionDocument = gql`
    mutation CancelScriptExecution($id: ID!) {
  cancelScriptExecution(id: $id) {
    success
    message
    error
    execution {
      id
      status
      completedAt
      error
    }
  }
}
    `;

/**
 * __useCancelScriptExecutionMutation__
 *
 * To run a mutation, you first call `useCancelScriptExecutionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCancelScriptExecutionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cancelScriptExecutionMutation, { data, loading, error }] = useCancelScriptExecutionMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCancelScriptExecutionMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CancelScriptExecutionMutation, CancelScriptExecutionMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CancelScriptExecutionMutation, CancelScriptExecutionMutationVariables>(CancelScriptExecutionDocument, options);
      }
export type CancelScriptExecutionMutationHookResult = ReturnType<typeof useCancelScriptExecutionMutation>;
export type CancelScriptExecutionMutationResult = ApolloReactCommon.MutationResult<CancelScriptExecutionMutation>;
export const ScheduleScriptDocument = gql`
    mutation ScheduleScript($input: ScheduleScriptInput!) {
  scheduleScript(input: $input) {
    success
    message
    error
    executionIds
    executions {
      id
      status
      executionType
      scheduledFor
      repeatIntervalMinutes
      maxExecutions
      executionCount
      scheduleType
      nextExecutionAt
      isActive
      inputValues
      script {
        id
        name
      }
      machine {
        id
        name
        status
      }
      triggeredBy {
        id
        firstName
        lastName
      }
      createdAt
    }
  }
}
    `;

/**
 * __useScheduleScriptMutation__
 *
 * To run a mutation, you first call `useScheduleScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useScheduleScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [scheduleScriptMutation, { data, loading, error }] = useScheduleScriptMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useScheduleScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ScheduleScriptMutation, ScheduleScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ScheduleScriptMutation, ScheduleScriptMutationVariables>(ScheduleScriptDocument, options);
      }
export type ScheduleScriptMutationHookResult = ReturnType<typeof useScheduleScriptMutation>;
export type ScheduleScriptMutationResult = ApolloReactCommon.MutationResult<ScheduleScriptMutation>;
export const UpdateScheduledScriptDocument = gql`
    mutation UpdateScheduledScript($input: UpdateScheduledScriptInput!) {
  updateScheduledScript(input: $input) {
    success
    message
    error
    executionIds
    executions {
      id
      status
      executionType
      scheduledFor
      repeatIntervalMinutes
      maxExecutions
      executionCount
      scheduleType
      nextExecutionAt
      isActive
      inputValues
      script {
        id
        name
      }
      machine {
        id
        name
        status
      }
      triggeredBy {
        id
        firstName
        lastName
      }
      createdAt
    }
  }
}
    `;

/**
 * __useUpdateScheduledScriptMutation__
 *
 * To run a mutation, you first call `useUpdateScheduledScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateScheduledScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateScheduledScriptMutation, { data, loading, error }] = useUpdateScheduledScriptMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateScheduledScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateScheduledScriptMutation, UpdateScheduledScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateScheduledScriptMutation, UpdateScheduledScriptMutationVariables>(UpdateScheduledScriptDocument, options);
      }
export type UpdateScheduledScriptMutationHookResult = ReturnType<typeof useUpdateScheduledScriptMutation>;
export type UpdateScheduledScriptMutationResult = ApolloReactCommon.MutationResult<UpdateScheduledScriptMutation>;
export const CancelScheduledScriptDocument = gql`
    mutation CancelScheduledScript($executionId: ID!) {
  cancelScheduledScript(executionId: $executionId) {
    success
    message
    error
  }
}
    `;

/**
 * __useCancelScheduledScriptMutation__
 *
 * To run a mutation, you first call `useCancelScheduledScriptMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCancelScheduledScriptMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cancelScheduledScriptMutation, { data, loading, error }] = useCancelScheduledScriptMutation({
 *   variables: {
 *      executionId: // value for 'executionId'
 *   },
 * });
 */
export function useCancelScheduledScriptMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CancelScheduledScriptMutation, CancelScheduledScriptMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CancelScheduledScriptMutation, CancelScheduledScriptMutationVariables>(CancelScheduledScriptDocument, options);
      }
export type CancelScheduledScriptMutationHookResult = ReturnType<typeof useCancelScheduledScriptMutation>;
export type CancelScheduledScriptMutationResult = ApolloReactCommon.MutationResult<CancelScheduledScriptMutation>;
export const CreateIdentityProviderDocument = gql`
    mutation CreateIdentityProvider($input: CreateIdentityProviderInput!) {
  createIdentityProvider(input: $input) {
    id
    name
    providerType
    status
    enabled
    domain
    host
    port
    useTls
    tlsCa
    tlsInsecureSkipVerify
    baseDn
    bindDn
    hasBindPassword
    userFilter
    groupFilter
    attributes
    lastTestAt
    lastSyncAt
    lastError
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useCreateIdentityProviderMutation__
 *
 * To run a mutation, you first call `useCreateIdentityProviderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateIdentityProviderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createIdentityProviderMutation, { data, loading, error }] = useCreateIdentityProviderMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateIdentityProviderMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateIdentityProviderMutation, CreateIdentityProviderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateIdentityProviderMutation, CreateIdentityProviderMutationVariables>(CreateIdentityProviderDocument, options);
      }
export type CreateIdentityProviderMutationHookResult = ReturnType<typeof useCreateIdentityProviderMutation>;
export type CreateIdentityProviderMutationResult = ApolloReactCommon.MutationResult<CreateIdentityProviderMutation>;
export const UpdateIdentityProviderDocument = gql`
    mutation UpdateIdentityProvider($id: ID!, $input: UpdateIdentityProviderInput!) {
  updateIdentityProvider(id: $id, input: $input) {
    id
    name
    providerType
    status
    enabled
    domain
    host
    port
    useTls
    tlsCa
    tlsInsecureSkipVerify
    baseDn
    bindDn
    hasBindPassword
    userFilter
    groupFilter
    attributes
    lastTestAt
    lastSyncAt
    lastError
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useUpdateIdentityProviderMutation__
 *
 * To run a mutation, you first call `useUpdateIdentityProviderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateIdentityProviderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateIdentityProviderMutation, { data, loading, error }] = useUpdateIdentityProviderMutation({
 *   variables: {
 *      id: // value for 'id'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateIdentityProviderMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateIdentityProviderMutation, UpdateIdentityProviderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateIdentityProviderMutation, UpdateIdentityProviderMutationVariables>(UpdateIdentityProviderDocument, options);
      }
export type UpdateIdentityProviderMutationHookResult = ReturnType<typeof useUpdateIdentityProviderMutation>;
export type UpdateIdentityProviderMutationResult = ApolloReactCommon.MutationResult<UpdateIdentityProviderMutation>;
export const DeleteIdentityProviderDocument = gql`
    mutation DeleteIdentityProvider($id: ID!) {
  deleteIdentityProvider(id: $id)
}
    `;

/**
 * __useDeleteIdentityProviderMutation__
 *
 * To run a mutation, you first call `useDeleteIdentityProviderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteIdentityProviderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteIdentityProviderMutation, { data, loading, error }] = useDeleteIdentityProviderMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteIdentityProviderMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteIdentityProviderMutation, DeleteIdentityProviderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteIdentityProviderMutation, DeleteIdentityProviderMutationVariables>(DeleteIdentityProviderDocument, options);
      }
export type DeleteIdentityProviderMutationHookResult = ReturnType<typeof useDeleteIdentityProviderMutation>;
export type DeleteIdentityProviderMutationResult = ApolloReactCommon.MutationResult<DeleteIdentityProviderMutation>;
export const TestIdentityProviderDocument = gql`
    mutation TestIdentityProvider($id: ID!) {
  testIdentityProvider(id: $id) {
    success
    message
    latencyMs
    provider {
      id
      name
      providerType
      status
      enabled
      lastTestAt
      lastError
    }
  }
}
    `;

/**
 * __useTestIdentityProviderMutation__
 *
 * To run a mutation, you first call `useTestIdentityProviderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTestIdentityProviderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [testIdentityProviderMutation, { data, loading, error }] = useTestIdentityProviderMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useTestIdentityProviderMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<TestIdentityProviderMutation, TestIdentityProviderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<TestIdentityProviderMutation, TestIdentityProviderMutationVariables>(TestIdentityProviderDocument, options);
      }
export type TestIdentityProviderMutationHookResult = ReturnType<typeof useTestIdentityProviderMutation>;
export type TestIdentityProviderMutationResult = ApolloReactCommon.MutationResult<TestIdentityProviderMutation>;
export const TestIdentityProviderConfigDocument = gql`
    mutation TestIdentityProviderConfig($input: CreateIdentityProviderInput!) {
  testIdentityProviderConfig(input: $input) {
    success
    message
    latencyMs
  }
}
    `;

/**
 * __useTestIdentityProviderConfigMutation__
 *
 * To run a mutation, you first call `useTestIdentityProviderConfigMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTestIdentityProviderConfigMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [testIdentityProviderConfigMutation, { data, loading, error }] = useTestIdentityProviderConfigMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useTestIdentityProviderConfigMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<TestIdentityProviderConfigMutation, TestIdentityProviderConfigMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<TestIdentityProviderConfigMutation, TestIdentityProviderConfigMutationVariables>(TestIdentityProviderConfigDocument, options);
      }
export type TestIdentityProviderConfigMutationHookResult = ReturnType<typeof useTestIdentityProviderConfigMutation>;
export type TestIdentityProviderConfigMutationResult = ApolloReactCommon.MutationResult<TestIdentityProviderConfigMutation>;
export const SyncIdentityProviderDocument = gql`
    mutation SyncIdentityProvider($id: ID!) {
  syncIdentityProvider(id: $id) {
    success
    message
    syncRunId
    usersCreated
    usersUpdated
    usersDisabled
    groupsSeen
    provider {
      id
      status
      lastSyncAt
      lastError
    }
  }
}
    `;

/**
 * __useSyncIdentityProviderMutation__
 *
 * To run a mutation, you first call `useSyncIdentityProviderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSyncIdentityProviderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [syncIdentityProviderMutation, { data, loading, error }] = useSyncIdentityProviderMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSyncIdentityProviderMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SyncIdentityProviderMutation, SyncIdentityProviderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SyncIdentityProviderMutation, SyncIdentityProviderMutationVariables>(SyncIdentityProviderDocument, options);
      }
export type SyncIdentityProviderMutationHookResult = ReturnType<typeof useSyncIdentityProviderMutation>;
export type SyncIdentityProviderMutationResult = ApolloReactCommon.MutationResult<SyncIdentityProviderMutation>;
export const UpsertIdentityGroupRoleMappingDocument = gql`
    mutation UpsertIdentityGroupRoleMapping($input: UpsertIdentityGroupRoleMappingInput!) {
  upsertIdentityGroupRoleMapping(input: $input) {
    id
    providerId
    groupDn
    groupName
    role
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useUpsertIdentityGroupRoleMappingMutation__
 *
 * To run a mutation, you first call `useUpsertIdentityGroupRoleMappingMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpsertIdentityGroupRoleMappingMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [upsertIdentityGroupRoleMappingMutation, { data, loading, error }] = useUpsertIdentityGroupRoleMappingMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpsertIdentityGroupRoleMappingMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpsertIdentityGroupRoleMappingMutation, UpsertIdentityGroupRoleMappingMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpsertIdentityGroupRoleMappingMutation, UpsertIdentityGroupRoleMappingMutationVariables>(UpsertIdentityGroupRoleMappingDocument, options);
      }
export type UpsertIdentityGroupRoleMappingMutationHookResult = ReturnType<typeof useUpsertIdentityGroupRoleMappingMutation>;
export type UpsertIdentityGroupRoleMappingMutationResult = ApolloReactCommon.MutationResult<UpsertIdentityGroupRoleMappingMutation>;
export const DeleteIdentityGroupRoleMappingDocument = gql`
    mutation DeleteIdentityGroupRoleMapping($id: ID!) {
  deleteIdentityGroupRoleMapping(id: $id)
}
    `;

/**
 * __useDeleteIdentityGroupRoleMappingMutation__
 *
 * To run a mutation, you first call `useDeleteIdentityGroupRoleMappingMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteIdentityGroupRoleMappingMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteIdentityGroupRoleMappingMutation, { data, loading, error }] = useDeleteIdentityGroupRoleMappingMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteIdentityGroupRoleMappingMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteIdentityGroupRoleMappingMutation, DeleteIdentityGroupRoleMappingMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteIdentityGroupRoleMappingMutation, DeleteIdentityGroupRoleMappingMutationVariables>(DeleteIdentityGroupRoleMappingDocument, options);
      }
export type DeleteIdentityGroupRoleMappingMutationHookResult = ReturnType<typeof useDeleteIdentityGroupRoleMappingMutation>;
export type DeleteIdentityGroupRoleMappingMutationResult = ApolloReactCommon.MutationResult<DeleteIdentityGroupRoleMappingMutation>;
export const RefreshTokenDocument = gql`
    mutation RefreshToken($refreshToken: String!) {
  refreshToken(refreshToken: $refreshToken) {
    token
    refreshToken
    expiresIn
  }
}
    `;

/**
 * __useRefreshTokenMutation__
 *
 * To run a mutation, you first call `useRefreshTokenMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRefreshTokenMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [refreshTokenMutation, { data, loading, error }] = useRefreshTokenMutation({
 *   variables: {
 *      refreshToken: // value for 'refreshToken'
 *   },
 * });
 */
export function useRefreshTokenMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RefreshTokenMutation, RefreshTokenMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RefreshTokenMutation, RefreshTokenMutationVariables>(RefreshTokenDocument, options);
      }
export type RefreshTokenMutationHookResult = ReturnType<typeof useRefreshTokenMutation>;
export type RefreshTokenMutationResult = ApolloReactCommon.MutationResult<RefreshTokenMutation>;
export const LogoutDocument = gql`
    mutation Logout {
  logout
}
    `;

/**
 * __useLogoutMutation__
 *
 * To run a mutation, you first call `useLogoutMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLogoutMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [logoutMutation, { data, loading, error }] = useLogoutMutation({
 *   variables: {
 *   },
 * });
 */
export function useLogoutMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<LogoutMutation, LogoutMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<LogoutMutation, LogoutMutationVariables>(LogoutDocument, options);
      }
export type LogoutMutationHookResult = ReturnType<typeof useLogoutMutation>;
export type LogoutMutationResult = ApolloReactCommon.MutationResult<LogoutMutation>;
export const SetRolePermissionDocument = gql`
    mutation SetRolePermission($input: SetRolePermissionInput!) {
  setRolePermission(input: $input) {
    ...RoleFields
  }
}
    ${RoleFieldsFragmentDoc}`;

/**
 * __useSetRolePermissionMutation__
 *
 * To run a mutation, you first call `useSetRolePermissionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetRolePermissionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setRolePermissionMutation, { data, loading, error }] = useSetRolePermissionMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSetRolePermissionMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetRolePermissionMutation, SetRolePermissionMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetRolePermissionMutation, SetRolePermissionMutationVariables>(SetRolePermissionDocument, options);
      }
export type SetRolePermissionMutationHookResult = ReturnType<typeof useSetRolePermissionMutation>;
export type SetRolePermissionMutationResult = ApolloReactCommon.MutationResult<SetRolePermissionMutation>;
export const RemoveRolePermissionDocument = gql`
    mutation RemoveRolePermission($input: RemoveRolePermissionInput!) {
  removeRolePermission(input: $input) {
    ...RoleFields
  }
}
    ${RoleFieldsFragmentDoc}`;

/**
 * __useRemoveRolePermissionMutation__
 *
 * To run a mutation, you first call `useRemoveRolePermissionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveRolePermissionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeRolePermissionMutation, { data, loading, error }] = useRemoveRolePermissionMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useRemoveRolePermissionMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RemoveRolePermissionMutation, RemoveRolePermissionMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RemoveRolePermissionMutation, RemoveRolePermissionMutationVariables>(RemoveRolePermissionDocument, options);
      }
export type RemoveRolePermissionMutationHookResult = ReturnType<typeof useRemoveRolePermissionMutation>;
export type RemoveRolePermissionMutationResult = ApolloReactCommon.MutationResult<RemoveRolePermissionMutation>;
export const CreateRoleDocument = gql`
    mutation CreateRole($input: CreateRoleInput!) {
  createRole(input: $input) {
    ...RoleFields
  }
}
    ${RoleFieldsFragmentDoc}`;

/**
 * __useCreateRoleMutation__
 *
 * To run a mutation, you first call `useCreateRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createRoleMutation, { data, loading, error }] = useCreateRoleMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateRoleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateRoleMutation, CreateRoleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateRoleMutation, CreateRoleMutationVariables>(CreateRoleDocument, options);
      }
export type CreateRoleMutationHookResult = ReturnType<typeof useCreateRoleMutation>;
export type CreateRoleMutationResult = ApolloReactCommon.MutationResult<CreateRoleMutation>;
export const UpdateRoleDocument = gql`
    mutation UpdateRole($input: UpdateRoleInput!) {
  updateRole(input: $input) {
    ...RoleFields
  }
}
    ${RoleFieldsFragmentDoc}`;

/**
 * __useUpdateRoleMutation__
 *
 * To run a mutation, you first call `useUpdateRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateRoleMutation, { data, loading, error }] = useUpdateRoleMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateRoleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateRoleMutation, UpdateRoleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateRoleMutation, UpdateRoleMutationVariables>(UpdateRoleDocument, options);
      }
export type UpdateRoleMutationHookResult = ReturnType<typeof useUpdateRoleMutation>;
export type UpdateRoleMutationResult = ApolloReactCommon.MutationResult<UpdateRoleMutation>;
export const DeleteRoleDocument = gql`
    mutation DeleteRole($id: String!) {
  deleteRole(id: $id)
}
    `;

/**
 * __useDeleteRoleMutation__
 *
 * To run a mutation, you first call `useDeleteRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteRoleMutation, { data, loading, error }] = useDeleteRoleMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteRoleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteRoleMutation, DeleteRoleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteRoleMutation, DeleteRoleMutationVariables>(DeleteRoleDocument, options);
      }
export type DeleteRoleMutationHookResult = ReturnType<typeof useDeleteRoleMutation>;
export type DeleteRoleMutationResult = ApolloReactCommon.MutationResult<DeleteRoleMutation>;
export const ResetRoleToDefaultDocument = gql`
    mutation ResetRoleToDefault($roleId: String!) {
  resetRoleToDefault(roleId: $roleId) {
    ...RoleFields
  }
}
    ${RoleFieldsFragmentDoc}`;

/**
 * __useResetRoleToDefaultMutation__
 *
 * To run a mutation, you first call `useResetRoleToDefaultMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResetRoleToDefaultMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resetRoleToDefaultMutation, { data, loading, error }] = useResetRoleToDefaultMutation({
 *   variables: {
 *      roleId: // value for 'roleId'
 *   },
 * });
 */
export function useResetRoleToDefaultMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ResetRoleToDefaultMutation, ResetRoleToDefaultMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ResetRoleToDefaultMutation, ResetRoleToDefaultMutationVariables>(ResetRoleToDefaultDocument, options);
      }
export type ResetRoleToDefaultMutationHookResult = ReturnType<typeof useResetRoleToDefaultMutation>;
export type ResetRoleToDefaultMutationResult = ApolloReactCommon.MutationResult<ResetRoleToDefaultMutation>;
export const AssignUserRoleDocument = gql`
    mutation AssignUserRole($input: AssignUserRoleInput!) {
  assignUserRole(input: $input)
}
    `;

/**
 * __useAssignUserRoleMutation__
 *
 * To run a mutation, you first call `useAssignUserRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignUserRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignUserRoleMutation, { data, loading, error }] = useAssignUserRoleMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useAssignUserRoleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<AssignUserRoleMutation, AssignUserRoleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<AssignUserRoleMutation, AssignUserRoleMutationVariables>(AssignUserRoleDocument, options);
      }
export type AssignUserRoleMutationHookResult = ReturnType<typeof useAssignUserRoleMutation>;
export type AssignUserRoleMutationResult = ApolloReactCommon.MutationResult<AssignUserRoleMutation>;
export const SetUserPermissionOverrideDocument = gql`
    mutation SetUserPermissionOverride($input: SetUserPermissionOverrideInput!) {
  setUserPermissionOverride(input: $input) {
    id
    userId
    permission
    scope
    effect
  }
}
    `;

/**
 * __useSetUserPermissionOverrideMutation__
 *
 * To run a mutation, you first call `useSetUserPermissionOverrideMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetUserPermissionOverrideMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setUserPermissionOverrideMutation, { data, loading, error }] = useSetUserPermissionOverrideMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSetUserPermissionOverrideMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SetUserPermissionOverrideMutation, SetUserPermissionOverrideMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SetUserPermissionOverrideMutation, SetUserPermissionOverrideMutationVariables>(SetUserPermissionOverrideDocument, options);
      }
export type SetUserPermissionOverrideMutationHookResult = ReturnType<typeof useSetUserPermissionOverrideMutation>;
export type SetUserPermissionOverrideMutationResult = ApolloReactCommon.MutationResult<SetUserPermissionOverrideMutation>;
export const ClearUserPermissionOverrideDocument = gql`
    mutation ClearUserPermissionOverride($userId: String!, $permission: String!) {
  clearUserPermissionOverride(userId: $userId, permission: $permission)
}
    `;

/**
 * __useClearUserPermissionOverrideMutation__
 *
 * To run a mutation, you first call `useClearUserPermissionOverrideMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useClearUserPermissionOverrideMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [clearUserPermissionOverrideMutation, { data, loading, error }] = useClearUserPermissionOverrideMutation({
 *   variables: {
 *      userId: // value for 'userId'
 *      permission: // value for 'permission'
 *   },
 * });
 */
export function useClearUserPermissionOverrideMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ClearUserPermissionOverrideMutation, ClearUserPermissionOverrideMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ClearUserPermissionOverrideMutation, ClearUserPermissionOverrideMutationVariables>(ClearUserPermissionOverrideDocument, options);
      }
export type ClearUserPermissionOverrideMutationHookResult = ReturnType<typeof useClearUserPermissionOverrideMutation>;
export type ClearUserPermissionOverrideMutationResult = ApolloReactCommon.MutationResult<ClearUserPermissionOverrideMutation>;
export const CreateBackupDocument = gql`
    mutation createBackup($input: CreateBackupInput!) {
  createBackup(input: $input) {
    success
    backupId
    vmId
    type
    totalSize
    durationMs
    error
  }
}
    `;

/**
 * __useCreateBackupMutation__
 *
 * To run a mutation, you first call `useCreateBackupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateBackupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createBackupMutation, { data, loading, error }] = useCreateBackupMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateBackupMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateBackupMutation, CreateBackupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateBackupMutation, CreateBackupMutationVariables>(CreateBackupDocument, options);
      }
export type CreateBackupMutationHookResult = ReturnType<typeof useCreateBackupMutation>;
export type CreateBackupMutationResult = ApolloReactCommon.MutationResult<CreateBackupMutation>;
export const RestoreBackupDocument = gql`
    mutation restoreBackup($input: RestoreBackupInput!) {
  restoreBackup(input: $input) {
    success
    backupId
    vmId
    restoredDiskPaths
    durationMs
    error
  }
}
    `;

/**
 * __useRestoreBackupMutation__
 *
 * To run a mutation, you first call `useRestoreBackupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRestoreBackupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [restoreBackupMutation, { data, loading, error }] = useRestoreBackupMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useRestoreBackupMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RestoreBackupMutation, RestoreBackupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RestoreBackupMutation, RestoreBackupMutationVariables>(RestoreBackupDocument, options);
      }
export type RestoreBackupMutationHookResult = ReturnType<typeof useRestoreBackupMutation>;
export type RestoreBackupMutationResult = ApolloReactCommon.MutationResult<RestoreBackupMutation>;
export const DeleteBackupDocument = gql`
    mutation deleteBackup($input: DeleteBackupInput!) {
  deleteBackup(input: $input) {
    success
    message
  }
}
    `;

/**
 * __useDeleteBackupMutation__
 *
 * To run a mutation, you first call `useDeleteBackupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteBackupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteBackupMutation, { data, loading, error }] = useDeleteBackupMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useDeleteBackupMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteBackupMutation, DeleteBackupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteBackupMutation, DeleteBackupMutationVariables>(DeleteBackupDocument, options);
      }
export type DeleteBackupMutationHookResult = ReturnType<typeof useDeleteBackupMutation>;
export type DeleteBackupMutationResult = ApolloReactCommon.MutationResult<DeleteBackupMutation>;
export const CreateBackupScheduleDocument = gql`
    mutation createBackupSchedule($input: CreateScheduleInput!) {
  createBackupSchedule(input: $input) {
    id
    scheduleId
    vmId
    type
    cronExpression
    retentionCount
    destinationDir
    compression
    enabled
    label
    nextRunAt
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useCreateBackupScheduleMutation__
 *
 * To run a mutation, you first call `useCreateBackupScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateBackupScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createBackupScheduleMutation, { data, loading, error }] = useCreateBackupScheduleMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateBackupScheduleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateBackupScheduleMutation, CreateBackupScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateBackupScheduleMutation, CreateBackupScheduleMutationVariables>(CreateBackupScheduleDocument, options);
      }
export type CreateBackupScheduleMutationHookResult = ReturnType<typeof useCreateBackupScheduleMutation>;
export type CreateBackupScheduleMutationResult = ApolloReactCommon.MutationResult<CreateBackupScheduleMutation>;
export const UpdateBackupScheduleDocument = gql`
    mutation updateBackupSchedule($id: ID!, $input: UpdateScheduleInput!) {
  updateBackupSchedule(id: $id, input: $input) {
    id
    scheduleId
    vmId
    type
    cronExpression
    retentionCount
    destinationDir
    compression
    enabled
    label
    nextRunAt
    updatedAt
  }
}
    `;

/**
 * __useUpdateBackupScheduleMutation__
 *
 * To run a mutation, you first call `useUpdateBackupScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateBackupScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateBackupScheduleMutation, { data, loading, error }] = useUpdateBackupScheduleMutation({
 *   variables: {
 *      id: // value for 'id'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateBackupScheduleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateBackupScheduleMutation, UpdateBackupScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateBackupScheduleMutation, UpdateBackupScheduleMutationVariables>(UpdateBackupScheduleDocument, options);
      }
export type UpdateBackupScheduleMutationHookResult = ReturnType<typeof useUpdateBackupScheduleMutation>;
export type UpdateBackupScheduleMutationResult = ApolloReactCommon.MutationResult<UpdateBackupScheduleMutation>;
export const DeleteBackupScheduleDocument = gql`
    mutation deleteBackupSchedule($id: ID!) {
  deleteBackupSchedule(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useDeleteBackupScheduleMutation__
 *
 * To run a mutation, you first call `useDeleteBackupScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteBackupScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteBackupScheduleMutation, { data, loading, error }] = useDeleteBackupScheduleMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteBackupScheduleMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteBackupScheduleMutation, DeleteBackupScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteBackupScheduleMutation, DeleteBackupScheduleMutationVariables>(DeleteBackupScheduleDocument, options);
      }
export type DeleteBackupScheduleMutationHookResult = ReturnType<typeof useDeleteBackupScheduleMutation>;
export type DeleteBackupScheduleMutationResult = ApolloReactCommon.MutationResult<DeleteBackupScheduleMutation>;
export const ApproveNodeDocument = gql`
    mutation ApproveNode($id: ID!, $pairingCode: String) {
  approveNode(id: $id, pairingCode: $pairingCode)
}
    `;

/**
 * __useApproveNodeMutation__
 *
 * To run a mutation, you first call `useApproveNodeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useApproveNodeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [approveNodeMutation, { data, loading, error }] = useApproveNodeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      pairingCode: // value for 'pairingCode'
 *   },
 * });
 */
export function useApproveNodeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ApproveNodeMutation, ApproveNodeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ApproveNodeMutation, ApproveNodeMutationVariables>(ApproveNodeDocument, options);
      }
export type ApproveNodeMutationHookResult = ReturnType<typeof useApproveNodeMutation>;
export type ApproveNodeMutationResult = ApolloReactCommon.MutationResult<ApproveNodeMutation>;
export const RejectNodeDocument = gql`
    mutation RejectNode($id: ID!, $stopRunningVms: Boolean) {
  rejectNode(id: $id, stopRunningVms: $stopRunningVms)
}
    `;

/**
 * __useRejectNodeMutation__
 *
 * To run a mutation, you first call `useRejectNodeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRejectNodeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [rejectNodeMutation, { data, loading, error }] = useRejectNodeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      stopRunningVms: // value for 'stopRunningVms'
 *   },
 * });
 */
export function useRejectNodeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RejectNodeMutation, RejectNodeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RejectNodeMutation, RejectNodeMutationVariables>(RejectNodeDocument, options);
      }
export type RejectNodeMutationHookResult = ReturnType<typeof useRejectNodeMutation>;
export type RejectNodeMutationResult = ApolloReactCommon.MutationResult<RejectNodeMutation>;
export const DeleteNodeDocument = gql`
    mutation DeleteNode($id: ID!, $stopRunningVms: Boolean) {
  deleteNode(id: $id, stopRunningVms: $stopRunningVms)
}
    `;

/**
 * __useDeleteNodeMutation__
 *
 * To run a mutation, you first call `useDeleteNodeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteNodeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteNodeMutation, { data, loading, error }] = useDeleteNodeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      stopRunningVms: // value for 'stopRunningVms'
 *   },
 * });
 */
export function useDeleteNodeMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteNodeMutation, DeleteNodeMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteNodeMutation, DeleteNodeMutationVariables>(DeleteNodeDocument, options);
      }
export type DeleteNodeMutationHookResult = ReturnType<typeof useDeleteNodeMutation>;
export type DeleteNodeMutationResult = ApolloReactCommon.MutationResult<DeleteNodeMutation>;
export const EnablePackageDocument = gql`
    mutation EnablePackage($name: String!) {
  enablePackage(name: $name) {
    id
    name
    version
    displayName
    description
    author
    license
    isBuiltin
    isEnabled
    capabilities
    installedAt
    updatedAt
    checkers {
      id
      name
      type
      dataNeeds
      isEnabled
    }
  }
}
    `;

/**
 * __useEnablePackageMutation__
 *
 * To run a mutation, you first call `useEnablePackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useEnablePackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [enablePackageMutation, { data, loading, error }] = useEnablePackageMutation({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useEnablePackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<EnablePackageMutation, EnablePackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<EnablePackageMutation, EnablePackageMutationVariables>(EnablePackageDocument, options);
      }
export type EnablePackageMutationHookResult = ReturnType<typeof useEnablePackageMutation>;
export type EnablePackageMutationResult = ApolloReactCommon.MutationResult<EnablePackageMutation>;
export const DisablePackageDocument = gql`
    mutation DisablePackage($name: String!) {
  disablePackage(name: $name) {
    id
    name
    version
    displayName
    description
    author
    license
    isBuiltin
    isEnabled
    capabilities
    installedAt
    updatedAt
    checkers {
      id
      name
      type
      dataNeeds
      isEnabled
    }
  }
}
    `;

/**
 * __useDisablePackageMutation__
 *
 * To run a mutation, you first call `useDisablePackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDisablePackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [disablePackageMutation, { data, loading, error }] = useDisablePackageMutation({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useDisablePackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DisablePackageMutation, DisablePackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DisablePackageMutation, DisablePackageMutationVariables>(DisablePackageDocument, options);
      }
export type DisablePackageMutationHookResult = ReturnType<typeof useDisablePackageMutation>;
export type DisablePackageMutationResult = ApolloReactCommon.MutationResult<DisablePackageMutation>;
export const UninstallPackageDocument = gql`
    mutation UninstallPackage($name: String!) {
  uninstallPackage(name: $name)
}
    `;

/**
 * __useUninstallPackageMutation__
 *
 * To run a mutation, you first call `useUninstallPackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUninstallPackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [uninstallPackageMutation, { data, loading, error }] = useUninstallPackageMutation({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useUninstallPackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UninstallPackageMutation, UninstallPackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UninstallPackageMutation, UninstallPackageMutationVariables>(UninstallPackageDocument, options);
      }
export type UninstallPackageMutationHookResult = ReturnType<typeof useUninstallPackageMutation>;
export type UninstallPackageMutationResult = ApolloReactCommon.MutationResult<UninstallPackageMutation>;
export const ResolveRecommendationDocument = gql`
    mutation resolveRecommendation($id: ID!, $actionKey: String!, $params: ResolveRecommendationParamsInput) {
  resolveRecommendation(id: $id, actionKey: $actionKey, params: $params) {
    ...RecommendationResolutionFields
  }
}
    ${RecommendationResolutionFieldsFragmentDoc}`;

/**
 * __useResolveRecommendationMutation__
 *
 * To run a mutation, you first call `useResolveRecommendationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResolveRecommendationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resolveRecommendationMutation, { data, loading, error }] = useResolveRecommendationMutation({
 *   variables: {
 *      id: // value for 'id'
 *      actionKey: // value for 'actionKey'
 *      params: // value for 'params'
 *   },
 * });
 */
export function useResolveRecommendationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ResolveRecommendationMutation, ResolveRecommendationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ResolveRecommendationMutation, ResolveRecommendationMutationVariables>(ResolveRecommendationDocument, options);
      }
export type ResolveRecommendationMutationHookResult = ReturnType<typeof useResolveRecommendationMutation>;
export type ResolveRecommendationMutationResult = ApolloReactCommon.MutationResult<ResolveRecommendationMutation>;
export const CancelResolutionDocument = gql`
    mutation cancelResolution($id: ID!) {
  cancelResolution(id: $id) {
    ...RecommendationResolutionFields
  }
}
    ${RecommendationResolutionFieldsFragmentDoc}`;

/**
 * __useCancelResolutionMutation__
 *
 * To run a mutation, you first call `useCancelResolutionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCancelResolutionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cancelResolutionMutation, { data, loading, error }] = useCancelResolutionMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCancelResolutionMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CancelResolutionMutation, CancelResolutionMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CancelResolutionMutation, CancelResolutionMutationVariables>(CancelResolutionDocument, options);
      }
export type CancelResolutionMutationHookResult = ReturnType<typeof useCancelResolutionMutation>;
export type CancelResolutionMutationResult = ApolloReactCommon.MutationResult<CancelResolutionMutation>;
export const RecommendationResolutionDocument = gql`
    query recommendationResolution($id: ID!) {
  recommendationResolution(id: $id) {
    ...RecommendationResolutionFields
  }
}
    ${RecommendationResolutionFieldsFragmentDoc}`;

/**
 * __useRecommendationResolutionQuery__
 *
 * To run a query within a React component, call `useRecommendationResolutionQuery` and pass it any options that fit your needs.
 * When your component renders, `useRecommendationResolutionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRecommendationResolutionQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useRecommendationResolutionQuery(baseOptions: ApolloReactHooks.QueryHookOptions<RecommendationResolutionQuery, RecommendationResolutionQueryVariables> & ({ variables: RecommendationResolutionQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>(RecommendationResolutionDocument, options);
      }
export function useRecommendationResolutionLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>(RecommendationResolutionDocument, options);
        }
// @ts-ignore
export function useRecommendationResolutionSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>;
export function useRecommendationResolutionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<RecommendationResolutionQuery | undefined, RecommendationResolutionQueryVariables>;
export function useRecommendationResolutionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>(RecommendationResolutionDocument, options);
        }
export type RecommendationResolutionQueryHookResult = ReturnType<typeof useRecommendationResolutionQuery>;
export type RecommendationResolutionLazyQueryHookResult = ReturnType<typeof useRecommendationResolutionLazyQuery>;
export type RecommendationResolutionSuspenseQueryHookResult = ReturnType<typeof useRecommendationResolutionSuspenseQuery>;
export type RecommendationResolutionQueryResult = ApolloReactCommon.QueryResult<RecommendationResolutionQuery, RecommendationResolutionQueryVariables>;
export function refetchRecommendationResolutionQuery(variables: RecommendationResolutionQueryVariables) {
      return { query: RecommendationResolutionDocument, variables: variables }
    }
export const ActiveResolutionsForMachineDocument = gql`
    query activeResolutionsForMachine($machineId: ID!) {
  activeResolutionsForMachine(machineId: $machineId) {
    ...RecommendationResolutionFields
  }
}
    ${RecommendationResolutionFieldsFragmentDoc}`;

/**
 * __useActiveResolutionsForMachineQuery__
 *
 * To run a query within a React component, call `useActiveResolutionsForMachineQuery` and pass it any options that fit your needs.
 * When your component renders, `useActiveResolutionsForMachineQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useActiveResolutionsForMachineQuery({
 *   variables: {
 *      machineId: // value for 'machineId'
 *   },
 * });
 */
export function useActiveResolutionsForMachineQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables> & ({ variables: ActiveResolutionsForMachineQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>(ActiveResolutionsForMachineDocument, options);
      }
export function useActiveResolutionsForMachineLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>(ActiveResolutionsForMachineDocument, options);
        }
// @ts-ignore
export function useActiveResolutionsForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>;
export function useActiveResolutionsForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ActiveResolutionsForMachineQuery | undefined, ActiveResolutionsForMachineQueryVariables>;
export function useActiveResolutionsForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>(ActiveResolutionsForMachineDocument, options);
        }
export type ActiveResolutionsForMachineQueryHookResult = ReturnType<typeof useActiveResolutionsForMachineQuery>;
export type ActiveResolutionsForMachineLazyQueryHookResult = ReturnType<typeof useActiveResolutionsForMachineLazyQuery>;
export type ActiveResolutionsForMachineSuspenseQueryHookResult = ReturnType<typeof useActiveResolutionsForMachineSuspenseQuery>;
export type ActiveResolutionsForMachineQueryResult = ApolloReactCommon.QueryResult<ActiveResolutionsForMachineQuery, ActiveResolutionsForMachineQueryVariables>;
export function refetchActiveResolutionsForMachineQuery(variables: ActiveResolutionsForMachineQueryVariables) {
      return { query: ActiveResolutionsForMachineDocument, variables: variables }
    }
export const ResolutionHistoryForMachineDocument = gql`
    query resolutionHistoryForMachine($machineId: ID!, $limit: Int) {
  resolutionHistoryForMachine(machineId: $machineId, limit: $limit) {
    ...RecommendationResolutionFields
  }
}
    ${RecommendationResolutionFieldsFragmentDoc}`;

/**
 * __useResolutionHistoryForMachineQuery__
 *
 * To run a query within a React component, call `useResolutionHistoryForMachineQuery` and pass it any options that fit your needs.
 * When your component renders, `useResolutionHistoryForMachineQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useResolutionHistoryForMachineQuery({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useResolutionHistoryForMachineQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables> & ({ variables: ResolutionHistoryForMachineQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>(ResolutionHistoryForMachineDocument, options);
      }
export function useResolutionHistoryForMachineLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>(ResolutionHistoryForMachineDocument, options);
        }
// @ts-ignore
export function useResolutionHistoryForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>;
export function useResolutionHistoryForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ResolutionHistoryForMachineQuery | undefined, ResolutionHistoryForMachineQueryVariables>;
export function useResolutionHistoryForMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>(ResolutionHistoryForMachineDocument, options);
        }
export type ResolutionHistoryForMachineQueryHookResult = ReturnType<typeof useResolutionHistoryForMachineQuery>;
export type ResolutionHistoryForMachineLazyQueryHookResult = ReturnType<typeof useResolutionHistoryForMachineLazyQuery>;
export type ResolutionHistoryForMachineSuspenseQueryHookResult = ReturnType<typeof useResolutionHistoryForMachineSuspenseQuery>;
export type ResolutionHistoryForMachineQueryResult = ApolloReactCommon.QueryResult<ResolutionHistoryForMachineQuery, ResolutionHistoryForMachineQueryVariables>;
export function refetchResolutionHistoryForMachineQuery(variables: ResolutionHistoryForMachineQueryVariables) {
      return { query: ResolutionHistoryForMachineDocument, variables: variables }
    }
export const CreateMaintenanceTaskDocument = gql`
    mutation createMaintenanceTask($input: CreateMaintenanceTaskInput!) {
  createMaintenanceTask(input: $input) {
    success
    message
    task {
      id
      machineId
      taskType
      name
      description
      isEnabled
      isRecurring
      cronSchedule
      nextRunAt
      lastRunAt
      runAt
      executionStatus
      parameters
      createdByUserId
      createdAt
      updatedAt
    }
    error
  }
}
    `;

/**
 * __useCreateMaintenanceTaskMutation__
 *
 * To run a mutation, you first call `useCreateMaintenanceTaskMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateMaintenanceTaskMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createMaintenanceTaskMutation, { data, loading, error }] = useCreateMaintenanceTaskMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateMaintenanceTaskMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateMaintenanceTaskMutation, CreateMaintenanceTaskMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateMaintenanceTaskMutation, CreateMaintenanceTaskMutationVariables>(CreateMaintenanceTaskDocument, options);
      }
export type CreateMaintenanceTaskMutationHookResult = ReturnType<typeof useCreateMaintenanceTaskMutation>;
export type CreateMaintenanceTaskMutationResult = ApolloReactCommon.MutationResult<CreateMaintenanceTaskMutation>;
export const UpdateMaintenanceTaskDocument = gql`
    mutation updateMaintenanceTask($input: UpdateMaintenanceTaskInput!) {
  updateMaintenanceTask(input: $input) {
    success
    message
    task {
      id
      machineId
      taskType
      name
      description
      isEnabled
      isRecurring
      cronSchedule
      nextRunAt
      lastRunAt
      runAt
      executionStatus
      parameters
      createdByUserId
      createdAt
      updatedAt
    }
    error
  }
}
    `;

/**
 * __useUpdateMaintenanceTaskMutation__
 *
 * To run a mutation, you first call `useUpdateMaintenanceTaskMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateMaintenanceTaskMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateMaintenanceTaskMutation, { data, loading, error }] = useUpdateMaintenanceTaskMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateMaintenanceTaskMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdateMaintenanceTaskMutation, UpdateMaintenanceTaskMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdateMaintenanceTaskMutation, UpdateMaintenanceTaskMutationVariables>(UpdateMaintenanceTaskDocument, options);
      }
export type UpdateMaintenanceTaskMutationHookResult = ReturnType<typeof useUpdateMaintenanceTaskMutation>;
export type UpdateMaintenanceTaskMutationResult = ApolloReactCommon.MutationResult<UpdateMaintenanceTaskMutation>;
export const DeleteMaintenanceTaskDocument = gql`
    mutation deleteMaintenanceTask($id: ID!) {
  deleteMaintenanceTask(id: $id) {
    success
    message
    error
  }
}
    `;

/**
 * __useDeleteMaintenanceTaskMutation__
 *
 * To run a mutation, you first call `useDeleteMaintenanceTaskMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteMaintenanceTaskMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteMaintenanceTaskMutation, { data, loading, error }] = useDeleteMaintenanceTaskMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteMaintenanceTaskMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteMaintenanceTaskMutation, DeleteMaintenanceTaskMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteMaintenanceTaskMutation, DeleteMaintenanceTaskMutationVariables>(DeleteMaintenanceTaskDocument, options);
      }
export type DeleteMaintenanceTaskMutationHookResult = ReturnType<typeof useDeleteMaintenanceTaskMutation>;
export type DeleteMaintenanceTaskMutationResult = ApolloReactCommon.MutationResult<DeleteMaintenanceTaskMutation>;
export const ExecuteMaintenanceTaskDocument = gql`
    mutation executeMaintenanceTask($taskId: ID!) {
  executeMaintenanceTask(taskId: $taskId) {
    success
    message
    execution {
      id
      taskId
      machineId
      taskType
      status
      triggeredBy
      executedByUserId
      executedAt
      duration
      result
      error
      parameters
    }
    error
  }
}
    `;

/**
 * __useExecuteMaintenanceTaskMutation__
 *
 * To run a mutation, you first call `useExecuteMaintenanceTaskMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExecuteMaintenanceTaskMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [executeMaintenanceTaskMutation, { data, loading, error }] = useExecuteMaintenanceTaskMutation({
 *   variables: {
 *      taskId: // value for 'taskId'
 *   },
 * });
 */
export function useExecuteMaintenanceTaskMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ExecuteMaintenanceTaskMutation, ExecuteMaintenanceTaskMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ExecuteMaintenanceTaskMutation, ExecuteMaintenanceTaskMutationVariables>(ExecuteMaintenanceTaskDocument, options);
      }
export type ExecuteMaintenanceTaskMutationHookResult = ReturnType<typeof useExecuteMaintenanceTaskMutation>;
export type ExecuteMaintenanceTaskMutationResult = ApolloReactCommon.MutationResult<ExecuteMaintenanceTaskMutation>;
export const ExecuteImmediateMaintenanceDocument = gql`
    mutation executeImmediateMaintenance($input: ExecuteMaintenanceInput!) {
  executeImmediateMaintenance(input: $input) {
    success
    message
    execution {
      id
      taskId
      machineId
      taskType
      status
      triggeredBy
      executedByUserId
      executedAt
      duration
      result
      error
      parameters
    }
    error
  }
}
    `;

/**
 * __useExecuteImmediateMaintenanceMutation__
 *
 * To run a mutation, you first call `useExecuteImmediateMaintenanceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExecuteImmediateMaintenanceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [executeImmediateMaintenanceMutation, { data, loading, error }] = useExecuteImmediateMaintenanceMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useExecuteImmediateMaintenanceMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ExecuteImmediateMaintenanceMutation, ExecuteImmediateMaintenanceMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ExecuteImmediateMaintenanceMutation, ExecuteImmediateMaintenanceMutationVariables>(ExecuteImmediateMaintenanceDocument, options);
      }
export type ExecuteImmediateMaintenanceMutationHookResult = ReturnType<typeof useExecuteImmediateMaintenanceMutation>;
export type ExecuteImmediateMaintenanceMutationResult = ApolloReactCommon.MutationResult<ExecuteImmediateMaintenanceMutation>;
export const ToggleMaintenanceTaskDocument = gql`
    mutation toggleMaintenanceTask($id: ID!, $enabled: Boolean!) {
  toggleMaintenanceTask(id: $id, enabled: $enabled) {
    success
    message
    task {
      id
      machineId
      taskType
      name
      description
      isEnabled
      isRecurring
      cronSchedule
      nextRunAt
      lastRunAt
      runAt
      executionStatus
      parameters
      createdByUserId
      createdAt
      updatedAt
    }
    error
  }
}
    `;

/**
 * __useToggleMaintenanceTaskMutation__
 *
 * To run a mutation, you first call `useToggleMaintenanceTaskMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useToggleMaintenanceTaskMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [toggleMaintenanceTaskMutation, { data, loading, error }] = useToggleMaintenanceTaskMutation({
 *   variables: {
 *      id: // value for 'id'
 *      enabled: // value for 'enabled'
 *   },
 * });
 */
export function useToggleMaintenanceTaskMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ToggleMaintenanceTaskMutation, ToggleMaintenanceTaskMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ToggleMaintenanceTaskMutation, ToggleMaintenanceTaskMutationVariables>(ToggleMaintenanceTaskDocument, options);
      }
export type ToggleMaintenanceTaskMutationHookResult = ReturnType<typeof useToggleMaintenanceTaskMutation>;
export type ToggleMaintenanceTaskMutationResult = ApolloReactCommon.MutationResult<ToggleMaintenanceTaskMutation>;
export const RestartMachineDocument = gql`
    mutation restartMachine($id: String!) {
  restartMachine(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useRestartMachineMutation__
 *
 * To run a mutation, you first call `useRestartMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRestartMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [restartMachineMutation, { data, loading, error }] = useRestartMachineMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useRestartMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RestartMachineMutation, RestartMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RestartMachineMutation, RestartMachineMutationVariables>(RestartMachineDocument, options);
      }
export type RestartMachineMutationHookResult = ReturnType<typeof useRestartMachineMutation>;
export type RestartMachineMutationResult = ApolloReactCommon.MutationResult<RestartMachineMutation>;
export const ForcePowerOffDocument = gql`
    mutation forcePowerOff($id: String!) {
  forcePowerOff(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useForcePowerOffMutation__
 *
 * To run a mutation, you first call `useForcePowerOffMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForcePowerOffMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forcePowerOffMutation, { data, loading, error }] = useForcePowerOffMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useForcePowerOffMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ForcePowerOffMutation, ForcePowerOffMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ForcePowerOffMutation, ForcePowerOffMutationVariables>(ForcePowerOffDocument, options);
      }
export type ForcePowerOffMutationHookResult = ReturnType<typeof useForcePowerOffMutation>;
export type ForcePowerOffMutationResult = ApolloReactCommon.MutationResult<ForcePowerOffMutation>;
export const ResetMachineDocument = gql`
    mutation resetMachine($id: String!) {
  resetMachine(id: $id) {
    success
    message
  }
}
    `;

/**
 * __useResetMachineMutation__
 *
 * To run a mutation, you first call `useResetMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResetMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resetMachineMutation, { data, loading, error }] = useResetMachineMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useResetMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ResetMachineMutation, ResetMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ResetMachineMutation, ResetMachineMutationVariables>(ResetMachineDocument, options);
      }
export type ResetMachineMutationHookResult = ReturnType<typeof useResetMachineMutation>;
export type ResetMachineMutationResult = ApolloReactCommon.MutationResult<ResetMachineMutation>;
export const PowerOnMachineDocument = gql`
    mutation powerOnMachine($id: String!) {
  powerOn(id: $id) {
    success
    message
  }
}
    `;

/**
 * __usePowerOnMachineMutation__
 *
 * To run a mutation, you first call `usePowerOnMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePowerOnMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [powerOnMachineMutation, { data, loading, error }] = usePowerOnMachineMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePowerOnMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<PowerOnMachineMutation, PowerOnMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<PowerOnMachineMutation, PowerOnMachineMutationVariables>(PowerOnMachineDocument, options);
      }
export type PowerOnMachineMutationHookResult = ReturnType<typeof usePowerOnMachineMutation>;
export type PowerOnMachineMutationResult = ApolloReactCommon.MutationResult<PowerOnMachineMutation>;
export const PowerOffMachineDocument = gql`
    mutation powerOffMachine($id: String!) {
  powerOff(id: $id) {
    success
    message
  }
}
    `;

/**
 * __usePowerOffMachineMutation__
 *
 * To run a mutation, you first call `usePowerOffMachineMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePowerOffMachineMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [powerOffMachineMutation, { data, loading, error }] = usePowerOffMachineMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePowerOffMachineMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<PowerOffMachineMutation, PowerOffMachineMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<PowerOffMachineMutation, PowerOffMachineMutationVariables>(PowerOffMachineDocument, options);
      }
export type PowerOffMachineMutationHookResult = ReturnType<typeof usePowerOffMachineMutation>;
export type PowerOffMachineMutationResult = ApolloReactCommon.MutationResult<PowerOffMachineMutation>;
export const ManagePackageDocument = gql`
    mutation managePackage($input: PackageManagementInput!) {
  managePackage(input: $input) {
    success
    message
    stdout
    stderr
    error
    packages {
      name
      version
      description
      installed
      publisher
      source
    }
  }
}
    `;

/**
 * __useManagePackageMutation__
 *
 * To run a mutation, you first call `useManagePackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useManagePackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [managePackageMutation, { data, loading, error }] = useManagePackageMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useManagePackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ManagePackageMutation, ManagePackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ManagePackageMutation, ManagePackageMutationVariables>(ManagePackageDocument, options);
      }
export type ManagePackageMutationHookResult = ReturnType<typeof useManagePackageMutation>;
export type ManagePackageMutationResult = ApolloReactCommon.MutationResult<ManagePackageMutation>;
export const InstallPackageDocument = gql`
    mutation installPackage($machineId: ID!, $packageName: String!) {
  installPackage(machineId: $machineId, packageName: $packageName) {
    success
    output
    stdout
    stderr
    error
  }
}
    `;

/**
 * __useInstallPackageMutation__
 *
 * To run a mutation, you first call `useInstallPackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useInstallPackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [installPackageMutation, { data, loading, error }] = useInstallPackageMutation({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      packageName: // value for 'packageName'
 *   },
 * });
 */
export function useInstallPackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<InstallPackageMutation, InstallPackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<InstallPackageMutation, InstallPackageMutationVariables>(InstallPackageDocument, options);
      }
export type InstallPackageMutationHookResult = ReturnType<typeof useInstallPackageMutation>;
export type InstallPackageMutationResult = ApolloReactCommon.MutationResult<InstallPackageMutation>;
export const RemovePackageDocument = gql`
    mutation removePackage($machineId: ID!, $packageName: String!) {
  removePackage(machineId: $machineId, packageName: $packageName) {
    success
    output
    stdout
    stderr
    error
  }
}
    `;

/**
 * __useRemovePackageMutation__
 *
 * To run a mutation, you first call `useRemovePackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemovePackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removePackageMutation, { data, loading, error }] = useRemovePackageMutation({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      packageName: // value for 'packageName'
 *   },
 * });
 */
export function useRemovePackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RemovePackageMutation, RemovePackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RemovePackageMutation, RemovePackageMutationVariables>(RemovePackageDocument, options);
      }
export type RemovePackageMutationHookResult = ReturnType<typeof useRemovePackageMutation>;
export type RemovePackageMutationResult = ApolloReactCommon.MutationResult<RemovePackageMutation>;
export const UpdatePackageDocument = gql`
    mutation updatePackage($machineId: ID!, $packageName: String!) {
  updatePackage(machineId: $machineId, packageName: $packageName) {
    success
    output
    stdout
    stderr
    error
  }
}
    `;

/**
 * __useUpdatePackageMutation__
 *
 * To run a mutation, you first call `useUpdatePackageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdatePackageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updatePackageMutation, { data, loading, error }] = useUpdatePackageMutation({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      packageName: // value for 'packageName'
 *   },
 * });
 */
export function useUpdatePackageMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<UpdatePackageMutation, UpdatePackageMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<UpdatePackageMutation, UpdatePackageMutationVariables>(UpdatePackageDocument, options);
      }
export type UpdatePackageMutationHookResult = ReturnType<typeof useUpdatePackageMutation>;
export type UpdatePackageMutationResult = ApolloReactCommon.MutationResult<UpdatePackageMutation>;
export const KillProcessDocument = gql`
    mutation killProcess($machineId: String!, $pid: Int!, $force: Boolean = false) {
  killProcess(machineId: $machineId, pid: $pid, force: $force) {
    success
    message
    pid
    processName
    error
  }
}
    `;

/**
 * __useKillProcessMutation__
 *
 * To run a mutation, you first call `useKillProcessMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useKillProcessMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [killProcessMutation, { data, loading, error }] = useKillProcessMutation({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      pid: // value for 'pid'
 *      force: // value for 'force'
 *   },
 * });
 */
export function useKillProcessMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<KillProcessMutation, KillProcessMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<KillProcessMutation, KillProcessMutationVariables>(KillProcessDocument, options);
      }
export type KillProcessMutationHookResult = ReturnType<typeof useKillProcessMutation>;
export type KillProcessMutationResult = ApolloReactCommon.MutationResult<KillProcessMutation>;
export const KillProcessesDocument = gql`
    mutation killProcesses($machineId: String!, $pids: [Int!]!, $force: Boolean = false) {
  killProcesses(machineId: $machineId, pids: $pids, force: $force) {
    success
    message
    pid
    processName
    error
  }
}
    `;

/**
 * __useKillProcessesMutation__
 *
 * To run a mutation, you first call `useKillProcessesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useKillProcessesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [killProcessesMutation, { data, loading, error }] = useKillProcessesMutation({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      pids: // value for 'pids'
 *      force: // value for 'force'
 *   },
 * });
 */
export function useKillProcessesMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<KillProcessesMutation, KillProcessesMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<KillProcessesMutation, KillProcessesMutationVariables>(KillProcessesDocument, options);
      }
export type KillProcessesMutationHookResult = ReturnType<typeof useKillProcessesMutation>;
export type KillProcessesMutationResult = ApolloReactCommon.MutationResult<KillProcessesMutation>;
export const ExecuteImmediateMaintenanceFromRecommendationsDocument = gql`
    mutation executeImmediateMaintenanceFromRecommendations($input: ExecuteMaintenanceInput!) {
  executeImmediateMaintenance(input: $input) {
    success
    error
    message
    execution {
      id
      machineId
      taskType
      status
      executedAt
      duration
      result
    }
  }
}
    `;

/**
 * __useExecuteImmediateMaintenanceFromRecommendationsMutation__
 *
 * To run a mutation, you first call `useExecuteImmediateMaintenanceFromRecommendationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExecuteImmediateMaintenanceFromRecommendationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [executeImmediateMaintenanceFromRecommendationsMutation, { data, loading, error }] = useExecuteImmediateMaintenanceFromRecommendationsMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useExecuteImmediateMaintenanceFromRecommendationsMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<ExecuteImmediateMaintenanceFromRecommendationsMutation, ExecuteImmediateMaintenanceFromRecommendationsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<ExecuteImmediateMaintenanceFromRecommendationsMutation, ExecuteImmediateMaintenanceFromRecommendationsMutationVariables>(ExecuteImmediateMaintenanceFromRecommendationsDocument, options);
      }
export type ExecuteImmediateMaintenanceFromRecommendationsMutationHookResult = ReturnType<typeof useExecuteImmediateMaintenanceFromRecommendationsMutation>;
export type ExecuteImmediateMaintenanceFromRecommendationsMutationResult = ApolloReactCommon.MutationResult<ExecuteImmediateMaintenanceFromRecommendationsMutation>;
export const CreateMaintenanceTaskFromRecommendationsDocument = gql`
    mutation createMaintenanceTaskFromRecommendations($input: CreateMaintenanceTaskInput!) {
  createMaintenanceTask(input: $input) {
    success
    error
    message
    task {
      id
      name
      description
      taskType
      machineId
      isEnabled
      isRecurring
      runAt
      cronSchedule
      createdAt
    }
  }
}
    `;

/**
 * __useCreateMaintenanceTaskFromRecommendationsMutation__
 *
 * To run a mutation, you first call `useCreateMaintenanceTaskFromRecommendationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateMaintenanceTaskFromRecommendationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createMaintenanceTaskFromRecommendationsMutation, { data, loading, error }] = useCreateMaintenanceTaskFromRecommendationsMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateMaintenanceTaskFromRecommendationsMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateMaintenanceTaskFromRecommendationsMutation, CreateMaintenanceTaskFromRecommendationsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateMaintenanceTaskFromRecommendationsMutation, CreateMaintenanceTaskFromRecommendationsMutationVariables>(CreateMaintenanceTaskFromRecommendationsDocument, options);
      }
export type CreateMaintenanceTaskFromRecommendationsMutationHookResult = ReturnType<typeof useCreateMaintenanceTaskFromRecommendationsMutation>;
export type CreateMaintenanceTaskFromRecommendationsMutationResult = ApolloReactCommon.MutationResult<CreateMaintenanceTaskFromRecommendationsMutation>;
export const DismissRecommendationDocument = gql`
    mutation dismissRecommendation($id: ID!) {
  dismissRecommendation(id: $id) {
    success
    dismissedCount
    error
  }
}
    `;

/**
 * __useDismissRecommendationMutation__
 *
 * To run a mutation, you first call `useDismissRecommendationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDismissRecommendationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [dismissRecommendationMutation, { data, loading, error }] = useDismissRecommendationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDismissRecommendationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DismissRecommendationMutation, DismissRecommendationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DismissRecommendationMutation, DismissRecommendationMutationVariables>(DismissRecommendationDocument, options);
      }
export type DismissRecommendationMutationHookResult = ReturnType<typeof useDismissRecommendationMutation>;
export type DismissRecommendationMutationResult = ApolloReactCommon.MutationResult<DismissRecommendationMutation>;
export const DismissAllRecommendationsDocument = gql`
    mutation dismissAllRecommendations {
  dismissAllRecommendations {
    success
    dismissedCount
    error
  }
}
    `;

/**
 * __useDismissAllRecommendationsMutation__
 *
 * To run a mutation, you first call `useDismissAllRecommendationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDismissAllRecommendationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [dismissAllRecommendationsMutation, { data, loading, error }] = useDismissAllRecommendationsMutation({
 *   variables: {
 *   },
 * });
 */
export function useDismissAllRecommendationsMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DismissAllRecommendationsMutation, DismissAllRecommendationsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DismissAllRecommendationsMutation, DismissAllRecommendationsMutationVariables>(DismissAllRecommendationsDocument, options);
      }
export type DismissAllRecommendationsMutationHookResult = ReturnType<typeof useDismissAllRecommendationsMutation>;
export type DismissAllRecommendationsMutationResult = ApolloReactCommon.MutationResult<DismissAllRecommendationsMutation>;
export const SnoozeRecommendationDocument = gql`
    mutation snoozeRecommendation($id: ID!, $duration: String!) {
  snoozeRecommendation(id: $id, duration: $duration) {
    success
    snoozedCount
    snoozedUntil
    error
  }
}
    `;

/**
 * __useSnoozeRecommendationMutation__
 *
 * To run a mutation, you first call `useSnoozeRecommendationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSnoozeRecommendationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [snoozeRecommendationMutation, { data, loading, error }] = useSnoozeRecommendationMutation({
 *   variables: {
 *      id: // value for 'id'
 *      duration: // value for 'duration'
 *   },
 * });
 */
export function useSnoozeRecommendationMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SnoozeRecommendationMutation, SnoozeRecommendationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SnoozeRecommendationMutation, SnoozeRecommendationMutationVariables>(SnoozeRecommendationDocument, options);
      }
export type SnoozeRecommendationMutationHookResult = ReturnType<typeof useSnoozeRecommendationMutation>;
export type SnoozeRecommendationMutationResult = ApolloReactCommon.MutationResult<SnoozeRecommendationMutation>;
export const SnoozeAllRecommendationsDocument = gql`
    mutation snoozeAllRecommendations($duration: String!) {
  snoozeAllRecommendations(duration: $duration) {
    success
    snoozedCount
    snoozedUntil
    error
  }
}
    `;

/**
 * __useSnoozeAllRecommendationsMutation__
 *
 * To run a mutation, you first call `useSnoozeAllRecommendationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSnoozeAllRecommendationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [snoozeAllRecommendationsMutation, { data, loading, error }] = useSnoozeAllRecommendationsMutation({
 *   variables: {
 *      duration: // value for 'duration'
 *   },
 * });
 */
export function useSnoozeAllRecommendationsMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<SnoozeAllRecommendationsMutation, SnoozeAllRecommendationsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<SnoozeAllRecommendationsMutation, SnoozeAllRecommendationsMutationVariables>(SnoozeAllRecommendationsDocument, options);
      }
export type SnoozeAllRecommendationsMutationHookResult = ReturnType<typeof useSnoozeAllRecommendationsMutation>;
export type SnoozeAllRecommendationsMutationResult = ApolloReactCommon.MutationResult<SnoozeAllRecommendationsMutation>;
export const CreateSnapshotDocument = gql`
    mutation createSnapshot($input: CreateSnapshotInput!) {
  createSnapshot(input: $input) {
    success
    message
    snapshot {
      id
      name
      description
      vmId
      vmName
      createdAt
      isCurrent
      parentId
      hasMetadata
      state
    }
  }
}
    `;

/**
 * __useCreateSnapshotMutation__
 *
 * To run a mutation, you first call `useCreateSnapshotMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateSnapshotMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createSnapshotMutation, { data, loading, error }] = useCreateSnapshotMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateSnapshotMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<CreateSnapshotMutation, CreateSnapshotMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<CreateSnapshotMutation, CreateSnapshotMutationVariables>(CreateSnapshotDocument, options);
      }
export type CreateSnapshotMutationHookResult = ReturnType<typeof useCreateSnapshotMutation>;
export type CreateSnapshotMutationResult = ApolloReactCommon.MutationResult<CreateSnapshotMutation>;
export const RestoreSnapshotDocument = gql`
    mutation restoreSnapshot($input: RestoreSnapshotInput!) {
  restoreSnapshot(input: $input) {
    success
    message
  }
}
    `;

/**
 * __useRestoreSnapshotMutation__
 *
 * To run a mutation, you first call `useRestoreSnapshotMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRestoreSnapshotMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [restoreSnapshotMutation, { data, loading, error }] = useRestoreSnapshotMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useRestoreSnapshotMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<RestoreSnapshotMutation, RestoreSnapshotMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<RestoreSnapshotMutation, RestoreSnapshotMutationVariables>(RestoreSnapshotDocument, options);
      }
export type RestoreSnapshotMutationHookResult = ReturnType<typeof useRestoreSnapshotMutation>;
export type RestoreSnapshotMutationResult = ApolloReactCommon.MutationResult<RestoreSnapshotMutation>;
export const DeleteSnapshotDocument = gql`
    mutation deleteSnapshot($input: DeleteSnapshotInput!) {
  deleteSnapshot(input: $input) {
    success
    message
  }
}
    `;

/**
 * __useDeleteSnapshotMutation__
 *
 * To run a mutation, you first call `useDeleteSnapshotMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSnapshotMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteSnapshotMutation, { data, loading, error }] = useDeleteSnapshotMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useDeleteSnapshotMutation(baseOptions?: ApolloReactHooks.MutationHookOptions<DeleteSnapshotMutation, DeleteSnapshotMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useMutation<DeleteSnapshotMutation, DeleteSnapshotMutationVariables>(DeleteSnapshotDocument, options);
      }
export type DeleteSnapshotMutationHookResult = ReturnType<typeof useDeleteSnapshotMutation>;
export type DeleteSnapshotMutationResult = ApolloReactCommon.MutationResult<DeleteSnapshotMutation>;
export const CurrentUserDocument = gql`
    query currentUser {
  currentUser {
    id
    firstName
    lastName
    role
    email
    avatar
    createdAt
    namespace
  }
}
    `;

/**
 * __useCurrentUserQuery__
 *
 * To run a query within a React component, call `useCurrentUserQuery` and pass it any options that fit your needs.
 * When your component renders, `useCurrentUserQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCurrentUserQuery({
 *   variables: {
 *   },
 * });
 */
export function useCurrentUserQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<CurrentUserQuery, CurrentUserQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<CurrentUserQuery, CurrentUserQueryVariables>(CurrentUserDocument, options);
      }
export function useCurrentUserLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<CurrentUserQuery, CurrentUserQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<CurrentUserQuery, CurrentUserQueryVariables>(CurrentUserDocument, options);
        }
// @ts-ignore
export function useCurrentUserSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<CurrentUserQuery, CurrentUserQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CurrentUserQuery, CurrentUserQueryVariables>;
export function useCurrentUserSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CurrentUserQuery, CurrentUserQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CurrentUserQuery | undefined, CurrentUserQueryVariables>;
export function useCurrentUserSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CurrentUserQuery, CurrentUserQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<CurrentUserQuery, CurrentUserQueryVariables>(CurrentUserDocument, options);
        }
export type CurrentUserQueryHookResult = ReturnType<typeof useCurrentUserQuery>;
export type CurrentUserLazyQueryHookResult = ReturnType<typeof useCurrentUserLazyQuery>;
export type CurrentUserSuspenseQueryHookResult = ReturnType<typeof useCurrentUserSuspenseQuery>;
export type CurrentUserQueryResult = ApolloReactCommon.QueryResult<CurrentUserQuery, CurrentUserQueryVariables>;
export function refetchCurrentUserQuery(variables?: CurrentUserQueryVariables) {
      return { query: CurrentUserDocument, variables: variables }
    }
export const UserDocument = gql`
    query user($id: String!) {
  user(id: $id) {
    id
    firstName
    lastName
    role
    email
    avatar
    createdAt
  }
}
    `;

/**
 * __useUserQuery__
 *
 * To run a query within a React component, call `useUserQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUserQuery(baseOptions: ApolloReactHooks.QueryHookOptions<UserQuery, UserQueryVariables> & ({ variables: UserQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<UserQuery, UserQueryVariables>(UserDocument, options);
      }
export function useUserLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<UserQuery, UserQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<UserQuery, UserQueryVariables>(UserDocument, options);
        }
// @ts-ignore
export function useUserSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<UserQuery, UserQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UserQuery, UserQueryVariables>;
export function useUserSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UserQuery, UserQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UserQuery | undefined, UserQueryVariables>;
export function useUserSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UserQuery, UserQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<UserQuery, UserQueryVariables>(UserDocument, options);
        }
export type UserQueryHookResult = ReturnType<typeof useUserQuery>;
export type UserLazyQueryHookResult = ReturnType<typeof useUserLazyQuery>;
export type UserSuspenseQueryHookResult = ReturnType<typeof useUserSuspenseQuery>;
export type UserQueryResult = ApolloReactCommon.QueryResult<UserQuery, UserQueryVariables>;
export function refetchUserQuery(variables: UserQueryVariables) {
      return { query: UserDocument, variables: variables }
    }
export const UsersDocument = gql`
    query users($pagination: PaginationInputType, $orderBy: UserOrderByInputType) {
  users(pagination: $pagination, orderBy: $orderBy) {
    id
    firstName
    lastName
    role
    roleId
    email
    avatar
    createdAt
  }
}
    `;

/**
 * __useUsersQuery__
 *
 * To run a query within a React component, call `useUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUsersQuery({
 *   variables: {
 *      pagination: // value for 'pagination'
 *      orderBy: // value for 'orderBy'
 *   },
 * });
 */
export function useUsersQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<UsersQuery, UsersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<UsersQuery, UsersQueryVariables>(UsersDocument, options);
      }
export function useUsersLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<UsersQuery, UsersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<UsersQuery, UsersQueryVariables>(UsersDocument, options);
        }
// @ts-ignore
export function useUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<UsersQuery, UsersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UsersQuery, UsersQueryVariables>;
export function useUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UsersQuery, UsersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UsersQuery | undefined, UsersQueryVariables>;
export function useUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UsersQuery, UsersQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<UsersQuery, UsersQueryVariables>(UsersDocument, options);
        }
export type UsersQueryHookResult = ReturnType<typeof useUsersQuery>;
export type UsersLazyQueryHookResult = ReturnType<typeof useUsersLazyQuery>;
export type UsersSuspenseQueryHookResult = ReturnType<typeof useUsersSuspenseQuery>;
export type UsersQueryResult = ApolloReactCommon.QueryResult<UsersQuery, UsersQueryVariables>;
export function refetchUsersQuery(variables?: UsersQueryVariables) {
      return { query: UsersDocument, variables: variables }
    }
export const MachineTemplateDocument = gql`
    query machineTemplate($id: String!) {
  machineTemplate(id: $id) {
    id
    name
    description
    cores
    ram
    storage
    createdAt
    categoryId
    totalMachines
    osType
    goldenImageId
    goldenImage {
      id
      name
      status
      version
      sizeBytes
      sealedAt
    }
    wallpaperUrl
    powerPlan
    encryptDisk
    thinProvisioned
    copyOnWrite
    gpuEnabled
    gpuMode
    gpuVendor
    gpuVramMinMb
    gpuVramMaxMb
    gpuScheduling
    gpuEncoder
    displayMaxRes
    displayFps
    displayMonitors
    displayCodec
    status
    estimatedBootSec
    applications {
      applicationId
      name
      parameters
    }
    scripts {
      scriptId
      name
      order
      inputValues
    }
  }
}
    `;

/**
 * __useMachineTemplateQuery__
 *
 * To run a query within a React component, call `useMachineTemplateQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachineTemplateQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachineTemplateQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMachineTemplateQuery(baseOptions: ApolloReactHooks.QueryHookOptions<MachineTemplateQuery, MachineTemplateQueryVariables> & ({ variables: MachineTemplateQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachineTemplateQuery, MachineTemplateQueryVariables>(MachineTemplateDocument, options);
      }
export function useMachineTemplateLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachineTemplateQuery, MachineTemplateQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachineTemplateQuery, MachineTemplateQueryVariables>(MachineTemplateDocument, options);
        }
// @ts-ignore
export function useMachineTemplateSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateQuery, MachineTemplateQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateQuery, MachineTemplateQueryVariables>;
export function useMachineTemplateSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateQuery, MachineTemplateQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateQuery | undefined, MachineTemplateQueryVariables>;
export function useMachineTemplateSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateQuery, MachineTemplateQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachineTemplateQuery, MachineTemplateQueryVariables>(MachineTemplateDocument, options);
        }
export type MachineTemplateQueryHookResult = ReturnType<typeof useMachineTemplateQuery>;
export type MachineTemplateLazyQueryHookResult = ReturnType<typeof useMachineTemplateLazyQuery>;
export type MachineTemplateSuspenseQueryHookResult = ReturnType<typeof useMachineTemplateSuspenseQuery>;
export type MachineTemplateQueryResult = ApolloReactCommon.QueryResult<MachineTemplateQuery, MachineTemplateQueryVariables>;
export function refetchMachineTemplateQuery(variables: MachineTemplateQueryVariables) {
      return { query: MachineTemplateDocument, variables: variables }
    }
export const MachineTemplatesDocument = gql`
    query machineTemplates($orderBy: MachineTemplateOrderBy, $pagination: PaginationInputType) {
  machineTemplates(orderBy: $orderBy, pagination: $pagination) {
    id
    name
    description
    cores
    ram
    storage
    createdAt
    categoryId
    totalMachines
    osType
    goldenImageId
    goldenImage {
      id
      name
      status
      version
      sizeBytes
      sealedAt
    }
    wallpaperUrl
    powerPlan
    encryptDisk
    thinProvisioned
    copyOnWrite
    gpuEnabled
    gpuMode
    gpuVendor
    gpuVramMinMb
    gpuVramMaxMb
    gpuScheduling
    gpuEncoder
    displayMaxRes
    displayFps
    displayMonitors
    displayCodec
    status
    estimatedBootSec
    applications {
      applicationId
      name
      parameters
    }
    scripts {
      scriptId
      name
      order
      inputValues
    }
  }
}
    `;

/**
 * __useMachineTemplatesQuery__
 *
 * To run a query within a React component, call `useMachineTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachineTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachineTemplatesQuery({
 *   variables: {
 *      orderBy: // value for 'orderBy'
 *      pagination: // value for 'pagination'
 *   },
 * });
 */
export function useMachineTemplatesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<MachineTemplatesQuery, MachineTemplatesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachineTemplatesQuery, MachineTemplatesQueryVariables>(MachineTemplatesDocument, options);
      }
export function useMachineTemplatesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachineTemplatesQuery, MachineTemplatesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachineTemplatesQuery, MachineTemplatesQueryVariables>(MachineTemplatesDocument, options);
        }
// @ts-ignore
export function useMachineTemplatesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplatesQuery, MachineTemplatesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplatesQuery, MachineTemplatesQueryVariables>;
export function useMachineTemplatesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplatesQuery, MachineTemplatesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplatesQuery | undefined, MachineTemplatesQueryVariables>;
export function useMachineTemplatesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplatesQuery, MachineTemplatesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachineTemplatesQuery, MachineTemplatesQueryVariables>(MachineTemplatesDocument, options);
        }
export type MachineTemplatesQueryHookResult = ReturnType<typeof useMachineTemplatesQuery>;
export type MachineTemplatesLazyQueryHookResult = ReturnType<typeof useMachineTemplatesLazyQuery>;
export type MachineTemplatesSuspenseQueryHookResult = ReturnType<typeof useMachineTemplatesSuspenseQuery>;
export type MachineTemplatesQueryResult = ApolloReactCommon.QueryResult<MachineTemplatesQuery, MachineTemplatesQueryVariables>;
export function refetchMachineTemplatesQuery(variables?: MachineTemplatesQueryVariables) {
      return { query: MachineTemplatesDocument, variables: variables }
    }
export const EstimateBlueprintDensityDocument = gql`
    query estimateBlueprintDensity($input: BlueprintDensityInput!) {
  estimateBlueprintDensity(input: $input) {
    nodeId
    nodeName
    nodeStatus
    totalCores
    totalRamGb
    allocatedCores
    allocatedRamGb
    totalVramMb
    allocatedVramMb
    gpuCount
    gpuSummary
    maxVmsFit
    cpuUsagePct
    ramUsagePct
    vramUsagePct
    bottleneck
    estimatedBootSec
  }
}
    `;

/**
 * __useEstimateBlueprintDensityQuery__
 *
 * To run a query within a React component, call `useEstimateBlueprintDensityQuery` and pass it any options that fit your needs.
 * When your component renders, `useEstimateBlueprintDensityQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useEstimateBlueprintDensityQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useEstimateBlueprintDensityQuery(baseOptions: ApolloReactHooks.QueryHookOptions<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables> & ({ variables: EstimateBlueprintDensityQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>(EstimateBlueprintDensityDocument, options);
      }
export function useEstimateBlueprintDensityLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>(EstimateBlueprintDensityDocument, options);
        }
// @ts-ignore
export function useEstimateBlueprintDensitySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>;
export function useEstimateBlueprintDensitySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<EstimateBlueprintDensityQuery | undefined, EstimateBlueprintDensityQueryVariables>;
export function useEstimateBlueprintDensitySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>(EstimateBlueprintDensityDocument, options);
        }
export type EstimateBlueprintDensityQueryHookResult = ReturnType<typeof useEstimateBlueprintDensityQuery>;
export type EstimateBlueprintDensityLazyQueryHookResult = ReturnType<typeof useEstimateBlueprintDensityLazyQuery>;
export type EstimateBlueprintDensitySuspenseQueryHookResult = ReturnType<typeof useEstimateBlueprintDensitySuspenseQuery>;
export type EstimateBlueprintDensityQueryResult = ApolloReactCommon.QueryResult<EstimateBlueprintDensityQuery, EstimateBlueprintDensityQueryVariables>;
export function refetchEstimateBlueprintDensityQuery(variables: EstimateBlueprintDensityQueryVariables) {
      return { query: EstimateBlueprintDensityDocument, variables: variables }
    }
export const MachineDocument = gql`
    query machine($id: String!) {
  machine(id: $id) {
    id
    name
    configuration
    status
    setupComplete
    nodeId
    userId
    templateId
    poolId
    goldenImageBuildId
    createdAt
    localIP
    publicIP
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useMachineQuery__
 *
 * To run a query within a React component, call `useMachineQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachineQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachineQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMachineQuery(baseOptions: ApolloReactHooks.QueryHookOptions<MachineQuery, MachineQueryVariables> & ({ variables: MachineQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachineQuery, MachineQueryVariables>(MachineDocument, options);
      }
export function useMachineLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachineQuery, MachineQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachineQuery, MachineQueryVariables>(MachineDocument, options);
        }
// @ts-ignore
export function useMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachineQuery, MachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineQuery, MachineQueryVariables>;
export function useMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineQuery, MachineQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineQuery | undefined, MachineQueryVariables>;
export function useMachineSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineQuery, MachineQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachineQuery, MachineQueryVariables>(MachineDocument, options);
        }
export type MachineQueryHookResult = ReturnType<typeof useMachineQuery>;
export type MachineLazyQueryHookResult = ReturnType<typeof useMachineLazyQuery>;
export type MachineSuspenseQueryHookResult = ReturnType<typeof useMachineSuspenseQuery>;
export type MachineQueryResult = ApolloReactCommon.QueryResult<MachineQuery, MachineQueryVariables>;
export function refetchMachineQuery(variables: MachineQueryVariables) {
      return { query: MachineDocument, variables: variables }
    }
export const MachinesDocument = gql`
    query machines($orderBy: MachineOrderBy, $pagination: PaginationInputType) {
  machines(orderBy: $orderBy, pagination: $pagination) {
    id
    name
    configuration
    cpuCores
    ramGB
    os
    status
    setupComplete
    nodeId
    userId
    templateId
    poolId
    goldenImageBuildId
    createdAt
    localIP
    publicIP
    template {
      id
      name
      description
      cores
      ram
      storage
      createdAt
      categoryId
    }
    department {
      id
      name
      createdAt
      internetSpeed
      ipSubnet
      totalMachines
    }
    user {
      id
      firstName
      lastName
      role
      email
      avatar
      createdAt
    }
  }
}
    `;

/**
 * __useMachinesQuery__
 *
 * To run a query within a React component, call `useMachinesQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachinesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachinesQuery({
 *   variables: {
 *      orderBy: // value for 'orderBy'
 *      pagination: // value for 'pagination'
 *   },
 * });
 */
export function useMachinesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<MachinesQuery, MachinesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachinesQuery, MachinesQueryVariables>(MachinesDocument, options);
      }
export function useMachinesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachinesQuery, MachinesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachinesQuery, MachinesQueryVariables>(MachinesDocument, options);
        }
// @ts-ignore
export function useMachinesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachinesQuery, MachinesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachinesQuery, MachinesQueryVariables>;
export function useMachinesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachinesQuery, MachinesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachinesQuery | undefined, MachinesQueryVariables>;
export function useMachinesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachinesQuery, MachinesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachinesQuery, MachinesQueryVariables>(MachinesDocument, options);
        }
export type MachinesQueryHookResult = ReturnType<typeof useMachinesQuery>;
export type MachinesLazyQueryHookResult = ReturnType<typeof useMachinesLazyQuery>;
export type MachinesSuspenseQueryHookResult = ReturnType<typeof useMachinesSuspenseQuery>;
export type MachinesQueryResult = ApolloReactCommon.QueryResult<MachinesQuery, MachinesQueryVariables>;
export function refetchMachinesQuery(variables?: MachinesQueryVariables) {
      return { query: MachinesDocument, variables: variables }
    }
export const GraphicConnectionDocument = gql`
    query graphicConnection($id: String!) {
  graphicConnection(id: $id) {
    link
    password
    protocol
  }
}
    `;

/**
 * __useGraphicConnectionQuery__
 *
 * To run a query within a React component, call `useGraphicConnectionQuery` and pass it any options that fit your needs.
 * When your component renders, `useGraphicConnectionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGraphicConnectionQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useGraphicConnectionQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GraphicConnectionQuery, GraphicConnectionQueryVariables> & ({ variables: GraphicConnectionQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GraphicConnectionQuery, GraphicConnectionQueryVariables>(GraphicConnectionDocument, options);
      }
export function useGraphicConnectionLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GraphicConnectionQuery, GraphicConnectionQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GraphicConnectionQuery, GraphicConnectionQueryVariables>(GraphicConnectionDocument, options);
        }
// @ts-ignore
export function useGraphicConnectionSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GraphicConnectionQuery, GraphicConnectionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GraphicConnectionQuery, GraphicConnectionQueryVariables>;
export function useGraphicConnectionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GraphicConnectionQuery, GraphicConnectionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GraphicConnectionQuery | undefined, GraphicConnectionQueryVariables>;
export function useGraphicConnectionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GraphicConnectionQuery, GraphicConnectionQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GraphicConnectionQuery, GraphicConnectionQueryVariables>(GraphicConnectionDocument, options);
        }
export type GraphicConnectionQueryHookResult = ReturnType<typeof useGraphicConnectionQuery>;
export type GraphicConnectionLazyQueryHookResult = ReturnType<typeof useGraphicConnectionLazyQuery>;
export type GraphicConnectionSuspenseQueryHookResult = ReturnType<typeof useGraphicConnectionSuspenseQuery>;
export type GraphicConnectionQueryResult = ApolloReactCommon.QueryResult<GraphicConnectionQuery, GraphicConnectionQueryVariables>;
export function refetchGraphicConnectionQuery(variables: GraphicConnectionQueryVariables) {
      return { query: GraphicConnectionDocument, variables: variables }
    }
export const CheckSetupStatusDocument = gql`
    query checkSetupStatus {
  checkSetupStatus {
    value
  }
}
    `;

/**
 * __useCheckSetupStatusQuery__
 *
 * To run a query within a React component, call `useCheckSetupStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useCheckSetupStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCheckSetupStatusQuery({
 *   variables: {
 *   },
 * });
 */
export function useCheckSetupStatusQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>(CheckSetupStatusDocument, options);
      }
export function useCheckSetupStatusLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>(CheckSetupStatusDocument, options);
        }
// @ts-ignore
export function useCheckSetupStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>;
export function useCheckSetupStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CheckSetupStatusQuery | undefined, CheckSetupStatusQueryVariables>;
export function useCheckSetupStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>(CheckSetupStatusDocument, options);
        }
export type CheckSetupStatusQueryHookResult = ReturnType<typeof useCheckSetupStatusQuery>;
export type CheckSetupStatusLazyQueryHookResult = ReturnType<typeof useCheckSetupStatusLazyQuery>;
export type CheckSetupStatusSuspenseQueryHookResult = ReturnType<typeof useCheckSetupStatusSuspenseQuery>;
export type CheckSetupStatusQueryResult = ApolloReactCommon.QueryResult<CheckSetupStatusQuery, CheckSetupStatusQueryVariables>;
export function refetchCheckSetupStatusQuery(variables?: CheckSetupStatusQueryVariables) {
      return { query: CheckSetupStatusDocument, variables: variables }
    }
export const DepartmentsDocument = gql`
    query departments {
  departments {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    firewallPolicy
    firewallDefaultConfig
    totalMachines
  }
}
    `;

/**
 * __useDepartmentsQuery__
 *
 * To run a query within a React component, call `useDepartmentsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDepartmentsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDepartmentsQuery({
 *   variables: {
 *   },
 * });
 */
export function useDepartmentsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<DepartmentsQuery, DepartmentsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<DepartmentsQuery, DepartmentsQueryVariables>(DepartmentsDocument, options);
      }
export function useDepartmentsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<DepartmentsQuery, DepartmentsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<DepartmentsQuery, DepartmentsQueryVariables>(DepartmentsDocument, options);
        }
// @ts-ignore
export function useDepartmentsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<DepartmentsQuery, DepartmentsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentsQuery, DepartmentsQueryVariables>;
export function useDepartmentsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentsQuery, DepartmentsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentsQuery | undefined, DepartmentsQueryVariables>;
export function useDepartmentsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentsQuery, DepartmentsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<DepartmentsQuery, DepartmentsQueryVariables>(DepartmentsDocument, options);
        }
export type DepartmentsQueryHookResult = ReturnType<typeof useDepartmentsQuery>;
export type DepartmentsLazyQueryHookResult = ReturnType<typeof useDepartmentsLazyQuery>;
export type DepartmentsSuspenseQueryHookResult = ReturnType<typeof useDepartmentsSuspenseQuery>;
export type DepartmentsQueryResult = ApolloReactCommon.QueryResult<DepartmentsQuery, DepartmentsQueryVariables>;
export function refetchDepartmentsQuery(variables?: DepartmentsQueryVariables) {
      return { query: DepartmentsDocument, variables: variables }
    }
export const DepartmentDocument = gql`
    query department($id: String!) {
  department(id: $id) {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    firewallPolicy
    firewallDefaultConfig
    totalMachines
  }
}
    `;

/**
 * __useDepartmentQuery__
 *
 * To run a query within a React component, call `useDepartmentQuery` and pass it any options that fit your needs.
 * When your component renders, `useDepartmentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDepartmentQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDepartmentQuery(baseOptions: ApolloReactHooks.QueryHookOptions<DepartmentQuery, DepartmentQueryVariables> & ({ variables: DepartmentQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<DepartmentQuery, DepartmentQueryVariables>(DepartmentDocument, options);
      }
export function useDepartmentLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<DepartmentQuery, DepartmentQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<DepartmentQuery, DepartmentQueryVariables>(DepartmentDocument, options);
        }
// @ts-ignore
export function useDepartmentSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<DepartmentQuery, DepartmentQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentQuery, DepartmentQueryVariables>;
export function useDepartmentSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentQuery, DepartmentQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentQuery | undefined, DepartmentQueryVariables>;
export function useDepartmentSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentQuery, DepartmentQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<DepartmentQuery, DepartmentQueryVariables>(DepartmentDocument, options);
        }
export type DepartmentQueryHookResult = ReturnType<typeof useDepartmentQuery>;
export type DepartmentLazyQueryHookResult = ReturnType<typeof useDepartmentLazyQuery>;
export type DepartmentSuspenseQueryHookResult = ReturnType<typeof useDepartmentSuspenseQuery>;
export type DepartmentQueryResult = ApolloReactCommon.QueryResult<DepartmentQuery, DepartmentQueryVariables>;
export function refetchDepartmentQuery(variables: DepartmentQueryVariables) {
      return { query: DepartmentDocument, variables: variables }
    }
export const FindDepartmentByNameDocument = gql`
    query findDepartmentByName($name: String!) {
  findDepartmentByName(name: $name) {
    id
    name
    createdAt
    internetSpeed
    ipSubnet
    firewallPolicy
    firewallDefaultConfig
    totalMachines
  }
}
    `;

/**
 * __useFindDepartmentByNameQuery__
 *
 * To run a query within a React component, call `useFindDepartmentByNameQuery` and pass it any options that fit your needs.
 * When your component renders, `useFindDepartmentByNameQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useFindDepartmentByNameQuery({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useFindDepartmentByNameQuery(baseOptions: ApolloReactHooks.QueryHookOptions<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables> & ({ variables: FindDepartmentByNameQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>(FindDepartmentByNameDocument, options);
      }
export function useFindDepartmentByNameLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>(FindDepartmentByNameDocument, options);
        }
// @ts-ignore
export function useFindDepartmentByNameSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>;
export function useFindDepartmentByNameSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<FindDepartmentByNameQuery | undefined, FindDepartmentByNameQueryVariables>;
export function useFindDepartmentByNameSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>(FindDepartmentByNameDocument, options);
        }
export type FindDepartmentByNameQueryHookResult = ReturnType<typeof useFindDepartmentByNameQuery>;
export type FindDepartmentByNameLazyQueryHookResult = ReturnType<typeof useFindDepartmentByNameLazyQuery>;
export type FindDepartmentByNameSuspenseQueryHookResult = ReturnType<typeof useFindDepartmentByNameSuspenseQuery>;
export type FindDepartmentByNameQueryResult = ApolloReactCommon.QueryResult<FindDepartmentByNameQuery, FindDepartmentByNameQueryVariables>;
export function refetchFindDepartmentByNameQuery(variables: FindDepartmentByNameQueryVariables) {
      return { query: FindDepartmentByNameDocument, variables: variables }
    }
export const MachineTemplateCategoriesDocument = gql`
    query machineTemplateCategories {
  machineTemplateCategories {
    id
    name
    description
    createdAt
    totalTemplates
    totalMachines
  }
}
    `;

/**
 * __useMachineTemplateCategoriesQuery__
 *
 * To run a query within a React component, call `useMachineTemplateCategoriesQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachineTemplateCategoriesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachineTemplateCategoriesQuery({
 *   variables: {
 *   },
 * });
 */
export function useMachineTemplateCategoriesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>(MachineTemplateCategoriesDocument, options);
      }
export function useMachineTemplateCategoriesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>(MachineTemplateCategoriesDocument, options);
        }
// @ts-ignore
export function useMachineTemplateCategoriesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>;
export function useMachineTemplateCategoriesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateCategoriesQuery | undefined, MachineTemplateCategoriesQueryVariables>;
export function useMachineTemplateCategoriesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>(MachineTemplateCategoriesDocument, options);
        }
export type MachineTemplateCategoriesQueryHookResult = ReturnType<typeof useMachineTemplateCategoriesQuery>;
export type MachineTemplateCategoriesLazyQueryHookResult = ReturnType<typeof useMachineTemplateCategoriesLazyQuery>;
export type MachineTemplateCategoriesSuspenseQueryHookResult = ReturnType<typeof useMachineTemplateCategoriesSuspenseQuery>;
export type MachineTemplateCategoriesQueryResult = ApolloReactCommon.QueryResult<MachineTemplateCategoriesQuery, MachineTemplateCategoriesQueryVariables>;
export function refetchMachineTemplateCategoriesQuery(variables?: MachineTemplateCategoriesQueryVariables) {
      return { query: MachineTemplateCategoriesDocument, variables: variables }
    }
export const MachineTemplateCategoryDocument = gql`
    query machineTemplateCategory($id: String!) {
  machineTemplateCategory(id: $id) {
    id
    name
    description
    createdAt
    totalTemplates
    totalMachines
  }
}
    `;

/**
 * __useMachineTemplateCategoryQuery__
 *
 * To run a query within a React component, call `useMachineTemplateCategoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useMachineTemplateCategoryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMachineTemplateCategoryQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMachineTemplateCategoryQuery(baseOptions: ApolloReactHooks.QueryHookOptions<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables> & ({ variables: MachineTemplateCategoryQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>(MachineTemplateCategoryDocument, options);
      }
export function useMachineTemplateCategoryLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>(MachineTemplateCategoryDocument, options);
        }
// @ts-ignore
export function useMachineTemplateCategorySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>;
export function useMachineTemplateCategorySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MachineTemplateCategoryQuery | undefined, MachineTemplateCategoryQueryVariables>;
export function useMachineTemplateCategorySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>(MachineTemplateCategoryDocument, options);
        }
export type MachineTemplateCategoryQueryHookResult = ReturnType<typeof useMachineTemplateCategoryQuery>;
export type MachineTemplateCategoryLazyQueryHookResult = ReturnType<typeof useMachineTemplateCategoryLazyQuery>;
export type MachineTemplateCategorySuspenseQueryHookResult = ReturnType<typeof useMachineTemplateCategorySuspenseQuery>;
export type MachineTemplateCategoryQueryResult = ApolloReactCommon.QueryResult<MachineTemplateCategoryQuery, MachineTemplateCategoryQueryVariables>;
export function refetchMachineTemplateCategoryQuery(variables: MachineTemplateCategoryQueryVariables) {
      return { query: MachineTemplateCategoryDocument, variables: variables }
    }
export const ApplicationsDocument = gql`
    query applications {
  applications {
    id
    name
    description
    os
    installCommand
    parameters
    icon
    createdAt
  }
}
    `;

/**
 * __useApplicationsQuery__
 *
 * To run a query within a React component, call `useApplicationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useApplicationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useApplicationsQuery({
 *   variables: {
 *   },
 * });
 */
export function useApplicationsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<ApplicationsQuery, ApplicationsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ApplicationsQuery, ApplicationsQueryVariables>(ApplicationsDocument, options);
      }
export function useApplicationsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ApplicationsQuery, ApplicationsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ApplicationsQuery, ApplicationsQueryVariables>(ApplicationsDocument, options);
        }
// @ts-ignore
export function useApplicationsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ApplicationsQuery, ApplicationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ApplicationsQuery, ApplicationsQueryVariables>;
export function useApplicationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ApplicationsQuery, ApplicationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ApplicationsQuery | undefined, ApplicationsQueryVariables>;
export function useApplicationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ApplicationsQuery, ApplicationsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ApplicationsQuery, ApplicationsQueryVariables>(ApplicationsDocument, options);
        }
export type ApplicationsQueryHookResult = ReturnType<typeof useApplicationsQuery>;
export type ApplicationsLazyQueryHookResult = ReturnType<typeof useApplicationsLazyQuery>;
export type ApplicationsSuspenseQueryHookResult = ReturnType<typeof useApplicationsSuspenseQuery>;
export type ApplicationsQueryResult = ApolloReactCommon.QueryResult<ApplicationsQuery, ApplicationsQueryVariables>;
export function refetchApplicationsQuery(variables?: ApplicationsQueryVariables) {
      return { query: ApplicationsDocument, variables: variables }
    }
export const ApplicationDocument = gql`
    query application($id: String!) {
  application(id: $id) {
    id
    name
    description
    os
    installCommand
    parameters
    icon
    createdAt
  }
}
    `;

/**
 * __useApplicationQuery__
 *
 * To run a query within a React component, call `useApplicationQuery` and pass it any options that fit your needs.
 * When your component renders, `useApplicationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useApplicationQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useApplicationQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ApplicationQuery, ApplicationQueryVariables> & ({ variables: ApplicationQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ApplicationQuery, ApplicationQueryVariables>(ApplicationDocument, options);
      }
export function useApplicationLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ApplicationQuery, ApplicationQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ApplicationQuery, ApplicationQueryVariables>(ApplicationDocument, options);
        }
// @ts-ignore
export function useApplicationSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ApplicationQuery, ApplicationQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ApplicationQuery, ApplicationQueryVariables>;
export function useApplicationSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ApplicationQuery, ApplicationQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ApplicationQuery | undefined, ApplicationQueryVariables>;
export function useApplicationSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ApplicationQuery, ApplicationQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ApplicationQuery, ApplicationQueryVariables>(ApplicationDocument, options);
        }
export type ApplicationQueryHookResult = ReturnType<typeof useApplicationQuery>;
export type ApplicationLazyQueryHookResult = ReturnType<typeof useApplicationLazyQuery>;
export type ApplicationSuspenseQueryHookResult = ReturnType<typeof useApplicationSuspenseQuery>;
export type ApplicationQueryResult = ApolloReactCommon.QueryResult<ApplicationQuery, ApplicationQueryVariables>;
export function refetchApplicationQuery(variables: ApplicationQueryVariables) {
      return { query: ApplicationDocument, variables: variables }
    }
export const GetGraphicsDocument = gql`
    query getGraphics {
  getGraphics {
    pciBus
    vendor
    model
    memory
    passthroughReady
    passthroughBlockedReason
    renderNode
    sharedReady
    vramTotalMb
    vramUsedMb
    vramUsableMb
    vramReservedMinMb
    vramAllocatedCurrentMb
    vramBurstFreeMb
    utilizationPercent
    activeVmCount
    maxSharedVms
  }
}
    `;

/**
 * __useGetGraphicsQuery__
 *
 * To run a query within a React component, call `useGetGraphicsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetGraphicsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetGraphicsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetGraphicsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GetGraphicsQuery, GetGraphicsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetGraphicsQuery, GetGraphicsQueryVariables>(GetGraphicsDocument, options);
      }
export function useGetGraphicsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetGraphicsQuery, GetGraphicsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetGraphicsQuery, GetGraphicsQueryVariables>(GetGraphicsDocument, options);
        }
// @ts-ignore
export function useGetGraphicsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetGraphicsQuery, GetGraphicsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetGraphicsQuery, GetGraphicsQueryVariables>;
export function useGetGraphicsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetGraphicsQuery, GetGraphicsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetGraphicsQuery | undefined, GetGraphicsQueryVariables>;
export function useGetGraphicsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetGraphicsQuery, GetGraphicsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetGraphicsQuery, GetGraphicsQueryVariables>(GetGraphicsDocument, options);
        }
export type GetGraphicsQueryHookResult = ReturnType<typeof useGetGraphicsQuery>;
export type GetGraphicsLazyQueryHookResult = ReturnType<typeof useGetGraphicsLazyQuery>;
export type GetGraphicsSuspenseQueryHookResult = ReturnType<typeof useGetGraphicsSuspenseQuery>;
export type GetGraphicsQueryResult = ApolloReactCommon.QueryResult<GetGraphicsQuery, GetGraphicsQueryVariables>;
export function refetchGetGraphicsQuery(variables?: GetGraphicsQueryVariables) {
      return { query: GetGraphicsDocument, variables: variables }
    }
export const GpuPoolTelemetryDocument = gql`
    query GpuPoolTelemetry {
  gpuPoolTelemetry {
    enabled
    driDir
    maxVmsPerGpu
    totalGpus
    sharedReadyGpus
    totalVramMb
    usedVramMb
    totalUsableVramMb
    totalReservedMinVramMb
    totalBurstFreeVramMb
    totalActiveVms
    totalCapacityVms
    gpus {
      renderNode
      pciBus
      model
      vendor
      sharedReady
      vramTotalMb
      vramUsedMb
      vramUsableMb
      vramReservedMinMb
      vramAllocatedCurrentMb
      vramBurstFreeMb
      utilizationPercent
      activeVmCount
      maxSharedVms
    }
  }
}
    `;

/**
 * __useGpuPoolTelemetryQuery__
 *
 * To run a query within a React component, call `useGpuPoolTelemetryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGpuPoolTelemetryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGpuPoolTelemetryQuery({
 *   variables: {
 *   },
 * });
 */
export function useGpuPoolTelemetryQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>(GpuPoolTelemetryDocument, options);
      }
export function useGpuPoolTelemetryLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>(GpuPoolTelemetryDocument, options);
        }
// @ts-ignore
export function useGpuPoolTelemetrySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>;
export function useGpuPoolTelemetrySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GpuPoolTelemetryQuery | undefined, GpuPoolTelemetryQueryVariables>;
export function useGpuPoolTelemetrySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>(GpuPoolTelemetryDocument, options);
        }
export type GpuPoolTelemetryQueryHookResult = ReturnType<typeof useGpuPoolTelemetryQuery>;
export type GpuPoolTelemetryLazyQueryHookResult = ReturnType<typeof useGpuPoolTelemetryLazyQuery>;
export type GpuPoolTelemetrySuspenseQueryHookResult = ReturnType<typeof useGpuPoolTelemetrySuspenseQuery>;
export type GpuPoolTelemetryQueryResult = ApolloReactCommon.QueryResult<GpuPoolTelemetryQuery, GpuPoolTelemetryQueryVariables>;
export function refetchGpuPoolTelemetryQuery(variables?: GpuPoolTelemetryQueryVariables) {
      return { query: GpuPoolTelemetryDocument, variables: variables }
    }
export const GetSystemResourcesDocument = gql`
    query GetSystemResources {
  getSystemResources {
    cpu {
      total
      available
      usagePercent
    }
    memory {
      total
      available
    }
    disk {
      total
      available
      used
    }
  }
}
    `;

/**
 * __useGetSystemResourcesQuery__
 *
 * To run a query within a React component, call `useGetSystemResourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSystemResourcesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSystemResourcesQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetSystemResourcesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>(GetSystemResourcesDocument, options);
      }
export function useGetSystemResourcesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>(GetSystemResourcesDocument, options);
        }
// @ts-ignore
export function useGetSystemResourcesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>;
export function useGetSystemResourcesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetSystemResourcesQuery | undefined, GetSystemResourcesQueryVariables>;
export function useGetSystemResourcesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>(GetSystemResourcesDocument, options);
        }
export type GetSystemResourcesQueryHookResult = ReturnType<typeof useGetSystemResourcesQuery>;
export type GetSystemResourcesLazyQueryHookResult = ReturnType<typeof useGetSystemResourcesLazyQuery>;
export type GetSystemResourcesSuspenseQueryHookResult = ReturnType<typeof useGetSystemResourcesSuspenseQuery>;
export type GetSystemResourcesQueryResult = ApolloReactCommon.QueryResult<GetSystemResourcesQuery, GetSystemResourcesQueryVariables>;
export function refetchGetSystemResourcesQuery(variables?: GetSystemResourcesQueryVariables) {
      return { query: GetSystemResourcesDocument, variables: variables }
    }
export const NetworksDocument = gql`
    query networks {
  networks {
    name
    uuid
    bridge {
      name
      stp
      delay
    }
    ip {
      address
      netmask
      dhcp {
        range {
          start
          end
        }
      }
    }
    description
  }
}
    `;

/**
 * __useNetworksQuery__
 *
 * To run a query within a React component, call `useNetworksQuery` and pass it any options that fit your needs.
 * When your component renders, `useNetworksQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNetworksQuery({
 *   variables: {
 *   },
 * });
 */
export function useNetworksQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<NetworksQuery, NetworksQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<NetworksQuery, NetworksQueryVariables>(NetworksDocument, options);
      }
export function useNetworksLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<NetworksQuery, NetworksQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<NetworksQuery, NetworksQueryVariables>(NetworksDocument, options);
        }
// @ts-ignore
export function useNetworksSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<NetworksQuery, NetworksQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<NetworksQuery, NetworksQueryVariables>;
export function useNetworksSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<NetworksQuery, NetworksQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<NetworksQuery | undefined, NetworksQueryVariables>;
export function useNetworksSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<NetworksQuery, NetworksQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<NetworksQuery, NetworksQueryVariables>(NetworksDocument, options);
        }
export type NetworksQueryHookResult = ReturnType<typeof useNetworksQuery>;
export type NetworksLazyQueryHookResult = ReturnType<typeof useNetworksLazyQuery>;
export type NetworksSuspenseQueryHookResult = ReturnType<typeof useNetworksSuspenseQuery>;
export type NetworksQueryResult = ApolloReactCommon.QueryResult<NetworksQuery, NetworksQueryVariables>;
export function refetchNetworksQuery(variables?: NetworksQueryVariables) {
      return { query: NetworksDocument, variables: variables }
    }
export const NetworkDocument = gql`
    query network($name: String!) {
  network(name: $name) {
    name
    uuid
    bridge {
      name
      stp
      delay
    }
    ip {
      address
      netmask
      dhcp {
        range {
          start
          end
        }
      }
    }
    description
  }
}
    `;

/**
 * __useNetworkQuery__
 *
 * To run a query within a React component, call `useNetworkQuery` and pass it any options that fit your needs.
 * When your component renders, `useNetworkQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNetworkQuery({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useNetworkQuery(baseOptions: ApolloReactHooks.QueryHookOptions<NetworkQuery, NetworkQueryVariables> & ({ variables: NetworkQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<NetworkQuery, NetworkQueryVariables>(NetworkDocument, options);
      }
export function useNetworkLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<NetworkQuery, NetworkQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<NetworkQuery, NetworkQueryVariables>(NetworkDocument, options);
        }
// @ts-ignore
export function useNetworkSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<NetworkQuery, NetworkQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<NetworkQuery, NetworkQueryVariables>;
export function useNetworkSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<NetworkQuery, NetworkQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<NetworkQuery | undefined, NetworkQueryVariables>;
export function useNetworkSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<NetworkQuery, NetworkQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<NetworkQuery, NetworkQueryVariables>(NetworkDocument, options);
        }
export type NetworkQueryHookResult = ReturnType<typeof useNetworkQuery>;
export type NetworkLazyQueryHookResult = ReturnType<typeof useNetworkLazyQuery>;
export type NetworkSuspenseQueryHookResult = ReturnType<typeof useNetworkSuspenseQuery>;
export type NetworkQueryResult = ApolloReactCommon.QueryResult<NetworkQuery, NetworkQueryVariables>;
export function refetchNetworkQuery(variables: NetworkQueryVariables) {
      return { query: NetworkDocument, variables: variables }
    }
export const GetDepartmentFirewallRulesDocument = gql`
    query GetDepartmentFirewallRules($departmentId: ID!) {
  getDepartmentFirewallRules(departmentId: $departmentId) {
    id
    name
    internalName
    entityType
    entityId
    priority
    isActive
    libvirtUuid
    lastSyncedAt
    createdAt
    updatedAt
    rules {
      id
      ruleSetId
      name
      description
      action
      direction
      priority
      protocol
      srcPortStart
      srcPortEnd
      dstPortStart
      dstPortEnd
      srcIpAddr
      srcIpMask
      dstIpAddr
      dstIpMask
      connectionState
      overridesDept
      createdAt
      updatedAt
    }
  }
}
    `;

/**
 * __useGetDepartmentFirewallRulesQuery__
 *
 * To run a query within a React component, call `useGetDepartmentFirewallRulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDepartmentFirewallRulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetDepartmentFirewallRulesQuery({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *   },
 * });
 */
export function useGetDepartmentFirewallRulesQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables> & ({ variables: GetDepartmentFirewallRulesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>(GetDepartmentFirewallRulesDocument, options);
      }
export function useGetDepartmentFirewallRulesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>(GetDepartmentFirewallRulesDocument, options);
        }
// @ts-ignore
export function useGetDepartmentFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>;
export function useGetDepartmentFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetDepartmentFirewallRulesQuery | undefined, GetDepartmentFirewallRulesQueryVariables>;
export function useGetDepartmentFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>(GetDepartmentFirewallRulesDocument, options);
        }
export type GetDepartmentFirewallRulesQueryHookResult = ReturnType<typeof useGetDepartmentFirewallRulesQuery>;
export type GetDepartmentFirewallRulesLazyQueryHookResult = ReturnType<typeof useGetDepartmentFirewallRulesLazyQuery>;
export type GetDepartmentFirewallRulesSuspenseQueryHookResult = ReturnType<typeof useGetDepartmentFirewallRulesSuspenseQuery>;
export type GetDepartmentFirewallRulesQueryResult = ApolloReactCommon.QueryResult<GetDepartmentFirewallRulesQuery, GetDepartmentFirewallRulesQueryVariables>;
export function refetchGetDepartmentFirewallRulesQuery(variables: GetDepartmentFirewallRulesQueryVariables) {
      return { query: GetDepartmentFirewallRulesDocument, variables: variables }
    }
export const GetVmFirewallRulesDocument = gql`
    query GetVMFirewallRules($vmId: ID!) {
  getVMFirewallRules(vmId: $vmId) {
    id
    name
    internalName
    entityType
    entityId
    priority
    isActive
    libvirtUuid
    lastSyncedAt
    createdAt
    updatedAt
    rules {
      id
      ruleSetId
      name
      description
      action
      direction
      priority
      protocol
      srcPortStart
      srcPortEnd
      dstPortStart
      dstPortEnd
      srcIpAddr
      srcIpMask
      dstIpAddr
      dstIpMask
      connectionState
      overridesDept
      createdAt
      updatedAt
    }
  }
}
    `;

/**
 * __useGetVmFirewallRulesQuery__
 *
 * To run a query within a React component, call `useGetVmFirewallRulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVmFirewallRulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVmFirewallRulesQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useGetVmFirewallRulesQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables> & ({ variables: GetVmFirewallRulesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>(GetVmFirewallRulesDocument, options);
      }
export function useGetVmFirewallRulesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>(GetVmFirewallRulesDocument, options);
        }
// @ts-ignore
export function useGetVmFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>;
export function useGetVmFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmFirewallRulesQuery | undefined, GetVmFirewallRulesQueryVariables>;
export function useGetVmFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>(GetVmFirewallRulesDocument, options);
        }
export type GetVmFirewallRulesQueryHookResult = ReturnType<typeof useGetVmFirewallRulesQuery>;
export type GetVmFirewallRulesLazyQueryHookResult = ReturnType<typeof useGetVmFirewallRulesLazyQuery>;
export type GetVmFirewallRulesSuspenseQueryHookResult = ReturnType<typeof useGetVmFirewallRulesSuspenseQuery>;
export type GetVmFirewallRulesQueryResult = ApolloReactCommon.QueryResult<GetVmFirewallRulesQuery, GetVmFirewallRulesQueryVariables>;
export function refetchGetVmFirewallRulesQuery(variables: GetVmFirewallRulesQueryVariables) {
      return { query: GetVmFirewallRulesDocument, variables: variables }
    }
export const GetEffectiveFirewallRulesDocument = gql`
    query GetEffectiveFirewallRules($vmId: ID!) {
  getEffectiveFirewallRules(vmId: $vmId) {
    vmId
    departmentRules {
      id
      ruleSetId
      name
      description
      action
      direction
      priority
      protocol
      srcPortStart
      srcPortEnd
      dstPortStart
      dstPortEnd
      srcIpAddr
      srcIpMask
      dstIpAddr
      dstIpMask
      connectionState
      overridesDept
      createdAt
      updatedAt
    }
    vmRules {
      id
      ruleSetId
      name
      description
      action
      direction
      priority
      protocol
      srcPortStart
      srcPortEnd
      dstPortStart
      dstPortEnd
      srcIpAddr
      srcIpMask
      dstIpAddr
      dstIpMask
      connectionState
      overridesDept
      createdAt
      updatedAt
    }
    effectiveRules {
      id
      ruleSetId
      name
      description
      action
      direction
      priority
      protocol
      srcPortStart
      srcPortEnd
      dstPortStart
      dstPortEnd
      srcIpAddr
      srcIpMask
      dstIpAddr
      dstIpMask
      connectionState
      overridesDept
      createdAt
      updatedAt
    }
    conflicts {
      type
      message
      affectedRules {
        id
        name
        description
        action
        direction
        priority
        protocol
        dstPortStart
        dstPortEnd
      }
    }
  }
}
    `;

/**
 * __useGetEffectiveFirewallRulesQuery__
 *
 * To run a query within a React component, call `useGetEffectiveFirewallRulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetEffectiveFirewallRulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetEffectiveFirewallRulesQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useGetEffectiveFirewallRulesQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables> & ({ variables: GetEffectiveFirewallRulesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>(GetEffectiveFirewallRulesDocument, options);
      }
export function useGetEffectiveFirewallRulesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>(GetEffectiveFirewallRulesDocument, options);
        }
// @ts-ignore
export function useGetEffectiveFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>;
export function useGetEffectiveFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetEffectiveFirewallRulesQuery | undefined, GetEffectiveFirewallRulesQueryVariables>;
export function useGetEffectiveFirewallRulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>(GetEffectiveFirewallRulesDocument, options);
        }
export type GetEffectiveFirewallRulesQueryHookResult = ReturnType<typeof useGetEffectiveFirewallRulesQuery>;
export type GetEffectiveFirewallRulesLazyQueryHookResult = ReturnType<typeof useGetEffectiveFirewallRulesLazyQuery>;
export type GetEffectiveFirewallRulesSuspenseQueryHookResult = ReturnType<typeof useGetEffectiveFirewallRulesSuspenseQuery>;
export type GetEffectiveFirewallRulesQueryResult = ApolloReactCommon.QueryResult<GetEffectiveFirewallRulesQuery, GetEffectiveFirewallRulesQueryVariables>;
export function refetchGetEffectiveFirewallRulesQuery(variables: GetEffectiveFirewallRulesQueryVariables) {
      return { query: GetEffectiveFirewallRulesDocument, variables: variables }
    }
export const ListInfinibayFiltersDocument = gql`
    query ListInfinibayFilters {
  listInfinibayFilters {
    name
    uuid
  }
}
    `;

/**
 * __useListInfinibayFiltersQuery__
 *
 * To run a query within a React component, call `useListInfinibayFiltersQuery` and pass it any options that fit your needs.
 * When your component renders, `useListInfinibayFiltersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useListInfinibayFiltersQuery({
 *   variables: {
 *   },
 * });
 */
export function useListInfinibayFiltersQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>(ListInfinibayFiltersDocument, options);
      }
export function useListInfinibayFiltersLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>(ListInfinibayFiltersDocument, options);
        }
// @ts-ignore
export function useListInfinibayFiltersSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>;
export function useListInfinibayFiltersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ListInfinibayFiltersQuery | undefined, ListInfinibayFiltersQueryVariables>;
export function useListInfinibayFiltersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>(ListInfinibayFiltersDocument, options);
        }
export type ListInfinibayFiltersQueryHookResult = ReturnType<typeof useListInfinibayFiltersQuery>;
export type ListInfinibayFiltersLazyQueryHookResult = ReturnType<typeof useListInfinibayFiltersLazyQuery>;
export type ListInfinibayFiltersSuspenseQueryHookResult = ReturnType<typeof useListInfinibayFiltersSuspenseQuery>;
export type ListInfinibayFiltersQueryResult = ApolloReactCommon.QueryResult<ListInfinibayFiltersQuery, ListInfinibayFiltersQueryVariables>;
export function refetchListInfinibayFiltersQuery(variables?: ListInfinibayFiltersQueryVariables) {
      return { query: ListInfinibayFiltersDocument, variables: variables }
    }
export const ScriptsDocument = gql`
    query Scripts($filters: ScriptFiltersInput) {
  scripts(filters: $filters) {
    id
    name
    description
    fileName
    category
    tags
    os
    shell
    hasInputs
    inputCount
    isSystem
    createdAt
    updatedAt
    createdBy {
      id
      firstName
      lastName
      email
    }
  }
}
    `;

/**
 * __useScriptsQuery__
 *
 * To run a query within a React component, call `useScriptsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScriptsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScriptsQuery({
 *   variables: {
 *      filters: // value for 'filters'
 *   },
 * });
 */
export function useScriptsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<ScriptsQuery, ScriptsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScriptsQuery, ScriptsQueryVariables>(ScriptsDocument, options);
      }
export function useScriptsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScriptsQuery, ScriptsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScriptsQuery, ScriptsQueryVariables>(ScriptsDocument, options);
        }
// @ts-ignore
export function useScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScriptsQuery, ScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptsQuery, ScriptsQueryVariables>;
export function useScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptsQuery, ScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptsQuery | undefined, ScriptsQueryVariables>;
export function useScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptsQuery, ScriptsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScriptsQuery, ScriptsQueryVariables>(ScriptsDocument, options);
        }
export type ScriptsQueryHookResult = ReturnType<typeof useScriptsQuery>;
export type ScriptsLazyQueryHookResult = ReturnType<typeof useScriptsLazyQuery>;
export type ScriptsSuspenseQueryHookResult = ReturnType<typeof useScriptsSuspenseQuery>;
export type ScriptsQueryResult = ApolloReactCommon.QueryResult<ScriptsQuery, ScriptsQueryVariables>;
export function refetchScriptsQuery(variables?: ScriptsQueryVariables) {
      return { query: ScriptsDocument, variables: variables }
    }
export const ScriptDocument = gql`
    query Script($id: ID!) {
  script(id: $id) {
    id
    name
    description
    fileName
    category
    tags
    os
    shell
    hasInputs
    inputCount
    isSystem
    content
    parsedInputs {
      name
      type
      label
      description
      default
      required
      validation
      options {
        label
        value
      }
    }
    createdAt
    updatedAt
    createdBy {
      id
      firstName
      lastName
      email
    }
  }
}
    `;

/**
 * __useScriptQuery__
 *
 * To run a query within a React component, call `useScriptQuery` and pass it any options that fit your needs.
 * When your component renders, `useScriptQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScriptQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useScriptQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ScriptQuery, ScriptQueryVariables> & ({ variables: ScriptQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScriptQuery, ScriptQueryVariables>(ScriptDocument, options);
      }
export function useScriptLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScriptQuery, ScriptQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScriptQuery, ScriptQueryVariables>(ScriptDocument, options);
        }
// @ts-ignore
export function useScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScriptQuery, ScriptQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptQuery, ScriptQueryVariables>;
export function useScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptQuery, ScriptQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptQuery | undefined, ScriptQueryVariables>;
export function useScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptQuery, ScriptQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScriptQuery, ScriptQueryVariables>(ScriptDocument, options);
        }
export type ScriptQueryHookResult = ReturnType<typeof useScriptQuery>;
export type ScriptLazyQueryHookResult = ReturnType<typeof useScriptLazyQuery>;
export type ScriptSuspenseQueryHookResult = ReturnType<typeof useScriptSuspenseQuery>;
export type ScriptQueryResult = ApolloReactCommon.QueryResult<ScriptQuery, ScriptQueryVariables>;
export function refetchScriptQuery(variables: ScriptQueryVariables) {
      return { query: ScriptDocument, variables: variables }
    }
export const DepartmentScriptsDocument = gql`
    query DepartmentScripts($departmentId: ID!) {
  departmentScripts(departmentId: $departmentId) {
    id
    name
    description
    fileName
    category
    tags
    os
    shell
    hasInputs
    inputCount
    parsedInputs {
      name
      label
      type
      required
      description
      default
      validation
      options {
        label
        value
      }
    }
    createdAt
    updatedAt
    createdBy {
      id
      firstName
      lastName
      email
    }
  }
}
    `;

/**
 * __useDepartmentScriptsQuery__
 *
 * To run a query within a React component, call `useDepartmentScriptsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDepartmentScriptsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDepartmentScriptsQuery({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *   },
 * });
 */
export function useDepartmentScriptsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<DepartmentScriptsQuery, DepartmentScriptsQueryVariables> & ({ variables: DepartmentScriptsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>(DepartmentScriptsDocument, options);
      }
export function useDepartmentScriptsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>(DepartmentScriptsDocument, options);
        }
// @ts-ignore
export function useDepartmentScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>;
export function useDepartmentScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentScriptsQuery | undefined, DepartmentScriptsQueryVariables>;
export function useDepartmentScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>(DepartmentScriptsDocument, options);
        }
export type DepartmentScriptsQueryHookResult = ReturnType<typeof useDepartmentScriptsQuery>;
export type DepartmentScriptsLazyQueryHookResult = ReturnType<typeof useDepartmentScriptsLazyQuery>;
export type DepartmentScriptsSuspenseQueryHookResult = ReturnType<typeof useDepartmentScriptsSuspenseQuery>;
export type DepartmentScriptsQueryResult = ApolloReactCommon.QueryResult<DepartmentScriptsQuery, DepartmentScriptsQueryVariables>;
export function refetchDepartmentScriptsQuery(variables: DepartmentScriptsQueryVariables) {
      return { query: DepartmentScriptsDocument, variables: variables }
    }
export const ScriptExecutionsDocument = gql`
    query ScriptExecutions($machineId: ID!, $status: ExecutionStatus, $limit: Int) {
  scriptExecutions(machineId: $machineId, status: $status, limit: $limit) {
    id
    script {
      id
      name
      description
    }
    machine {
      id
      name
    }
    executionType
    triggeredBy {
      id
      firstName
      lastName
    }
    inputValues
    status
    startedAt
    completedAt
    exitCode
    stdout
    stderr
    error
    executedAs
    createdAt
  }
}
    `;

/**
 * __useScriptExecutionsQuery__
 *
 * To run a query within a React component, call `useScriptExecutionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScriptExecutionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScriptExecutionsQuery({
 *   variables: {
 *      machineId: // value for 'machineId'
 *      status: // value for 'status'
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useScriptExecutionsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ScriptExecutionsQuery, ScriptExecutionsQueryVariables> & ({ variables: ScriptExecutionsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>(ScriptExecutionsDocument, options);
      }
export function useScriptExecutionsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>(ScriptExecutionsDocument, options);
        }
// @ts-ignore
export function useScriptExecutionsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>;
export function useScriptExecutionsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionsQuery | undefined, ScriptExecutionsQueryVariables>;
export function useScriptExecutionsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>(ScriptExecutionsDocument, options);
        }
export type ScriptExecutionsQueryHookResult = ReturnType<typeof useScriptExecutionsQuery>;
export type ScriptExecutionsLazyQueryHookResult = ReturnType<typeof useScriptExecutionsLazyQuery>;
export type ScriptExecutionsSuspenseQueryHookResult = ReturnType<typeof useScriptExecutionsSuspenseQuery>;
export type ScriptExecutionsQueryResult = ApolloReactCommon.QueryResult<ScriptExecutionsQuery, ScriptExecutionsQueryVariables>;
export function refetchScriptExecutionsQuery(variables: ScriptExecutionsQueryVariables) {
      return { query: ScriptExecutionsDocument, variables: variables }
    }
export const ScriptExecutionDocument = gql`
    query ScriptExecution($id: ID!) {
  scriptExecution(id: $id) {
    id
    script {
      id
      name
      description
    }
    machine {
      id
      name
    }
    executionType
    triggeredBy {
      id
      firstName
      lastName
    }
    inputValues
    status
    startedAt
    completedAt
    exitCode
    stdout
    stderr
    error
    executedAs
    createdAt
  }
}
    `;

/**
 * __useScriptExecutionQuery__
 *
 * To run a query within a React component, call `useScriptExecutionQuery` and pass it any options that fit your needs.
 * When your component renders, `useScriptExecutionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScriptExecutionQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useScriptExecutionQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ScriptExecutionQuery, ScriptExecutionQueryVariables> & ({ variables: ScriptExecutionQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScriptExecutionQuery, ScriptExecutionQueryVariables>(ScriptExecutionDocument, options);
      }
export function useScriptExecutionLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScriptExecutionQuery, ScriptExecutionQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScriptExecutionQuery, ScriptExecutionQueryVariables>(ScriptExecutionDocument, options);
        }
// @ts-ignore
export function useScriptExecutionSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionQuery, ScriptExecutionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionQuery, ScriptExecutionQueryVariables>;
export function useScriptExecutionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionQuery, ScriptExecutionQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionQuery | undefined, ScriptExecutionQueryVariables>;
export function useScriptExecutionSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionQuery, ScriptExecutionQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScriptExecutionQuery, ScriptExecutionQueryVariables>(ScriptExecutionDocument, options);
        }
export type ScriptExecutionQueryHookResult = ReturnType<typeof useScriptExecutionQuery>;
export type ScriptExecutionLazyQueryHookResult = ReturnType<typeof useScriptExecutionLazyQuery>;
export type ScriptExecutionSuspenseQueryHookResult = ReturnType<typeof useScriptExecutionSuspenseQuery>;
export type ScriptExecutionQueryResult = ApolloReactCommon.QueryResult<ScriptExecutionQuery, ScriptExecutionQueryVariables>;
export function refetchScriptExecutionQuery(variables: ScriptExecutionQueryVariables) {
      return { query: ScriptExecutionDocument, variables: variables }
    }
export const ScriptExecutionsFilteredDocument = gql`
    query ScriptExecutionsFiltered($filters: ScriptExecutionsFiltersInput!) {
  scriptExecutionsFiltered(filters: $filters) {
    total
    hasMore
    offset
    limit
    executions {
      id
      script {
        id
        name
        description
      }
      machine {
        id
        name
        status
        department {
          id
          name
        }
      }
      executionType
      triggeredBy {
        id
        firstName
        lastName
      }
      inputValues
      status
      startedAt
      completedAt
      exitCode
      stdout
      stderr
      error
      executedAs
      createdAt
      scheduledFor
      repeatIntervalMinutes
    }
  }
}
    `;

/**
 * __useScriptExecutionsFilteredQuery__
 *
 * To run a query within a React component, call `useScriptExecutionsFilteredQuery` and pass it any options that fit your needs.
 * When your component renders, `useScriptExecutionsFilteredQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScriptExecutionsFilteredQuery({
 *   variables: {
 *      filters: // value for 'filters'
 *   },
 * });
 */
export function useScriptExecutionsFilteredQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables> & ({ variables: ScriptExecutionsFilteredQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>(ScriptExecutionsFilteredDocument, options);
      }
export function useScriptExecutionsFilteredLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>(ScriptExecutionsFilteredDocument, options);
        }
// @ts-ignore
export function useScriptExecutionsFilteredSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>;
export function useScriptExecutionsFilteredSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScriptExecutionsFilteredQuery | undefined, ScriptExecutionsFilteredQueryVariables>;
export function useScriptExecutionsFilteredSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>(ScriptExecutionsFilteredDocument, options);
        }
export type ScriptExecutionsFilteredQueryHookResult = ReturnType<typeof useScriptExecutionsFilteredQuery>;
export type ScriptExecutionsFilteredLazyQueryHookResult = ReturnType<typeof useScriptExecutionsFilteredLazyQuery>;
export type ScriptExecutionsFilteredSuspenseQueryHookResult = ReturnType<typeof useScriptExecutionsFilteredSuspenseQuery>;
export type ScriptExecutionsFilteredQueryResult = ApolloReactCommon.QueryResult<ScriptExecutionsFilteredQuery, ScriptExecutionsFilteredQueryVariables>;
export function refetchScriptExecutionsFilteredQuery(variables: ScriptExecutionsFilteredQueryVariables) {
      return { query: ScriptExecutionsFilteredDocument, variables: variables }
    }
export const VmUsersDocument = gql`
    query VmUsers($machineId: ID!) {
  vmUsers(machineId: $machineId)
}
    `;

/**
 * __useVmUsersQuery__
 *
 * To run a query within a React component, call `useVmUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useVmUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVmUsersQuery({
 *   variables: {
 *      machineId: // value for 'machineId'
 *   },
 * });
 */
export function useVmUsersQuery(baseOptions: ApolloReactHooks.QueryHookOptions<VmUsersQuery, VmUsersQueryVariables> & ({ variables: VmUsersQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<VmUsersQuery, VmUsersQueryVariables>(VmUsersDocument, options);
      }
export function useVmUsersLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<VmUsersQuery, VmUsersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<VmUsersQuery, VmUsersQueryVariables>(VmUsersDocument, options);
        }
// @ts-ignore
export function useVmUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<VmUsersQuery, VmUsersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<VmUsersQuery, VmUsersQueryVariables>;
export function useVmUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<VmUsersQuery, VmUsersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<VmUsersQuery | undefined, VmUsersQueryVariables>;
export function useVmUsersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<VmUsersQuery, VmUsersQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<VmUsersQuery, VmUsersQueryVariables>(VmUsersDocument, options);
        }
export type VmUsersQueryHookResult = ReturnType<typeof useVmUsersQuery>;
export type VmUsersLazyQueryHookResult = ReturnType<typeof useVmUsersLazyQuery>;
export type VmUsersSuspenseQueryHookResult = ReturnType<typeof useVmUsersSuspenseQuery>;
export type VmUsersQueryResult = ApolloReactCommon.QueryResult<VmUsersQuery, VmUsersQueryVariables>;
export function refetchVmUsersQuery(variables: VmUsersQueryVariables) {
      return { query: VmUsersDocument, variables: variables }
    }
export const ScheduledScriptsDocument = gql`
    query ScheduledScripts($filters: ScheduledScriptsFiltersInput) {
  scheduledScripts(filters: $filters) {
    id
    status
    executionType
    scheduledFor
    repeatIntervalMinutes
    maxExecutions
    executionCount
    lastExecutedAt
    scheduleType
    nextExecutionAt
    isActive
    inputValues
    script {
      id
      name
      description
    }
    machine {
      id
      name
      status
    }
    triggeredBy {
      id
      firstName
      lastName
    }
    createdAt
  }
}
    `;

/**
 * __useScheduledScriptsQuery__
 *
 * To run a query within a React component, call `useScheduledScriptsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScheduledScriptsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScheduledScriptsQuery({
 *   variables: {
 *      filters: // value for 'filters'
 *   },
 * });
 */
export function useScheduledScriptsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>(ScheduledScriptsDocument, options);
      }
export function useScheduledScriptsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>(ScheduledScriptsDocument, options);
        }
// @ts-ignore
export function useScheduledScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>;
export function useScheduledScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScheduledScriptsQuery | undefined, ScheduledScriptsQueryVariables>;
export function useScheduledScriptsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>(ScheduledScriptsDocument, options);
        }
export type ScheduledScriptsQueryHookResult = ReturnType<typeof useScheduledScriptsQuery>;
export type ScheduledScriptsLazyQueryHookResult = ReturnType<typeof useScheduledScriptsLazyQuery>;
export type ScheduledScriptsSuspenseQueryHookResult = ReturnType<typeof useScheduledScriptsSuspenseQuery>;
export type ScheduledScriptsQueryResult = ApolloReactCommon.QueryResult<ScheduledScriptsQuery, ScheduledScriptsQueryVariables>;
export function refetchScheduledScriptsQuery(variables?: ScheduledScriptsQueryVariables) {
      return { query: ScheduledScriptsDocument, variables: variables }
    }
export const ScheduledScriptDocument = gql`
    query ScheduledScript($id: ID!) {
  scheduledScript(id: $id) {
    id
    status
    executionType
    scheduledFor
    repeatIntervalMinutes
    maxExecutions
    executionCount
    lastExecutedAt
    scheduleType
    nextExecutionAt
    isActive
    inputValues
    script {
      id
      name
      description
    }
    machine {
      id
      name
      status
    }
    triggeredBy {
      id
      firstName
      lastName
    }
    createdAt
  }
}
    `;

/**
 * __useScheduledScriptQuery__
 *
 * To run a query within a React component, call `useScheduledScriptQuery` and pass it any options that fit your needs.
 * When your component renders, `useScheduledScriptQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScheduledScriptQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useScheduledScriptQuery(baseOptions: ApolloReactHooks.QueryHookOptions<ScheduledScriptQuery, ScheduledScriptQueryVariables> & ({ variables: ScheduledScriptQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ScheduledScriptQuery, ScheduledScriptQueryVariables>(ScheduledScriptDocument, options);
      }
export function useScheduledScriptLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ScheduledScriptQuery, ScheduledScriptQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ScheduledScriptQuery, ScheduledScriptQueryVariables>(ScheduledScriptDocument, options);
        }
// @ts-ignore
export function useScheduledScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptQuery, ScheduledScriptQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScheduledScriptQuery, ScheduledScriptQueryVariables>;
export function useScheduledScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptQuery, ScheduledScriptQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ScheduledScriptQuery | undefined, ScheduledScriptQueryVariables>;
export function useScheduledScriptSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ScheduledScriptQuery, ScheduledScriptQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ScheduledScriptQuery, ScheduledScriptQueryVariables>(ScheduledScriptDocument, options);
        }
export type ScheduledScriptQueryHookResult = ReturnType<typeof useScheduledScriptQuery>;
export type ScheduledScriptLazyQueryHookResult = ReturnType<typeof useScheduledScriptLazyQuery>;
export type ScheduledScriptSuspenseQueryHookResult = ReturnType<typeof useScheduledScriptSuspenseQuery>;
export type ScheduledScriptQueryResult = ApolloReactCommon.QueryResult<ScheduledScriptQuery, ScheduledScriptQueryVariables>;
export function refetchScheduledScriptQuery(variables: ScheduledScriptQueryVariables) {
      return { query: ScheduledScriptDocument, variables: variables }
    }
export const DepartmentNetworkDiagnosticsDocument = gql`
    query DepartmentNetworkDiagnostics($departmentId: String!) {
  departmentNetworkDiagnostics(departmentId: $departmentId) {
    departmentId
    departmentName
    timestamp
    bridge {
      exists
      isUp
      ipAddresses
      attachedInterfaces
      mtu
      state
    }
    dnsmasq {
      isRunning
      pid
      pidMatches
      configPath
      configExists
      leasePath
      leaseFileExists
      logPath
      logExists
      listeningPort
      recentLogLines
    }
    brNetfilter {
      moduleLoaded
      callIptables
      callIp6tables
      callArptables
      persistenceFileExists
    }
    nat {
      ruleExists
      tableExists
      chainExists
      ipForwardingEnabled
      ruleDetails
    }
    recommendations
    manualCommands
  }
}
    `;

/**
 * __useDepartmentNetworkDiagnosticsQuery__
 *
 * To run a query within a React component, call `useDepartmentNetworkDiagnosticsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDepartmentNetworkDiagnosticsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDepartmentNetworkDiagnosticsQuery({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *   },
 * });
 */
export function useDepartmentNetworkDiagnosticsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables> & ({ variables: DepartmentNetworkDiagnosticsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>(DepartmentNetworkDiagnosticsDocument, options);
      }
export function useDepartmentNetworkDiagnosticsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>(DepartmentNetworkDiagnosticsDocument, options);
        }
// @ts-ignore
export function useDepartmentNetworkDiagnosticsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>;
export function useDepartmentNetworkDiagnosticsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<DepartmentNetworkDiagnosticsQuery | undefined, DepartmentNetworkDiagnosticsQueryVariables>;
export function useDepartmentNetworkDiagnosticsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>(DepartmentNetworkDiagnosticsDocument, options);
        }
export type DepartmentNetworkDiagnosticsQueryHookResult = ReturnType<typeof useDepartmentNetworkDiagnosticsQuery>;
export type DepartmentNetworkDiagnosticsLazyQueryHookResult = ReturnType<typeof useDepartmentNetworkDiagnosticsLazyQuery>;
export type DepartmentNetworkDiagnosticsSuspenseQueryHookResult = ReturnType<typeof useDepartmentNetworkDiagnosticsSuspenseQuery>;
export type DepartmentNetworkDiagnosticsQueryResult = ApolloReactCommon.QueryResult<DepartmentNetworkDiagnosticsQuery, DepartmentNetworkDiagnosticsQueryVariables>;
export function refetchDepartmentNetworkDiagnosticsQuery(variables: DepartmentNetworkDiagnosticsQueryVariables) {
      return { query: DepartmentNetworkDiagnosticsDocument, variables: variables }
    }
export const CaptureDepartmentDhcpTrafficDocument = gql`
    query CaptureDepartmentDhcpTraffic($departmentId: String!, $durationSeconds: Int!) {
  captureDepartmentDhcpTraffic(
    departmentId: $departmentId
    durationSeconds: $durationSeconds
  ) {
    bridgeName
    duration
    packets
    summary {
      totalPackets
      discoverPackets
      offerPackets
      requestPackets
      ackPackets
    }
  }
}
    `;

/**
 * __useCaptureDepartmentDhcpTrafficQuery__
 *
 * To run a query within a React component, call `useCaptureDepartmentDhcpTrafficQuery` and pass it any options that fit your needs.
 * When your component renders, `useCaptureDepartmentDhcpTrafficQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCaptureDepartmentDhcpTrafficQuery({
 *   variables: {
 *      departmentId: // value for 'departmentId'
 *      durationSeconds: // value for 'durationSeconds'
 *   },
 * });
 */
export function useCaptureDepartmentDhcpTrafficQuery(baseOptions: ApolloReactHooks.QueryHookOptions<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables> & ({ variables: CaptureDepartmentDhcpTrafficQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>(CaptureDepartmentDhcpTrafficDocument, options);
      }
export function useCaptureDepartmentDhcpTrafficLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>(CaptureDepartmentDhcpTrafficDocument, options);
        }
// @ts-ignore
export function useCaptureDepartmentDhcpTrafficSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>;
export function useCaptureDepartmentDhcpTrafficSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<CaptureDepartmentDhcpTrafficQuery | undefined, CaptureDepartmentDhcpTrafficQueryVariables>;
export function useCaptureDepartmentDhcpTrafficSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>(CaptureDepartmentDhcpTrafficDocument, options);
        }
export type CaptureDepartmentDhcpTrafficQueryHookResult = ReturnType<typeof useCaptureDepartmentDhcpTrafficQuery>;
export type CaptureDepartmentDhcpTrafficLazyQueryHookResult = ReturnType<typeof useCaptureDepartmentDhcpTrafficLazyQuery>;
export type CaptureDepartmentDhcpTrafficSuspenseQueryHookResult = ReturnType<typeof useCaptureDepartmentDhcpTrafficSuspenseQuery>;
export type CaptureDepartmentDhcpTrafficQueryResult = ApolloReactCommon.QueryResult<CaptureDepartmentDhcpTrafficQuery, CaptureDepartmentDhcpTrafficQueryVariables>;
export function refetchCaptureDepartmentDhcpTrafficQuery(variables: CaptureDepartmentDhcpTrafficQueryVariables) {
      return { query: CaptureDepartmentDhcpTrafficDocument, variables: variables }
    }
export const IdentityProvidersDocument = gql`
    query IdentityProviders {
  identityProviders {
    id
    name
    providerType
    status
    enabled
    domain
    host
    port
    useTls
    tlsCa
    tlsInsecureSkipVerify
    baseDn
    bindDn
    hasBindPassword
    userFilter
    groupFilter
    attributes
    lastTestAt
    lastSyncAt
    lastError
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useIdentityProvidersQuery__
 *
 * To run a query within a React component, call `useIdentityProvidersQuery` and pass it any options that fit your needs.
 * When your component renders, `useIdentityProvidersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useIdentityProvidersQuery({
 *   variables: {
 *   },
 * });
 */
export function useIdentityProvidersQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<IdentityProvidersQuery, IdentityProvidersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<IdentityProvidersQuery, IdentityProvidersQueryVariables>(IdentityProvidersDocument, options);
      }
export function useIdentityProvidersLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<IdentityProvidersQuery, IdentityProvidersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<IdentityProvidersQuery, IdentityProvidersQueryVariables>(IdentityProvidersDocument, options);
        }
// @ts-ignore
export function useIdentityProvidersSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<IdentityProvidersQuery, IdentityProvidersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityProvidersQuery, IdentityProvidersQueryVariables>;
export function useIdentityProvidersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityProvidersQuery, IdentityProvidersQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityProvidersQuery | undefined, IdentityProvidersQueryVariables>;
export function useIdentityProvidersSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityProvidersQuery, IdentityProvidersQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<IdentityProvidersQuery, IdentityProvidersQueryVariables>(IdentityProvidersDocument, options);
        }
export type IdentityProvidersQueryHookResult = ReturnType<typeof useIdentityProvidersQuery>;
export type IdentityProvidersLazyQueryHookResult = ReturnType<typeof useIdentityProvidersLazyQuery>;
export type IdentityProvidersSuspenseQueryHookResult = ReturnType<typeof useIdentityProvidersSuspenseQuery>;
export type IdentityProvidersQueryResult = ApolloReactCommon.QueryResult<IdentityProvidersQuery, IdentityProvidersQueryVariables>;
export function refetchIdentityProvidersQuery(variables?: IdentityProvidersQueryVariables) {
      return { query: IdentityProvidersDocument, variables: variables }
    }
export const IdentityProviderDocument = gql`
    query IdentityProvider($id: ID!) {
  identityProvider(id: $id) {
    id
    name
    providerType
    status
    enabled
    domain
    host
    port
    useTls
    tlsCa
    tlsInsecureSkipVerify
    baseDn
    bindDn
    hasBindPassword
    userFilter
    groupFilter
    attributes
    lastTestAt
    lastSyncAt
    lastError
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useIdentityProviderQuery__
 *
 * To run a query within a React component, call `useIdentityProviderQuery` and pass it any options that fit your needs.
 * When your component renders, `useIdentityProviderQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useIdentityProviderQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useIdentityProviderQuery(baseOptions: ApolloReactHooks.QueryHookOptions<IdentityProviderQuery, IdentityProviderQueryVariables> & ({ variables: IdentityProviderQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<IdentityProviderQuery, IdentityProviderQueryVariables>(IdentityProviderDocument, options);
      }
export function useIdentityProviderLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<IdentityProviderQuery, IdentityProviderQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<IdentityProviderQuery, IdentityProviderQueryVariables>(IdentityProviderDocument, options);
        }
// @ts-ignore
export function useIdentityProviderSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<IdentityProviderQuery, IdentityProviderQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityProviderQuery, IdentityProviderQueryVariables>;
export function useIdentityProviderSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityProviderQuery, IdentityProviderQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityProviderQuery | undefined, IdentityProviderQueryVariables>;
export function useIdentityProviderSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityProviderQuery, IdentityProviderQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<IdentityProviderQuery, IdentityProviderQueryVariables>(IdentityProviderDocument, options);
        }
export type IdentityProviderQueryHookResult = ReturnType<typeof useIdentityProviderQuery>;
export type IdentityProviderLazyQueryHookResult = ReturnType<typeof useIdentityProviderLazyQuery>;
export type IdentityProviderSuspenseQueryHookResult = ReturnType<typeof useIdentityProviderSuspenseQuery>;
export type IdentityProviderQueryResult = ApolloReactCommon.QueryResult<IdentityProviderQuery, IdentityProviderQueryVariables>;
export function refetchIdentityProviderQuery(variables: IdentityProviderQueryVariables) {
      return { query: IdentityProviderDocument, variables: variables }
    }
export const IdentitySyncRunsDocument = gql`
    query IdentitySyncRuns($providerId: ID!) {
  identitySyncRuns(providerId: $providerId) {
    id
    providerId
    status
    startedAt
    finishedAt
    usersCreated
    usersUpdated
    usersDisabled
    groupsSeen
    message
    error
  }
}
    `;

/**
 * __useIdentitySyncRunsQuery__
 *
 * To run a query within a React component, call `useIdentitySyncRunsQuery` and pass it any options that fit your needs.
 * When your component renders, `useIdentitySyncRunsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useIdentitySyncRunsQuery({
 *   variables: {
 *      providerId: // value for 'providerId'
 *   },
 * });
 */
export function useIdentitySyncRunsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables> & ({ variables: IdentitySyncRunsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>(IdentitySyncRunsDocument, options);
      }
export function useIdentitySyncRunsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>(IdentitySyncRunsDocument, options);
        }
// @ts-ignore
export function useIdentitySyncRunsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>;
export function useIdentitySyncRunsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentitySyncRunsQuery | undefined, IdentitySyncRunsQueryVariables>;
export function useIdentitySyncRunsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>(IdentitySyncRunsDocument, options);
        }
export type IdentitySyncRunsQueryHookResult = ReturnType<typeof useIdentitySyncRunsQuery>;
export type IdentitySyncRunsLazyQueryHookResult = ReturnType<typeof useIdentitySyncRunsLazyQuery>;
export type IdentitySyncRunsSuspenseQueryHookResult = ReturnType<typeof useIdentitySyncRunsSuspenseQuery>;
export type IdentitySyncRunsQueryResult = ApolloReactCommon.QueryResult<IdentitySyncRunsQuery, IdentitySyncRunsQueryVariables>;
export function refetchIdentitySyncRunsQuery(variables: IdentitySyncRunsQueryVariables) {
      return { query: IdentitySyncRunsDocument, variables: variables }
    }
export const IdentityGroupRoleMappingsDocument = gql`
    query IdentityGroupRoleMappings($providerId: ID!) {
  identityGroupRoleMappings(providerId: $providerId) {
    id
    providerId
    groupDn
    groupName
    role
    createdAt
    updatedAt
  }
}
    `;

/**
 * __useIdentityGroupRoleMappingsQuery__
 *
 * To run a query within a React component, call `useIdentityGroupRoleMappingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useIdentityGroupRoleMappingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useIdentityGroupRoleMappingsQuery({
 *   variables: {
 *      providerId: // value for 'providerId'
 *   },
 * });
 */
export function useIdentityGroupRoleMappingsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables> & ({ variables: IdentityGroupRoleMappingsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>(IdentityGroupRoleMappingsDocument, options);
      }
export function useIdentityGroupRoleMappingsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>(IdentityGroupRoleMappingsDocument, options);
        }
// @ts-ignore
export function useIdentityGroupRoleMappingsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>;
export function useIdentityGroupRoleMappingsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<IdentityGroupRoleMappingsQuery | undefined, IdentityGroupRoleMappingsQueryVariables>;
export function useIdentityGroupRoleMappingsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>(IdentityGroupRoleMappingsDocument, options);
        }
export type IdentityGroupRoleMappingsQueryHookResult = ReturnType<typeof useIdentityGroupRoleMappingsQuery>;
export type IdentityGroupRoleMappingsLazyQueryHookResult = ReturnType<typeof useIdentityGroupRoleMappingsLazyQuery>;
export type IdentityGroupRoleMappingsSuspenseQueryHookResult = ReturnType<typeof useIdentityGroupRoleMappingsSuspenseQuery>;
export type IdentityGroupRoleMappingsQueryResult = ApolloReactCommon.QueryResult<IdentityGroupRoleMappingsQuery, IdentityGroupRoleMappingsQueryVariables>;
export function refetchIdentityGroupRoleMappingsQuery(variables: IdentityGroupRoleMappingsQueryVariables) {
      return { query: IdentityGroupRoleMappingsDocument, variables: variables }
    }
export const PermissionRegistryDocument = gql`
    query PermissionRegistry {
  permissionRegistry {
    resources {
      key
      label
      group
      scoped
      verbs
    }
    groups {
      key
      members
    }
  }
}
    `;

/**
 * __usePermissionRegistryQuery__
 *
 * To run a query within a React component, call `usePermissionRegistryQuery` and pass it any options that fit your needs.
 * When your component renders, `usePermissionRegistryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePermissionRegistryQuery({
 *   variables: {
 *   },
 * });
 */
export function usePermissionRegistryQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<PermissionRegistryQuery, PermissionRegistryQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<PermissionRegistryQuery, PermissionRegistryQueryVariables>(PermissionRegistryDocument, options);
      }
export function usePermissionRegistryLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<PermissionRegistryQuery, PermissionRegistryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<PermissionRegistryQuery, PermissionRegistryQueryVariables>(PermissionRegistryDocument, options);
        }
// @ts-ignore
export function usePermissionRegistrySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<PermissionRegistryQuery, PermissionRegistryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PermissionRegistryQuery, PermissionRegistryQueryVariables>;
export function usePermissionRegistrySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PermissionRegistryQuery, PermissionRegistryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PermissionRegistryQuery | undefined, PermissionRegistryQueryVariables>;
export function usePermissionRegistrySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PermissionRegistryQuery, PermissionRegistryQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<PermissionRegistryQuery, PermissionRegistryQueryVariables>(PermissionRegistryDocument, options);
        }
export type PermissionRegistryQueryHookResult = ReturnType<typeof usePermissionRegistryQuery>;
export type PermissionRegistryLazyQueryHookResult = ReturnType<typeof usePermissionRegistryLazyQuery>;
export type PermissionRegistrySuspenseQueryHookResult = ReturnType<typeof usePermissionRegistrySuspenseQuery>;
export type PermissionRegistryQueryResult = ApolloReactCommon.QueryResult<PermissionRegistryQuery, PermissionRegistryQueryVariables>;
export function refetchPermissionRegistryQuery(variables?: PermissionRegistryQueryVariables) {
      return { query: PermissionRegistryDocument, variables: variables }
    }
export const RolesDocument = gql`
    query Roles {
  roles {
    id
    key
    name
    description
    isSystem
    priority
    userCount
    permissions {
      permission
      scope
    }
  }
}
    `;

/**
 * __useRolesQuery__
 *
 * To run a query within a React component, call `useRolesQuery` and pass it any options that fit your needs.
 * When your component renders, `useRolesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRolesQuery({
 *   variables: {
 *   },
 * });
 */
export function useRolesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<RolesQuery, RolesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<RolesQuery, RolesQueryVariables>(RolesDocument, options);
      }
export function useRolesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<RolesQuery, RolesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<RolesQuery, RolesQueryVariables>(RolesDocument, options);
        }
// @ts-ignore
export function useRolesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<RolesQuery, RolesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<RolesQuery, RolesQueryVariables>;
export function useRolesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<RolesQuery, RolesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<RolesQuery | undefined, RolesQueryVariables>;
export function useRolesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<RolesQuery, RolesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<RolesQuery, RolesQueryVariables>(RolesDocument, options);
        }
export type RolesQueryHookResult = ReturnType<typeof useRolesQuery>;
export type RolesLazyQueryHookResult = ReturnType<typeof useRolesLazyQuery>;
export type RolesSuspenseQueryHookResult = ReturnType<typeof useRolesSuspenseQuery>;
export type RolesQueryResult = ApolloReactCommon.QueryResult<RolesQuery, RolesQueryVariables>;
export function refetchRolesQuery(variables?: RolesQueryVariables) {
      return { query: RolesDocument, variables: variables }
    }
export const UserPermissionOverridesDocument = gql`
    query UserPermissionOverrides($userId: String!) {
  userPermissionOverrides(userId: $userId) {
    id
    userId
    permission
    scope
    effect
  }
}
    `;

/**
 * __useUserPermissionOverridesQuery__
 *
 * To run a query within a React component, call `useUserPermissionOverridesQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserPermissionOverridesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserPermissionOverridesQuery({
 *   variables: {
 *      userId: // value for 'userId'
 *   },
 * });
 */
export function useUserPermissionOverridesQuery(baseOptions: ApolloReactHooks.QueryHookOptions<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables> & ({ variables: UserPermissionOverridesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>(UserPermissionOverridesDocument, options);
      }
export function useUserPermissionOverridesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>(UserPermissionOverridesDocument, options);
        }
// @ts-ignore
export function useUserPermissionOverridesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>;
export function useUserPermissionOverridesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<UserPermissionOverridesQuery | undefined, UserPermissionOverridesQueryVariables>;
export function useUserPermissionOverridesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>(UserPermissionOverridesDocument, options);
        }
export type UserPermissionOverridesQueryHookResult = ReturnType<typeof useUserPermissionOverridesQuery>;
export type UserPermissionOverridesLazyQueryHookResult = ReturnType<typeof useUserPermissionOverridesLazyQuery>;
export type UserPermissionOverridesSuspenseQueryHookResult = ReturnType<typeof useUserPermissionOverridesSuspenseQuery>;
export type UserPermissionOverridesQueryResult = ApolloReactCommon.QueryResult<UserPermissionOverridesQuery, UserPermissionOverridesQueryVariables>;
export function refetchUserPermissionOverridesQuery(variables: UserPermissionOverridesQueryVariables) {
      return { query: UserPermissionOverridesDocument, variables: variables }
    }
export const MyPermissionsDocument = gql`
    query MyPermissions {
  myPermissions {
    allowedResources
    grants {
      permission
      scope
    }
  }
}
    `;

/**
 * __useMyPermissionsQuery__
 *
 * To run a query within a React component, call `useMyPermissionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useMyPermissionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMyPermissionsQuery({
 *   variables: {
 *   },
 * });
 */
export function useMyPermissionsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<MyPermissionsQuery, MyPermissionsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<MyPermissionsQuery, MyPermissionsQueryVariables>(MyPermissionsDocument, options);
      }
export function useMyPermissionsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<MyPermissionsQuery, MyPermissionsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<MyPermissionsQuery, MyPermissionsQueryVariables>(MyPermissionsDocument, options);
        }
// @ts-ignore
export function useMyPermissionsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<MyPermissionsQuery, MyPermissionsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MyPermissionsQuery, MyPermissionsQueryVariables>;
export function useMyPermissionsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MyPermissionsQuery, MyPermissionsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<MyPermissionsQuery | undefined, MyPermissionsQueryVariables>;
export function useMyPermissionsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<MyPermissionsQuery, MyPermissionsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<MyPermissionsQuery, MyPermissionsQueryVariables>(MyPermissionsDocument, options);
        }
export type MyPermissionsQueryHookResult = ReturnType<typeof useMyPermissionsQuery>;
export type MyPermissionsLazyQueryHookResult = ReturnType<typeof useMyPermissionsLazyQuery>;
export type MyPermissionsSuspenseQueryHookResult = ReturnType<typeof useMyPermissionsSuspenseQuery>;
export type MyPermissionsQueryResult = ApolloReactCommon.QueryResult<MyPermissionsQuery, MyPermissionsQueryVariables>;
export function refetchMyPermissionsQuery(variables?: MyPermissionsQueryVariables) {
      return { query: MyPermissionsDocument, variables: variables }
    }
export const ActiveMigrationsDocument = gql`
    query ActiveMigrations {
  activeMigrations {
    id
    name
    status
  }
}
    `;

/**
 * __useActiveMigrationsQuery__
 *
 * To run a query within a React component, call `useActiveMigrationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useActiveMigrationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useActiveMigrationsQuery({
 *   variables: {
 *   },
 * });
 */
export function useActiveMigrationsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>(ActiveMigrationsDocument, options);
      }
export function useActiveMigrationsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>(ActiveMigrationsDocument, options);
        }
// @ts-ignore
export function useActiveMigrationsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>;
export function useActiveMigrationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<ActiveMigrationsQuery | undefined, ActiveMigrationsQueryVariables>;
export function useActiveMigrationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>(ActiveMigrationsDocument, options);
        }
export type ActiveMigrationsQueryHookResult = ReturnType<typeof useActiveMigrationsQuery>;
export type ActiveMigrationsLazyQueryHookResult = ReturnType<typeof useActiveMigrationsLazyQuery>;
export type ActiveMigrationsSuspenseQueryHookResult = ReturnType<typeof useActiveMigrationsSuspenseQuery>;
export type ActiveMigrationsQueryResult = ApolloReactCommon.QueryResult<ActiveMigrationsQuery, ActiveMigrationsQueryVariables>;
export function refetchActiveMigrationsQuery(variables?: ActiveMigrationsQueryVariables) {
      return { query: ActiveMigrationsDocument, variables: variables }
    }
export const BackupsDocument = gql`
    query backups($vmId: String!) {
  backups(vmId: $vmId) {
    success
    message
    backups {
      id
      backupId
      vmId
      type
      status
      disks {
        sourcePath
        backupPath
        originalSize
        backupSize
        format
      }
      totalSize
      totalOriginalSize
      compression
      description
      tags
      parentBackupId
      errorMessage
      progressPercent
      durationMs
      createdAt
      completedAt
    }
  }
}
    `;

/**
 * __useBackupsQuery__
 *
 * To run a query within a React component, call `useBackupsQuery` and pass it any options that fit your needs.
 * When your component renders, `useBackupsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useBackupsQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useBackupsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<BackupsQuery, BackupsQueryVariables> & ({ variables: BackupsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<BackupsQuery, BackupsQueryVariables>(BackupsDocument, options);
      }
export function useBackupsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<BackupsQuery, BackupsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<BackupsQuery, BackupsQueryVariables>(BackupsDocument, options);
        }
// @ts-ignore
export function useBackupsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<BackupsQuery, BackupsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<BackupsQuery, BackupsQueryVariables>;
export function useBackupsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<BackupsQuery, BackupsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<BackupsQuery | undefined, BackupsQueryVariables>;
export function useBackupsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<BackupsQuery, BackupsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<BackupsQuery, BackupsQueryVariables>(BackupsDocument, options);
        }
export type BackupsQueryHookResult = ReturnType<typeof useBackupsQuery>;
export type BackupsLazyQueryHookResult = ReturnType<typeof useBackupsLazyQuery>;
export type BackupsSuspenseQueryHookResult = ReturnType<typeof useBackupsSuspenseQuery>;
export type BackupsQueryResult = ApolloReactCommon.QueryResult<BackupsQuery, BackupsQueryVariables>;
export function refetchBackupsQuery(variables: BackupsQueryVariables) {
      return { query: BackupsDocument, variables: variables }
    }
export const BackupSchedulesDocument = gql`
    query backupSchedules($vmId: String) {
  backupSchedules(vmId: $vmId) {
    success
    message
    schedules {
      id
      scheduleId
      vmId
      type
      cronExpression
      retentionCount
      destinationDir
      compression
      enabled
      label
      lastRunAt
      nextRunAt
      lastBackupId
      createdAt
      updatedAt
    }
  }
}
    `;

/**
 * __useBackupSchedulesQuery__
 *
 * To run a query within a React component, call `useBackupSchedulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useBackupSchedulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useBackupSchedulesQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useBackupSchedulesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<BackupSchedulesQuery, BackupSchedulesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<BackupSchedulesQuery, BackupSchedulesQueryVariables>(BackupSchedulesDocument, options);
      }
export function useBackupSchedulesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<BackupSchedulesQuery, BackupSchedulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<BackupSchedulesQuery, BackupSchedulesQueryVariables>(BackupSchedulesDocument, options);
        }
// @ts-ignore
export function useBackupSchedulesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<BackupSchedulesQuery, BackupSchedulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<BackupSchedulesQuery, BackupSchedulesQueryVariables>;
export function useBackupSchedulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<BackupSchedulesQuery, BackupSchedulesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<BackupSchedulesQuery | undefined, BackupSchedulesQueryVariables>;
export function useBackupSchedulesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<BackupSchedulesQuery, BackupSchedulesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<BackupSchedulesQuery, BackupSchedulesQueryVariables>(BackupSchedulesDocument, options);
        }
export type BackupSchedulesQueryHookResult = ReturnType<typeof useBackupSchedulesQuery>;
export type BackupSchedulesLazyQueryHookResult = ReturnType<typeof useBackupSchedulesLazyQuery>;
export type BackupSchedulesSuspenseQueryHookResult = ReturnType<typeof useBackupSchedulesSuspenseQuery>;
export type BackupSchedulesQueryResult = ApolloReactCommon.QueryResult<BackupSchedulesQuery, BackupSchedulesQueryVariables>;
export function refetchBackupSchedulesQuery(variables?: BackupSchedulesQueryVariables) {
      return { query: BackupSchedulesDocument, variables: variables }
    }
export const PendingNodesDocument = gql`
    query PendingNodes {
  pendingNodes {
    id
    name
    role
    address
    fingerprint
    pairingCode
    createdAt
  }
}
    `;

/**
 * __usePendingNodesQuery__
 *
 * To run a query within a React component, call `usePendingNodesQuery` and pass it any options that fit your needs.
 * When your component renders, `usePendingNodesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePendingNodesQuery({
 *   variables: {
 *   },
 * });
 */
export function usePendingNodesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<PendingNodesQuery, PendingNodesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<PendingNodesQuery, PendingNodesQueryVariables>(PendingNodesDocument, options);
      }
export function usePendingNodesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<PendingNodesQuery, PendingNodesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<PendingNodesQuery, PendingNodesQueryVariables>(PendingNodesDocument, options);
        }
// @ts-ignore
export function usePendingNodesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<PendingNodesQuery, PendingNodesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PendingNodesQuery, PendingNodesQueryVariables>;
export function usePendingNodesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PendingNodesQuery, PendingNodesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PendingNodesQuery | undefined, PendingNodesQueryVariables>;
export function usePendingNodesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PendingNodesQuery, PendingNodesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<PendingNodesQuery, PendingNodesQueryVariables>(PendingNodesDocument, options);
        }
export type PendingNodesQueryHookResult = ReturnType<typeof usePendingNodesQuery>;
export type PendingNodesLazyQueryHookResult = ReturnType<typeof usePendingNodesLazyQuery>;
export type PendingNodesSuspenseQueryHookResult = ReturnType<typeof usePendingNodesSuspenseQuery>;
export type PendingNodesQueryResult = ApolloReactCommon.QueryResult<PendingNodesQuery, PendingNodesQueryVariables>;
export function refetchPendingNodesQuery(variables?: PendingNodesQueryVariables) {
      return { query: PendingNodesDocument, variables: variables }
    }
export const PackagesDocument = gql`
    query Packages {
  packages {
    id
    name
    version
    displayName
    description
    author
    license
    isBuiltin
    isEnabled
    capabilities
    installedAt
    updatedAt
    checkers {
      id
      name
      type
      dataNeeds
      isEnabled
    }
  }
}
    `;

/**
 * __usePackagesQuery__
 *
 * To run a query within a React component, call `usePackagesQuery` and pass it any options that fit your needs.
 * When your component renders, `usePackagesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePackagesQuery({
 *   variables: {
 *   },
 * });
 */
export function usePackagesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<PackagesQuery, PackagesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<PackagesQuery, PackagesQueryVariables>(PackagesDocument, options);
      }
export function usePackagesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<PackagesQuery, PackagesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<PackagesQuery, PackagesQueryVariables>(PackagesDocument, options);
        }
// @ts-ignore
export function usePackagesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<PackagesQuery, PackagesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackagesQuery, PackagesQueryVariables>;
export function usePackagesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackagesQuery, PackagesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackagesQuery | undefined, PackagesQueryVariables>;
export function usePackagesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackagesQuery, PackagesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<PackagesQuery, PackagesQueryVariables>(PackagesDocument, options);
        }
export type PackagesQueryHookResult = ReturnType<typeof usePackagesQuery>;
export type PackagesLazyQueryHookResult = ReturnType<typeof usePackagesLazyQuery>;
export type PackagesSuspenseQueryHookResult = ReturnType<typeof usePackagesSuspenseQuery>;
export type PackagesQueryResult = ApolloReactCommon.QueryResult<PackagesQuery, PackagesQueryVariables>;
export function refetchPackagesQuery(variables?: PackagesQueryVariables) {
      return { query: PackagesDocument, variables: variables }
    }
export const PackageDocument = gql`
    query Package($name: String!) {
  package(name: $name) {
    id
    name
    version
    displayName
    description
    author
    license
    isBuiltin
    isEnabled
    capabilities
    installedAt
    updatedAt
    checkers {
      id
      name
      type
      dataNeeds
      isEnabled
    }
  }
}
    `;

/**
 * __usePackageQuery__
 *
 * To run a query within a React component, call `usePackageQuery` and pass it any options that fit your needs.
 * When your component renders, `usePackageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePackageQuery({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function usePackageQuery(baseOptions: ApolloReactHooks.QueryHookOptions<PackageQuery, PackageQueryVariables> & ({ variables: PackageQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<PackageQuery, PackageQueryVariables>(PackageDocument, options);
      }
export function usePackageLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<PackageQuery, PackageQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<PackageQuery, PackageQueryVariables>(PackageDocument, options);
        }
// @ts-ignore
export function usePackageSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<PackageQuery, PackageQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackageQuery, PackageQueryVariables>;
export function usePackageSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackageQuery, PackageQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackageQuery | undefined, PackageQueryVariables>;
export function usePackageSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackageQuery, PackageQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<PackageQuery, PackageQueryVariables>(PackageDocument, options);
        }
export type PackageQueryHookResult = ReturnType<typeof usePackageQuery>;
export type PackageLazyQueryHookResult = ReturnType<typeof usePackageLazyQuery>;
export type PackageSuspenseQueryHookResult = ReturnType<typeof usePackageSuspenseQuery>;
export type PackageQueryResult = ApolloReactCommon.QueryResult<PackageQuery, PackageQueryVariables>;
export function refetchPackageQuery(variables: PackageQueryVariables) {
      return { query: PackageDocument, variables: variables }
    }
export const PackageStatusesDocument = gql`
    query PackageStatuses {
  packageStatuses {
    name
    version
    isLoaded
    isEnabled
    isBuiltin
    checkerCount
    lastError
  }
}
    `;

/**
 * __usePackageStatusesQuery__
 *
 * To run a query within a React component, call `usePackageStatusesQuery` and pass it any options that fit your needs.
 * When your component renders, `usePackageStatusesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePackageStatusesQuery({
 *   variables: {
 *   },
 * });
 */
export function usePackageStatusesQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<PackageStatusesQuery, PackageStatusesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<PackageStatusesQuery, PackageStatusesQueryVariables>(PackageStatusesDocument, options);
      }
export function usePackageStatusesLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<PackageStatusesQuery, PackageStatusesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<PackageStatusesQuery, PackageStatusesQueryVariables>(PackageStatusesDocument, options);
        }
// @ts-ignore
export function usePackageStatusesSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<PackageStatusesQuery, PackageStatusesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackageStatusesQuery, PackageStatusesQueryVariables>;
export function usePackageStatusesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackageStatusesQuery, PackageStatusesQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<PackageStatusesQuery | undefined, PackageStatusesQueryVariables>;
export function usePackageStatusesSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<PackageStatusesQuery, PackageStatusesQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<PackageStatusesQuery, PackageStatusesQueryVariables>(PackageStatusesDocument, options);
        }
export type PackageStatusesQueryHookResult = ReturnType<typeof usePackageStatusesQuery>;
export type PackageStatusesLazyQueryHookResult = ReturnType<typeof usePackageStatusesLazyQuery>;
export type PackageStatusesSuspenseQueryHookResult = ReturnType<typeof usePackageStatusesSuspenseQuery>;
export type PackageStatusesQueryResult = ApolloReactCommon.QueryResult<PackageStatusesQuery, PackageStatusesQueryVariables>;
export function refetchPackageStatusesQuery(variables?: PackageStatusesQueryVariables) {
      return { query: PackageStatusesDocument, variables: variables }
    }
export const GetNodeInventoryDocument = gql`
    query GetNodeInventory {
  nodeInventorySummary {
    totalNodes
    onlineNodes
    staleNodes
    totalCores
    totalRam
    totalDisks
  }
  nodes {
    id
    name
    role
    status
    currentRaid
    nextRaid
    maintenanceMode
    health
    cores
    ram
    availableCores
    availableRamGB
    machineCount
    runningMachineCount
    diskCount
    healthyDiskCount
    updatedAt
    disks {
      id
      path
      status
      updatedAt
    }
  }
}
    `;

/**
 * __useGetNodeInventoryQuery__
 *
 * To run a query within a React component, call `useGetNodeInventoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetNodeInventoryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetNodeInventoryQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetNodeInventoryQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>(GetNodeInventoryDocument, options);
      }
export function useGetNodeInventoryLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>(GetNodeInventoryDocument, options);
        }
// @ts-ignore
export function useGetNodeInventorySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>;
export function useGetNodeInventorySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetNodeInventoryQuery | undefined, GetNodeInventoryQueryVariables>;
export function useGetNodeInventorySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>(GetNodeInventoryDocument, options);
        }
export type GetNodeInventoryQueryHookResult = ReturnType<typeof useGetNodeInventoryQuery>;
export type GetNodeInventoryLazyQueryHookResult = ReturnType<typeof useGetNodeInventoryLazyQuery>;
export type GetNodeInventorySuspenseQueryHookResult = ReturnType<typeof useGetNodeInventorySuspenseQuery>;
export type GetNodeInventoryQueryResult = ApolloReactCommon.QueryResult<GetNodeInventoryQuery, GetNodeInventoryQueryVariables>;
export function refetchGetNodeInventoryQuery(variables?: GetNodeInventoryQueryVariables) {
      return { query: GetNodeInventoryDocument, variables: variables }
    }
export const VmDetailedInfoDocument = gql`
    query vmDetailedInfo($id: String!) {
  machine(id: $id) {
    id
    name
    status
    setupComplete
    nodeId
    userId
    templateId
    createdAt
    configuration
    localIP
    publicIP
    department {
      id
      name
    }
    template {
      id
      name
      description
      cores
      ram
      storage
    }
    user {
      id
      email
      firstName
      lastName
      role
    }
  }
}
    `;

/**
 * __useVmDetailedInfoQuery__
 *
 * To run a query within a React component, call `useVmDetailedInfoQuery` and pass it any options that fit your needs.
 * When your component renders, `useVmDetailedInfoQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVmDetailedInfoQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVmDetailedInfoQuery(baseOptions: ApolloReactHooks.QueryHookOptions<VmDetailedInfoQuery, VmDetailedInfoQueryVariables> & ({ variables: VmDetailedInfoQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>(VmDetailedInfoDocument, options);
      }
export function useVmDetailedInfoLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>(VmDetailedInfoDocument, options);
        }
// @ts-ignore
export function useVmDetailedInfoSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>;
export function useVmDetailedInfoSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<VmDetailedInfoQuery | undefined, VmDetailedInfoQueryVariables>;
export function useVmDetailedInfoSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>(VmDetailedInfoDocument, options);
        }
export type VmDetailedInfoQueryHookResult = ReturnType<typeof useVmDetailedInfoQuery>;
export type VmDetailedInfoLazyQueryHookResult = ReturnType<typeof useVmDetailedInfoLazyQuery>;
export type VmDetailedInfoSuspenseQueryHookResult = ReturnType<typeof useVmDetailedInfoSuspenseQuery>;
export type VmDetailedInfoQueryResult = ApolloReactCommon.QueryResult<VmDetailedInfoQuery, VmDetailedInfoQueryVariables>;
export function refetchVmDetailedInfoQuery(variables: VmDetailedInfoQueryVariables) {
      return { query: VmDetailedInfoDocument, variables: variables }
    }
export const GetVmHealthStatusDocument = gql`
    query GetVMHealthStatus($vmId: ID!) {
  getVMHealthStatus(vmId: $vmId) {
    vmId
    overallScore
    success
    timestamp
    error
    checks {
      checkName
      message
      details
      severity
      timestamp
    }
  }
}
    `;

/**
 * __useGetVmHealthStatusQuery__
 *
 * To run a query within a React component, call `useGetVmHealthStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVmHealthStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVmHealthStatusQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *   },
 * });
 */
export function useGetVmHealthStatusQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables> & ({ variables: GetVmHealthStatusQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>(GetVmHealthStatusDocument, options);
      }
export function useGetVmHealthStatusLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>(GetVmHealthStatusDocument, options);
        }
// @ts-ignore
export function useGetVmHealthStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>;
export function useGetVmHealthStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmHealthStatusQuery | undefined, GetVmHealthStatusQueryVariables>;
export function useGetVmHealthStatusSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>(GetVmHealthStatusDocument, options);
        }
export type GetVmHealthStatusQueryHookResult = ReturnType<typeof useGetVmHealthStatusQuery>;
export type GetVmHealthStatusLazyQueryHookResult = ReturnType<typeof useGetVmHealthStatusLazyQuery>;
export type GetVmHealthStatusSuspenseQueryHookResult = ReturnType<typeof useGetVmHealthStatusSuspenseQuery>;
export type GetVmHealthStatusQueryResult = ApolloReactCommon.QueryResult<GetVmHealthStatusQuery, GetVmHealthStatusQueryVariables>;
export function refetchGetVmHealthStatusQuery(variables: GetVmHealthStatusQueryVariables) {
      return { query: GetVmHealthStatusDocument, variables: variables }
    }
export const GetVmRecommendationsDocument = gql`
    query getVMRecommendations($vmId: ID!, $filter: RecommendationFilterInput, $refresh: Boolean) {
  getVMRecommendations(vmId: $vmId, filter: $filter, refresh: $refresh) {
    id
    machineId
    snapshotId
    type
    text
    actionText
    data
    createdAt
  }
}
    `;

/**
 * __useGetVmRecommendationsQuery__
 *
 * To run a query within a React component, call `useGetVmRecommendationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVmRecommendationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVmRecommendationsQuery({
 *   variables: {
 *      vmId: // value for 'vmId'
 *      filter: // value for 'filter'
 *      refresh: // value for 'refresh'
 *   },
 * });
 */
export function useGetVmRecommendationsQuery(baseOptions: ApolloReactHooks.QueryHookOptions<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables> & ({ variables: GetVmRecommendationsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>(GetVmRecommendationsDocument, options);
      }
export function useGetVmRecommendationsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>(GetVmRecommendationsDocument, options);
        }
// @ts-ignore
export function useGetVmRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>;
export function useGetVmRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetVmRecommendationsQuery | undefined, GetVmRecommendationsQueryVariables>;
export function useGetVmRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>(GetVmRecommendationsDocument, options);
        }
export type GetVmRecommendationsQueryHookResult = ReturnType<typeof useGetVmRecommendationsQuery>;
export type GetVmRecommendationsLazyQueryHookResult = ReturnType<typeof useGetVmRecommendationsLazyQuery>;
export type GetVmRecommendationsSuspenseQueryHookResult = ReturnType<typeof useGetVmRecommendationsSuspenseQuery>;
export type GetVmRecommendationsQueryResult = ApolloReactCommon.QueryResult<GetVmRecommendationsQuery, GetVmRecommendationsQueryVariables>;
export function refetchGetVmRecommendationsQuery(variables: GetVmRecommendationsQueryVariables) {
      return { query: GetVmRecommendationsDocument, variables: variables }
    }
export const GetPendingRecommendationCountDocument = gql`
    query getPendingRecommendationCount {
  pendingRecommendationCount
}
    `;

/**
 * __useGetPendingRecommendationCountQuery__
 *
 * To run a query within a React component, call `useGetPendingRecommendationCountQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPendingRecommendationCountQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetPendingRecommendationCountQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetPendingRecommendationCountQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>(GetPendingRecommendationCountDocument, options);
      }
export function useGetPendingRecommendationCountLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>(GetPendingRecommendationCountDocument, options);
        }
// @ts-ignore
export function useGetPendingRecommendationCountSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>;
export function useGetPendingRecommendationCountSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GetPendingRecommendationCountQuery | undefined, GetPendingRecommendationCountQueryVariables>;
export function useGetPendingRecommendationCountSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>(GetPendingRecommendationCountDocument, options);
        }
export type GetPendingRecommendationCountQueryHookResult = ReturnType<typeof useGetPendingRecommendationCountQuery>;
export type GetPendingRecommendationCountLazyQueryHookResult = ReturnType<typeof useGetPendingRecommendationCountLazyQuery>;
export type GetPendingRecommendationCountSuspenseQueryHookResult = ReturnType<typeof useGetPendingRecommendationCountSuspenseQuery>;
export type GetPendingRecommendationCountQueryResult = ApolloReactCommon.QueryResult<GetPendingRecommendationCountQuery, GetPendingRecommendationCountQueryVariables>;
export function refetchGetPendingRecommendationCountQuery(variables?: GetPendingRecommendationCountQueryVariables) {
      return { query: GetPendingRecommendationCountDocument, variables: variables }
    }
export const GlobalPendingRecommendationsDocument = gql`
    query globalPendingRecommendations($limit: Int) {
  globalPendingRecommendations(limit: $limit) {
    id
    machineId
    machineName
    type
    text
    actionText
    severity
    data
    createdAt
  }
}
    `;

/**
 * __useGlobalPendingRecommendationsQuery__
 *
 * To run a query within a React component, call `useGlobalPendingRecommendationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGlobalPendingRecommendationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGlobalPendingRecommendationsQuery({
 *   variables: {
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useGlobalPendingRecommendationsQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>(GlobalPendingRecommendationsDocument, options);
      }
export function useGlobalPendingRecommendationsLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>(GlobalPendingRecommendationsDocument, options);
        }
// @ts-ignore
export function useGlobalPendingRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>;
export function useGlobalPendingRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<GlobalPendingRecommendationsQuery | undefined, GlobalPendingRecommendationsQueryVariables>;
export function useGlobalPendingRecommendationsSuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>(GlobalPendingRecommendationsDocument, options);
        }
export type GlobalPendingRecommendationsQueryHookResult = ReturnType<typeof useGlobalPendingRecommendationsQuery>;
export type GlobalPendingRecommendationsLazyQueryHookResult = ReturnType<typeof useGlobalPendingRecommendationsLazyQuery>;
export type GlobalPendingRecommendationsSuspenseQueryHookResult = ReturnType<typeof useGlobalPendingRecommendationsSuspenseQuery>;
export type GlobalPendingRecommendationsQueryResult = ApolloReactCommon.QueryResult<GlobalPendingRecommendationsQuery, GlobalPendingRecommendationsQueryVariables>;
export function refetchGlobalPendingRecommendationsQuery(variables?: GlobalPendingRecommendationsQueryVariables) {
      return { query: GlobalPendingRecommendationsDocument, variables: variables }
    }
export const FleetRecommendationsSummaryDocument = gql`
    query FleetRecommendationsSummary {
  fleetRecommendationsSummary {
    totalPending
    criticalCount
    highCount
    mediumCount
    lowCount
    reclaimableRamGB
    reclaimableCores
    reclaimableDiskGB
    unusedAppsCount
    idleVmsCount
    affectedVmCount
  }
}
    `;

/**
 * __useFleetRecommendationsSummaryQuery__
 *
 * To run a query within a React component, call `useFleetRecommendationsSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useFleetRecommendationsSummaryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useFleetRecommendationsSummaryQuery({
 *   variables: {
 *   },
 * });
 */
export function useFleetRecommendationsSummaryQuery(baseOptions?: ApolloReactHooks.QueryHookOptions<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return ApolloReactHooks.useQuery<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>(FleetRecommendationsSummaryDocument, options);
      }
export function useFleetRecommendationsSummaryLazyQuery(baseOptions?: ApolloReactHooks.LazyQueryHookOptions<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useLazyQuery<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>(FleetRecommendationsSummaryDocument, options);
        }
// @ts-ignore
export function useFleetRecommendationsSummarySuspenseQuery(baseOptions?: ApolloReactHooks.SuspenseQueryHookOptions<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>;
export function useFleetRecommendationsSummarySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>): ApolloReactHooks.UseSuspenseQueryResult<FleetRecommendationsSummaryQuery | undefined, FleetRecommendationsSummaryQueryVariables>;
export function useFleetRecommendationsSummarySuspenseQuery(baseOptions?: ApolloReactHooks.SkipToken | ApolloReactHooks.SuspenseQueryHookOptions<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>) {
          const options = baseOptions === ApolloReactHooks.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return ApolloReactHooks.useSuspenseQuery<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>(FleetRecommendationsSummaryDocument, options);
        }
export type FleetRecommendationsSummaryQueryHookResult = ReturnType<typeof useFleetRecommendationsSummaryQuery>;
export type FleetRecommendationsSummaryLazyQueryHookResult = ReturnType<typeof useFleetRecommendationsSummaryLazyQuery>;
export type FleetRecommendationsSummarySuspenseQueryHookResult = ReturnType<typeof useFleetRecommendationsSummarySuspenseQuery>;
export type FleetRecommendationsSummaryQueryResult = ApolloReactCommon.QueryResult<FleetRecommendationsSummaryQuery, FleetRecommendationsSummaryQueryVariables>;
export function refetchFleetRecommendationsSummaryQuery(variables?: FleetRecommendationsSummaryQueryVariables) {
      return { query: FleetRecommendationsSummaryDocument, variables: variables }
    }