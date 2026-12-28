import { gql } from '@apollo/client';

const AUDIT_EVENT_FIELDS = `
  id
  seq
  timestamp
  actorType
  actorId
  actorEmail
  actorName
  actorRole
  ipAddress
  userAgent
  requestId
  action
  category
  resourceType
  resourceId
  resourceName
  departmentId
  departmentName
  status
  severity
  summary
  errorMessage
  changes
  metadata
  prevHash
  eventHash
`;

export const AUDIT_EVENTS_QUERY = gql`
  query AuditEvents($filter: AuditEventFilterInput, $cursor: AuditCursorInput, $limit: Int) {
    auditEvents(filter: $filter, cursor: $cursor, limit: $limit) {
      items {
        ${AUDIT_EVENT_FIELDS}
      }
      nextCursor {
        timestamp
        id
      }
      hasMore
      totalCount
    }
  }
`;

export const AUDIT_ACTION_CATALOG_QUERY = gql`
  query AuditActionCatalog {
    auditActionCatalog
  }
`;

export const AUDIT_EVENT_CREATED_SUBSCRIPTION = gql`
  subscription AuditEventCreated($filter: AuditEventFilterInput) {
    auditEventCreated(filter: $filter) {
      ${AUDIT_EVENT_FIELDS}
    }
  }
`;

export const VERIFY_AUDIT_CHAIN_QUERY = gql`
  query VerifyAuditChain {
    verifyAuditChain {
      ok
      checkedRows
      firstSeq
      lastSeq
      firstBrokenSeq
      reason
    }
  }
`;
