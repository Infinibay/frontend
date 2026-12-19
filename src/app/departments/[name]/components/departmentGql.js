import { gql } from '@apollo/client';

export const DEPARTMENT_DNS_Q = gql`
  query DepartmentDns($id: String!) {
    department(id: $id) {
      id
      name
      privateDnsEnabled
      privateDnsDomain
    }
    machines {
      id
      departmentId
      dnsHostname
    }
  }
`;

export const DEPARTMENT_OVERVIEW_Q = gql`
  query DepartmentOverview($departmentId: String!) {
    departmentOverview(departmentId: $departmentId) {
      departmentId
      totalDesktops
      runningDesktops
      gpuDesktops
      poolsCount
      membersCount
      vpnPeersCount
      allocatedVcpus
      runningVcpus
      maxVcpus
      allocatedRamGB
      runningRamGB
      maxRamGB
      reservedVramMinGB
      reservedVramMaxGB
      runningVramGB
      maxVramGB
      allocatedStorageGB
      backupStorageGB
      maxStorageGB
      maxDesktops
      protectedDesktops
      idleDesktopsCount
      idleMachineIds
      reclaimableRamGB
      reclaimableVramGB
      autoSleepEnabled
      autoSleepIdleMinutes
      sharedStorageEnabled
      vpnEnabled
      privateDnsEnabled
      privateDnsDomain
      recentActivity {
        id
        title
        detail
        severity
        timestamp
      }
    }
  }
`;

export const UPDATE_DEPARTMENT_SETTINGS_M = gql`
  mutation UpdateDepartmentSettings($input: UpdateDepartmentSettingsInput!) {
    updateDepartmentSettings(input: $input) {
      id
      maxVcpus
      maxRamGB
      maxVramGB
      maxStorageGB
      maxDesktops
      autoSleepEnabled
      autoSleepIdleMinutes
    }
  }
`;

export const STOP_IDLE_DESKTOPS_M = gql`
  mutation StopIdleDepartmentDesktops($departmentId: String!) {
    stopIdleDepartmentDesktops(departmentId: $departmentId) {
      success
      affectedCount
      failedCount
      message
    }
  }
`;

export const BULK_DEPT_VM_ACTION_M = gql`
  mutation BulkDepartmentVmAction(
    $departmentId: String!
    $machineIds: [String!]!
    $action: String!
  ) {
    bulkDepartmentVmAction(
      departmentId: $departmentId
      machineIds: $machineIds
      action: $action
    ) {
      success
      affectedCount
      failedCount
      message
    }
  }
`;

export const DEPARTMENT_NETWORK_CONFIG_Q = gql`
  query DepartmentNetworkConfig($departmentId: String!) {
    departmentNetworkConfig(departmentId: $departmentId) {
      departmentId
      ipSubnet
      gatewayIP
      bridgeName
      privateDnsEnabled
      privateDnsDomain
      vmIsolationEnabled
      airGappedEnabled
      vpnEnabled
      vpnInterface
      vpnPort
      vpnPublicKey
      vpnSubnet
      vpnEndpoint
      vpnPeers {
        id
        name
        publicKey
        allowedIp
        lastHandshakeAt
        createdAt
      }
      dhcpLeases {
        id
        macAddress
        ipAddress
        hostname
        dnsHostname
        machineId
        machineName
        machineStatus
        isPinned
        reservationId
        expiresAt
      }
      portForwards {
        id
        machineId
        machineName
        targetIp
        targetPort
        hostPort
        protocol
        label
        enabled
        createdAt
      }
      networkFilters {
        id
        departmentId
        target
        targetType
        action
        redirectTo
        category
        note
        enabled
        createdAt
        updatedAt
      }
    }
  }
`;

export const UPDATE_DEPT_NETWORK_POLICIES_M = gql`
  mutation UpdateDepartmentNetworkPolicies(
    $departmentId: String!
    $input: UpdateDepartmentNetworkPoliciesInput!
  ) {
    updateDepartmentNetworkPolicies(departmentId: $departmentId, input: $input) {
      departmentId
      privateDnsEnabled
      privateDnsDomain
      vmIsolationEnabled
      airGappedEnabled
    }
  }
`;

export const TOGGLE_DEPT_VPN_M = gql`
  mutation ToggleDepartmentVpn($departmentId: String!, $enabled: Boolean!) {
    toggleDepartmentVpn(departmentId: $departmentId, enabled: $enabled) {
      departmentId
      vpnEnabled
      vpnInterface
      vpnPort
      vpnPublicKey
      vpnSubnet
      vpnEndpoint
    }
  }
`;

export const ADD_DEPT_VPN_PEER_M = gql`
  mutation AddDepartmentVpnPeer($departmentId: String!, $name: String!) {
    addDepartmentVpnPeer(departmentId: $departmentId, name: $name) {
      peer {
        id
        name
        publicKey
        allowedIp
        createdAt
      }
      clientConfig
    }
  }
`;

export const REMOVE_DEPT_VPN_PEER_M = gql`
  mutation RemoveDepartmentVpnPeer($peerId: String!) {
    removeDepartmentVpnPeer(peerId: $peerId)
  }
`;

