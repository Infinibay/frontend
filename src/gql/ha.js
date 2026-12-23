import { CombinedGraphQLErrors, ServerError, gql } from '@apollo/client';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:infrastructure:ha');

export const GET_CLUSTER_HA_STATUS = gql`
  query GetClusterHaStatus {
    clusterHaStatus {
      clusterMode
      isLeader
      quorum {
        healthy
        status
        activeMembers
        totalMembers
        message
      }
      vip {
        address
        ownerNode
        active
      }
      database {
        healthy
        primaryNode
        replicas {
          name
          state
          lagBytes
          lagMs
        }
      }
      sharedStorage {
        enabled
        provider
        mountPath
        nfsVersion
        totalBytes
        freeBytes
        connected
        warning
      }
      nodes {
        id
        name
        role
        status
        health
        maintenanceMode
        haFencingMode
        fencedAt
        leaseExpiresAt
        lastHeartbeat
        isGateway
        gatewayDepartments
        strandedMachineCount
        strandedMachines {
          id
          name
          nodeId
        }
        hasBmcConfig
        bmcUrl
        bmcSystemId
        bmcInsecureSkipVerify
        gpuCount
        drained
        labels
      }
      totalStrandedMachines
    }
  }
`;

export const GET_NODE_MACHINES = gql`
  query GetNodeMachinesForHa {
    machines {
      id
      name
      status
      nodeId
      department {
        id
        name
      }
    }
  }
`;

export const DRAIN_NODE_MUTATION = gql`
  mutation DrainNode($id: ID!, $stopRunningVms: Boolean) {
    drainNode(id: $id, stopRunningVms: $stopRunningVms) {
      drained
      needsConfirmation
      runningCount
      total
      migrated {
        machineId
        name
        targetNodeId
        reason
      }
      failed {
        machineId
        name
        targetNodeId
        reason
      }
    }
  }
`;

export const CONFIRM_HOST_DOWN_AND_RECOVER_VMS_MUTATION = gql`
  mutation ConfirmHostDownAndRecoverVms($nodeId: ID!) {
    confirmHostDownAndRecoverVms(nodeId: $nodeId) {
      success
      nodeId
      recoveredCount
      failedCount
      recoveredMachineIds
      errors
    }
  }
`;

export const UPDATE_NODE_FENCING_MUTATION = gql`
  mutation UpdateNodeFencing($nodeId: ID!, $mode: String!, $bmcConfig: BmcConfigInput) {
    updateNodeFencing(nodeId: $nodeId, mode: $mode, bmcConfig: $bmcConfig) {
      id
      name
      haFencingMode
      hasBmcConfig
      bmcUrl
      bmcSystemId
      bmcInsecureSkipVerify
    }
  }
`;

export const GENERATE_HA_JOIN_COMMAND_MUTATION = gql`
  mutation GenerateHaJoinCommand($role: String!, $withGpu: Boolean) {
    generateHaJoinCommand(role: $role, withGpu: $withGpu) {
      command
      role
      vip
      token
      expiresAt
    }
  }
`;

export const UPDATE_NODE_LABELS_MUTATION = gql`
  mutation UpdateNodeLabels($id: ID!, $labels: JSONObject!) {
    updateNodeLabels(id: $id, labels: $labels) {
      id
      name
      labels
    }
  }
`;

export const SET_MACHINE_HA_ENABLED_MUTATION = gql`
  mutation SetMachineHaEnabled($machineId: ID!, $enabled: Boolean!) {
    setMachineHaEnabled(machineId: $machineId, enabled: $enabled)
  }
`;

/**
 * Extracts a clean, user-facing error message from Apollo Client 4 errors
 * (CombinedGraphQLErrors, ServerError, TimeoutError, AbortError) and logs
 * technical details via createDebugger.
 */
export function extractHaGraphqlError(error, fallback = 'Operation failed. Please try again.') {
  if (!error) return fallback;

  if (error.name === 'AbortError') {
    return null;
  }

  if (error.name === 'TimeoutError') {
    debug.warn('timeout', 'HA GraphQL operation timed out', error);
    return 'This is taking longer than expected. The operation may still be running — refresh before retrying.';
  }

  debug.error('graphql', fallback, error);

  if (CombinedGraphQLErrors.is(error) && error.errors?.length > 0) {
    const first = error.errors[0];
    if (first?.extensions?.code === 'FORBIDDEN') {
      return 'You do not have permission to perform this cluster action. Ask an operator with node administration access.';
    }
    if (first?.message) return first.message;
  }

  if (ServerError.is(error)) {
    try {
      const parsed = JSON.parse(error.bodyText || '');
      if (Array.isArray(parsed?.errors) && parsed.errors[0]?.message) {
        return parsed.errors[0].message;
      }
    } catch {
      // Non-JSON error body; fall through.
    }
    if (error.statusCode >= 500) {
      return 'The control plane could not complete the request. Try again in a moment.';
    }
  }

  return error.message || fallback;
}