export const PIN_DEPT_DHCP_LEASE_M = gql`
  mutation PinDepartmentDhcpLease(
    $departmentId: String!
    $macAddress: String!
    $ipAddress: String!
    $hostname: String
    $machineId: String
  ) {
    pinDepartmentDhcpLease(
      departmentId: $departmentId
      macAddress: $macAddress
      ipAddress: $ipAddress
      hostname: $hostname
      machineId: $machineId
    ) {
      departmentId
    }
  }
`;

export const UNPIN_DEPT_DHCP_LEASE_M = gql`
  mutation UnpinDepartmentDhcpLease($reservationId: String!) {
    unpinDepartmentDhcpLease(reservationId: $reservationId) {
      departmentId
    }
  }
`;

export const ADD_DEPT_PORT_FORWARD_M = gql`
  mutation AddDepartmentPortForward(
    $departmentId: String!
    $input: AddDepartmentPortForwardInput!
  ) {
    addDepartmentPortForward(departmentId: $departmentId, input: $input) {
      departmentId
    }
  }
`;

export const REMOVE_DEPT_PORT_FORWARD_M = gql`
  mutation RemoveDepartmentPortForward($id: String!) {
    removeDepartmentPortForward(id: $id) {
      departmentId
    }
  }
`;

export const ADD_DEPT_NETWORK_FILTER_M = gql`
  mutation AddDepartmentNetworkFilter(
    $departmentId: String!
    $input: AddDepartmentNetworkFilterInput!
  ) {
    addDepartmentNetworkFilter(departmentId: $departmentId, input: $input) {
      departmentId
    }
  }
`;

export const BULK_IMPORT_DEPT_NETWORK_FILTERS_M = gql`
  mutation BulkImportDepartmentNetworkFilters(
    $departmentId: String!
    $input: BulkImportDepartmentNetworkFiltersInput!
  ) {
    bulkImportDepartmentNetworkFilters(departmentId: $departmentId, input: $input) {
      added
      duplicates
      skipped
    }
  }
`;

export const UPDATE_DEPT_NETWORK_FILTER_M = gql`
  mutation UpdateDepartmentNetworkFilter(
    $departmentId: String!
    $id: String!
    $input: UpdateDepartmentNetworkFilterInput!
  ) {
    updateDepartmentNetworkFilter(departmentId: $departmentId, id: $id, input: $input) {
      departmentId
    }
  }
`;

export const REMOVE_DEPT_NETWORK_FILTER_M = gql`
  mutation RemoveDepartmentNetworkFilter($departmentId: String!, $id: String!) {
    removeDepartmentNetworkFilter(departmentId: $departmentId, id: $id) {
      departmentId
    }
  }
`;

export const CLEAR_DEPT_NETWORK_FILTERS_M = gql`
  mutation ClearDepartmentNetworkFilters($departmentId: String!, $category: String) {
    clearDepartmentNetworkFilters(departmentId: $departmentId, category: $category) {
      departmentId
    }
  }
`;

export const DEPARTMENT_SHARED_STORAGE_Q = gql`
  query DepartmentSharedStorage($departmentId: String!) {
    departmentSharedStorage(departmentId: $departmentId) {
      departmentId
      enabled
      quotaGB
      usedBytes
      fileCount
      hostPath
      mountTag
      entries {
        name
        isDirectory
        sizeBytes
        modifiedAt
      }
    }
  }
`;

export const UPDATE_DEPT_SHARED_STORAGE_M = gql`
  mutation UpdateDepartmentSharedStorage(
    $departmentId: String!
    $input: UpdateDepartmentSharedStorageInput!
  ) {
    updateDepartmentSharedStorage(departmentId: $departmentId, input: $input) {
      departmentId
      enabled
      quotaGB
      usedBytes
      fileCount
      hostPath
      mountTag
    }
  }
`;

export const CREATE_DEPT_SHARED_FOLDER_M = gql`
  mutation CreateDepartmentSharedFolder($departmentId: String!, $name: String!) {
    createDepartmentSharedFolder(departmentId: $departmentId, name: $name) {
      departmentId
      entries {
        name
        isDirectory
        sizeBytes
        modifiedAt
      }
    }
  }
`;

export const UPLOAD_DEPT_SHARED_FILE_M = gql`
  mutation UploadDepartmentSharedFile(
    $departmentId: String!
    $fileName: String!
    $contentBase64: String!
  ) {
    uploadDepartmentSharedFile(
      departmentId: $departmentId
      fileName: $fileName
      contentBase64: $contentBase64
    ) {
      departmentId
      usedBytes
      fileCount
      entries {
        name
        isDirectory
        sizeBytes
        modifiedAt
      }
    }
  }
`;

export const DELETE_DEPT_SHARED_ENTRY_M = gql`
  mutation DeleteDepartmentSharedEntry($departmentId: String!, $name: String!) {
    deleteDepartmentSharedEntry(departmentId: $departmentId, name: $name) {
      departmentId
      entries {
        name
        isDirectory
        sizeBytes
        modifiedAt
      }
    }
  }
`;

export const MOUNT_DEPT_SHARED_STORAGE_M = gql`
  mutation MountDepartmentSharedStorage($departmentId: String!) {
    mountDepartmentSharedStorage(departmentId: $departmentId) {
      mountedCount
      skippedCount
      errors
    }
  }
`;
